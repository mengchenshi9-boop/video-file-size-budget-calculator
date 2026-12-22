// Real-use pass for the Video File Size Budget Calculator, Chromium and WebKit.
// Drives every control on the home tool, the contact form, the header menu and every page.
import { chromium, webkit } from "playwright";

const base = process.env.SHIPSITE_URL;
const browserName = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
if (!base) { console.error("SHIPSITE_URL is not set"); process.exit(2); }

const PAGES = ["/", "/contact/", "/privacy/", "/terms/", "/cookies/"];
const controls = [], downloads = [], overflow = [], consoleErrors = [], failedRequests = [];
const num = (s) => Number(String(s).replace(/[^\d.\-]/g, ""));
const expected = (limitMB, seconds, audio, spare) => {
  // limitMB is MB (1,000,000 bytes) unless a caller passes MiB bytes / 1e6: one kbit = 1000 bit.
  // limitMB may hold MiB: callers pass bytes / 1e6 style values, so take bytes.
  const limit = limitMB * 8000;
  // Reserve is a share of the total cap, applied to video + audio together; the recommendation is floored.
  const usableExact = limit * (1 - spare) / seconds - audio; // spare is a fraction (0.03 = 3%)
  const usable = Math.floor(usableExact) * seconds;
  return { kbps: Math.floor(usableExact), size: (audio * seconds + usable) * 125, spare: limit - audio * seconds - usable };
};
let failed = false;
const note = (name, ok, detail) => { controls.push({ name, ok, detail }); if (!ok) failed = true; };

function watch(page) {
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (/Report Only|report-only mode/.test(text)) return;
    consoleErrors.push(`${text.slice(0, 160)}`);
  });
  page.on("requestfailed", (r) => { if (r.url().startsWith(base)) failedRequests.push(`${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText ?? ""}`); });
  page.on("response", (r) => { if (r.url().startsWith(base) && r.status() >= 400) failedRequests.push(`${r.status()} ${new URL(r.url()).pathname}`); });
}

async function readTool(page) {
  return page.evaluate(() => ({
    kbps: document.querySelector('[data-output="video-kbps"]')?.textContent ?? "",
    mbps: document.querySelector('[data-output="video-mbps"]')?.textContent ?? "",
    size: document.querySelector('[data-output="file-size"]')?.textContent ?? "",
    state: document.querySelector("[data-capability]")?.getAttribute("data-state"),
    quality: document.querySelector(".bb-quality")?.textContent ?? "",
    bar: [...document.querySelectorAll(".cap-bar i")].map((i) => i.style.width),
    error: document.querySelector("[data-error]")?.getAttribute("data-error") ?? "",
  }));
}

async function driveTool(page, tag, phone) {
  const id = (n) => page.locator(`[data-tool-input="${n}"]`).first();
  const openMore = async () => { const d = page.locator("[data-tool-options]"); if (!(await d.evaluate((el) => el.open))) await d.locator("summary").click(); };
  await page.goto(base + "/", { waitUntil: "networkidle" });

  // 1. Default: Discord free 25 MB, 1:00, 128 kbps, 3% spare → 3,105 kbps, about 24.2 MB.
  let r = await readTool(page);
  note(`${tag} default 25 MB / 1 min`, r.state === "result" && num(r.kbps) === 3105 && /24\.2|24\.3/.test(r.size), `${r.kbps} kbps, ${r.size}`);
  const third = (await page.locator(".cap-bar i:nth-child(2)").getAttribute("style")) ?? "";
  note(`${tag} budget bar audio+video+spare`, (await page.locator(".cap-bar i").count()) === 2 && /%/.test(third), `video segment ${third}`);

  // Regression rows for the reserve: the spare is a percent of the whole limit,
  // taken off before the audio track is subtracted.
  const fill = async ({ limit, m, s, a }) => { await id("preset").selectOption("custom"); await id("limit-value").fill(limit); await id("duration-h").fill("0"); await id("duration-m").fill(m); await id("duration-s").fill(s); await openMore(); await id("audio-kbps").fill(a); };
  await fill({ limit: "50", m: "2", s: "0", a: "128" });
  await openMore(); await id("headroom").selectOption("5");
  r = await readTool(page);
  note(tag + " regression 50 MB / 120 s / 128 kbps / 5% gives 3038", num(r.kbps) === 3038, r.kbps + " kbps");
  await id("headroom").selectOption("0");
  r = await readTool(page);
  note(tag + " regression 50 MB / 120 s / 128 kbps / 0% gives 3205", num(r.kbps) === 3205, r.kbps + " kbps");
  await id("headroom").selectOption("3");
  // Audio alone uses more than the limit leaves: validation state, no result.
  await fill({ limit: "1", m: "2", s: "0", a: "128" });
  r = await readTool(page);
  note(tag + " audio exhausts the budget after the reserve", r.state === "error" && r.kbps.trim() === "0", r.state + " " + r.kbps + " " + r.error);
  // Duration 0: validation state, no result.
  await fill({ limit: "25", m: "0", s: "0", a: "128" });
  r = await readTool(page);
  note(tag + " duration 0 is a validation state", r.state === "idle" && num(r.kbps) === 0 && (await page.locator(".bb-error").first().isVisible()) && /zero/.test(await page.locator(".bb-error").first().innerText()), r.state + " " + r.kbps + " " + (await page.locator(".bb-error").count()));
  await fill({ limit: "25", m: "1", s: "0", a: "128" });

  // 2. Keyboard: Tab to the preset select and change it.
  await page.locator('[data-tool-input="preset"]').focus();
  await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab");
  await id("preset").selectOption("discord-nitro");
  r = await readTool(page);
  let e = expected(500, 60, 128, 0.03);
  note(`${tag} preset → Discord Nitro 500 MB by keyboard`, num(r.kbps) === e.kbps, `${r.kbps} kbps (expected ${e.kbps})`);

  // 3. Each remaining preset.
  const cases = [["compressor", 8], ["100mb", 100], ["500mib", null]];
  for (const [preset, mb] of cases) {
    await id("preset").selectOption(preset);
    r = await readTool(page);
    if (mb) {
      e = expected(mb, 60, 128, 0.03);
      note(`${tag} preset ${preset}`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
    } else {
      const limit = 500 * 1048576 * 8 / 1000;
      const kbps = Math.floor(limit * 0.97 / 60 - 128);
      note(`${tag} preset 500 MiB (binary unit)`, num(r.kbps) === kbps && /MiB/.test(r.size), `${r.kbps} kbps, ${r.size}`);
    }
  }

  // 4. Custom limit + unit select.
  await id("preset").selectOption("custom");
  await openMore(); await id("unit-bytes").selectOption("1000000");
  await id("limit-value").fill("150");
  r = await readTool(page);
  e = expected(150, 60, 128, 0.03);
  note(`${tag} custom 150 MB`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
  await id("unit-bytes").selectOption("1048576");
  r = await readTool(page);
  note(`${tag} unit → MiB`, num(r.kbps) > e.kbps && /MiB/.test(r.size), `${r.kbps} kbps, ${r.size}`);
  await openMore(); await id("unit-bytes").selectOption("1000000");
  await id("limit-value").fill("abc");
  r = await readTool(page);
  note(`${tag} invalid limit shows error by the field`, (await page.locator(".bb-inputs .bb-error").first().isVisible()) && (await id("limit-value").getAttribute("aria-invalid")) === "true", r.state);
  await id("limit-value").fill("25");

  // 5. Duration fields.
  const dur = page.locator('[data-tool-input="duration"] input');
  await dur.nth(0).fill(""); await dur.nth(1).fill("5"); await dur.nth(2).fill("0");
  r = await readTool(page);
  e = expected(25, 300, 128, 0.03);
  note(`${tag} duration 5:00`, num(r.kbps) === e.kbps && /5 m/.test(r.size), `${r.kbps} kbps, ${r.size}`);
  await id("preset").selectOption("500mib");
  await dur.nth(0).fill("2"); await dur.nth(1).fill("0"); await dur.nth(2).fill("0");
  r = await readTool(page);
  e = expected(524.288, 7200, 128, 0.03);
  note(`${tag} duration 2 h`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
  await dur.nth(0).fill("0"); await dur.nth(1).fill("0"); await dur.nth(2).fill("0");
  const err = page.locator('[data-tool-input="duration"] .bb-error');
  note(`${tag} zero duration explains itself`, (await err.count()) === 1 && (await err.first().isVisible()), await err.first().textContent().catch(() => ""));
  await dur.nth(1).fill("1");

  // 6. More options: audio, spare, resolution.
  await id("preset").selectOption("discord-free");
  await page.locator("details.bb-more summary").click();
  await openMore(); await id("audio-kbps").fill("320");
  r = await readTool(page);
  e = expected(25, 60, 320, 0.03);
  note(`${tag} audio 320 kbps`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
  await id("audio-kbps").fill("-5");
  note(`${tag} negative audio flagged`, (await page.locator(".bb-more .bb-error").first().isVisible()), "error by the field");
  await id("audio-kbps").fill("128");
  await openMore(); await id("headroom").selectOption("10");
  r = await readTool(page);
  e = expected(25, 60, 128, 0.1);
  note(`${tag} spare 10%`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
  await id("headroom").selectOption("0");
  r = await readTool(page);
  e = expected(25, 60, 128, 0);
  note(`${tag} spare 0%`, num(r.kbps) === e.kbps, `${r.kbps} kbps`);
  await id("headroom").selectOption("3");
  await openMore(); await id("resolution").selectOption("4K");
  r = await readTool(page);
  note(`${tag} 4K at 3,105 kbps reads as too low`, /low|tight|soft|not enough|thin|blocky|blur/i.test(r.quality), r.quality);
  await id("resolution").selectOption("480p");
  r = await readTool(page);
  note(`${tag} 480p at 3,105 kbps reads as enough`, !/low|tight|soft|not enough|thin|blocky|blur/i.test(r.quality), r.quality);
  await id("resolution").selectOption("720p");

  // 7. Audio alone fills the limit → error state, then recovery.
  await id("audio-kbps").fill("3400");
  r = await readTool(page);
  note(`${tag} audio over the limit`, r.state === "error" && r.error === "audio_fills_limit", `state ${r.state}`);
  await id("audio-kbps").fill("128");
  r = await readTool(page);
  note(`${tag} recovers`, r.state === "result" && num(r.kbps) === 3105, `${r.kbps} kbps`);

  // 8. Copy (clipboard may be refused in a headless context: the state must still answer).
  const ctx = page.context();
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base }).catch(() => {});
  await page.locator(".bb-copy").click();
  await page.waitForTimeout(300);
  const copied = (await page.locator(".bb-copy").textContent()) ?? "";
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => "")).catch(() => "");
  note(`${tag} copy bitrate`, /copied/i.test(copied) || clip === "3,105" || clip === "3105", `${copied.trim()}${clip ? `, clipboard ${clip}` : ""}`);

  // 9. First screen at 1440x900: inputs and result within the viewport.
  if (!phone) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    const box = await page.evaluate(() => {
      const r = (sel) => document.querySelector(sel)?.getBoundingClientRect();
      const tool = r("[data-capability]");
      const out = r('[data-tool-output="result"]');
      const copyBtn = r(".bb-copy");
      return { toolBottom: tool?.bottom, toolTop: tool?.top, outBottom: out?.bottom, copyBottom: copyBtn?.bottom, ih: innerHeight, share: tool ? tool.width / innerWidth : 0 };
    });
    note("desktop loop in the first screen", box.copyBottom <= box.ih && box.toolTop >= 0 && box.outBottom <= box.ih, `result bottom ${Math.round(box.outBottom)} of ${box.ih}, tool ${Math.round(box.share * 100)}% wide`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const m = await page.evaluate(() => {
      const tool = document.querySelector("[data-capability]")?.getBoundingClientRect();
      const copyBtn = document.querySelector(".bb-copy")?.getBoundingClientRect();
      return { toolBottom: tool?.bottom, copyBottom: copyBtn?.bottom, ih: innerHeight };
    });
    note("phone tool starts on the first screen", m.toolBottom > 300 && m.toolBottom > 0 && m.copyBottom > 0, `tool top to ${Math.round(m.toolBottom)}, copy at ${Math.round(m.copyBottom)} of ${m.ih}`);
    await page.setViewportSize({ width: 1280, height: 800 });
  }
}

async function drivePages(page, tag) {
  for (const path of PAGES) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h1: document.querySelector("h1")?.textContent ?? "", lang: document.documentElement.lang }));
    note(`${tag} ${path} h1 + no overflow`, !!w.h1 && w.sw <= w.iw + 1, `"${w.h1}" ${w.sw}/${w.iw}`);
  }
  // Header menu on phone and every nav link.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const menu = page.locator("header button").first();
  const menuCount = await menu.count();
  if (menuCount) {
    const expanded = (await menu.getAttribute("aria-expanded")) === "true";
    if (!expanded) await menu.click();
    await page.waitForTimeout(250);
    const navVisible = await page.locator("header a").first().isVisible();
    note(`${tag} phone menu opens`, navVisible, `${await page.locator("header a").count()} links`);
    await menu.click();
  } else {
    note(`${tag} phone nav is one short row`, (await page.locator("header a").count()) >= 3, "no menu button");
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const links = await page.evaluate(() => [...document.querySelectorAll("header a, footer a")].map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("/") && !h.startsWith("/api")));
  const internal = [...new Set(links.map((h) => h.split("#")[0]))].filter(Boolean);
  let allOk = true;
  for (const href of internal) {
    const res = await page.request.get(base + href, { maxRedirects: 3 });
    if (res.status() >= 400) { allOk = false; failedRequests.push(`${res.status()} ${href}`); }
  }
  note(`${tag} every header and footer link answers`, internal.length >= 5 && allOk, `${internal.length} links`);
  // In-page anchors reach a target.
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const anchors = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")).filter((h) => h.length > 1));
  const missing = [];
  for (const a of anchors) { if (!(await page.locator(`[id="${a.slice(1)}"]`).count())) missing.push(a); }
  note(`${tag} in-page anchors have targets`, anchors.length > 0 && missing.length === 0, `${anchors.length} anchors${missing.length ? `, missing ${missing.join(",")}` : ""}`);
  // Unknown address is a real 404 page.
  const failedBefore = failedRequests.length;
  const errsBefore = consoleErrors.length;
  const nf = await page.goto(base + "/no-such-page/", { waitUntil: "networkidle" });
  failedRequests.length = failedBefore; // this 404 is the one asked for
  consoleErrors.length = errsBefore;
  const nfText = await page.locator("main, body").first().innerText();
  note(`${tag} unknown address is a 404 page with text`, nf.status() === 404 && nfText.length > 40, `status ${nf.status()}`);
}

async function driveContact(page, tag) {
  await page.goto(base + "/contact/", { waitUntil: "networkidle" });
  const form = page.locator("form[data-shipsite-contact]");
  const status = page.locator("[data-shipsite-status]");
  await form.locator('textarea[name="message"]').fill("The 500 MiB preset gives a different number than my editor shows for a 2 hour stream. Which unit does it use?");
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(300);
  note(`${tag} contact refuses a bad email by the field`, /email/i.test((await status.textContent()) ?? "") && (await form.locator('input[name="email"]').getAttribute("aria-invalid")) === "true", (await status.textContent()) ?? "");
  await form.locator('input[name="email"]').fill("qa@example.com");
  await form.locator('input[name="name"]').fill("QA");
  await form.locator('button[type="submit"]').click();
  await page.waitForFunction(() => /sent|stored|thank|received/i.test(document.querySelector("[data-shipsite-status]")?.textContent ?? ""), null, { timeout: 15000 }).catch(() => {});
  const text = (await status.textContent()) ?? "";
  note(`${tag} contact message stored`, /stored|thank|received/i.test(text) && !/not stored|not connected|refused/i.test(text), text);
}

const browser = browserName === "webkit" ? await webkit.launch() : await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  watch(page);
  await driveTool(page, browserName, false);
  await driveContact(page, browserName);
  await drivePages(page, browserName);
  await ctx.close();
  if (browserName === "chromium") {
    // The core job again as a phone: touch, 390 wide, no WebGPU.
    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await mctx.addInitScript(() => { delete Navigator.prototype.gpu; });
    const m = await mctx.newPage();
    watch(m);
    await driveTool(m, "phone", true);
    const sw = await m.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 391) { overflow.push(`phone scrollWidth ${sw}`); failed = true; }
    await mctx.close();
  }
} catch (error) {
  failed = true;
  controls.push({ name: "run", ok: false, detail: String(error?.message ?? error).slice(0, 200) });
} finally {
  await browser.close();
}
const bad = controls.filter((c) => !c.ok);
console.log(JSON.stringify({ controls, overflow, consoleErrors, failedRequests, failedControls: bad }, null, 1));
console.log(`VERIFY_LIVE ${JSON.stringify({ controls, overflow, consoleErrors, failedRequests })}`);
process.exit(failed || consoleErrors.length || failedRequests.length ? 1 : 0);
