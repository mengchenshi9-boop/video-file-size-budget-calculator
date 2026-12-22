// Recomputes the calculator's answer independently and reads it back from the deployed tool.
import { chromium } from "playwright";

const base = process.env.SHIPSITE_URL;
const rows = [];
const check = (name, ok, value, unit, detail, bounds) => { rows.push({ name, ok, value, unit, detail, bounds }); };

// Written from the definition, not from the tool's code: a limit in kbit, less the
// audio track, less the spare, spread over the seconds.
const independent = (bytes, s, audio, spare) => {
  const usable = (bytes * 8 / 1000 - audio * s) * (1 - spare);
  return usable <= 0 ? null : usable / s;
};

// 1. Reference answers worked out by hand (kbit units), one per input combination.
const cases = [
  [25e6, 60, 128, 0.03, 3109], [500e6, 60, 128, 0.03, 64543], [8e6, 60, 128, 0.03, 911],
  [100e6, 60, 128, 0.03, 12809], [25e6, 300, 128, 0.03, 523], [25e6, 60, 320, 0.1, 2712],
  [25e6, 7200, 64, 0.05, null],
];
for (const [bytes, s, audio, spare, want] of cases) {
  const kbps = independent(bytes, s, audio, spare);
  const got = kbps === null ? null : Math.round(kbps);
  check(`formula ${bytes / 1e6} MB ${s}s ${audio}kbps spare ${spare}`, got === want, got ?? "none", "kbps", `hand-worked expectation ${want ?? "none"}`);
}

// 2. The deployed tool agrees for the same inputs, and the parts add back to the limit.
if (base) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const read = () => page.evaluate(() => ({
    kbps: document.querySelector('[data-output="video-kbps"]')?.textContent,
    mbps: document.querySelector('[data-output="video-mbps"]')?.textContent,
    size: document.querySelector('[data-output="file-size"]')?.textContent,
    segs: [...document.querySelectorAll(".cap-bar i")].map((i) => parseFloat(i.style.width)),
  }));
  const out = await read();
  const n = Number(String(out.kbps).replace(/[^\d.]/g, ""));
  check("deployed default 25 MB / 1 min / 128 kbps / 3%", n === 3109, n, "kbps", out.kbps, "3109");
  const shownMB = Number(String(out.size).match(/[\d.]+/)?.[0]);
  // 128*60 + 3109*60 kbit = 194,240 kbit = 24.28 MB: under the limit, the spare kept.
  check("estimated file stays under the 25 MB limit", shownMB > 24.2 && shownMB < 25, shownMB, "MB", out.size, "24.2..25");
  check("Mbps agrees with kbps", Math.abs(Number(out.mbps) * 1000 - n) <= 5, Number(out.mbps), "Mbps", out.mbps);
  // Audio 128 of 200,000 kbit is 0.4% of the limit; video 97% of the rest.
  const videoPct = 100 * 3109 / (25e6 * 8 / 1000) * 1 / 60;
  const wantVideo = 100 * independent(25e6, 60, 128, 0.03) * 60 / (25e6 * 8 / 1000);
  check("budget bar audio + video ≤ 100% and video ≈ 93%", out.segs.length === 2 && out.segs[0] + out.segs[1] <= 100.01 && Math.abs(out.segs[1] - wantVideo) < 0.3, out.segs, "%", out.segs.join(" + "), "video within 0.3 of the independent figure");
  // A changed setting follows: 2 minutes halves the bitrate for the same limit.
  await page.locator("input[inputmode=numeric]").nth(1).fill("2");
  const half = await read();
  const n2 = Number(String(half.kbps).replace(/[^\d.]/g, ""));
  const want2 = Math.round(independent(25e6, 120, 128, 0.03));
  check("2 minutes for 25 MB gives half the bitrate", Math.abs(n2 - want2) <= 1 && n2 < n / 1.9, n2, "kbps", half.kbps, `${want2} ±1`);
  await browser.close();
} else {
  check("deployed tool read back", false, null, "", "SHIPSITE_URL not set");
}
for (const r of rows) console.log(`MEASURE ${JSON.stringify(r)}`);
process.exit(rows.every((r) => r.ok) ? 0 : 1);
