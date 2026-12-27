"use client";

import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { formatMessage, formatNumber } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";

export const PRESETS = [
  { id: "discord-free", label: "Discord free · 25 MB", mb: true, kbits: 25 * 8000 },
  { id: "discord-nitro", label: "Discord Nitro · 500 MB", mb: true, kbits: 500 * 8000 },
  { id: "compressor", label: "8 MB compressor · 8 MB", mb: true, kbits: 8 * 8000 },
  { id: "100mb", label: "100 MB upload · 100 MB", mb: true, kbits: 100 * 8000 },
  { id: "500mib", label: "500 MiB upload · 500 MiB", mb: false, kbits: 500 * 1024 * 1024 * 8 / 1000 },
  { id: "custom", label: "", kbits: 0 },
] as const;

const SPARE_OPTIONS = [0, 3, 5, 10];
const RESOLUTIONS = ["480p", "720p", "1080p", "1440p", "4K"] as const;
// Rough H.264 bits-per-pixel floors, by picture height (floor ≈ 0.07 bpp at 30 fps).
const BPP_FLOOR = 0.07;

function parse(value: string): number | null {
  const t = value.trim().replace(/,/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export function computeBudget(input: { limitKbits: number; seconds: number; audioKbps: number; spare: number; unitIsMiB: boolean }) {
  const { limitKbits, seconds, audioKbps, spare } = input;
  const audioKbits = audioKbps * seconds;
  const usable = limitKbits * (1 - spare) - audioKbits;
  if (!(limitKbits > 0) || !(seconds > 0)) return null;
  if (usable <= 0) return { error: true as const, audioKbits, limitKbits };
  // floored, never rounded up: a rounded figure could exceed the limit
  const videoKbps = Math.floor(usable / seconds);
  const videoKbits = videoKbps * seconds;
  // estimate counts the floored video track and the audio track
  const bytes = (videoKbps + audioKbps) * seconds * 1000 / 8;
  return { error: false as const, videoKbps, audioKbits, videoKbits, spareKbits: limitKbits - audioKbits - videoKbits, limitKbits, bytes, unitIsMiB: input.unitIsMiB };
}

function formatDuration(totalSeconds: number, t: UiStrings): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.round(totalSeconds % 60);
  const unit = (n: number, one: string, many: string) => (n === 1 ? one : many);
  return [h ? `${h} ${unit(h, t.hourShort, t.hoursLabel.toLowerCase())}` : "", m ? `${m} ${unit(m, t.minuteShort, t.minutesLabel.toLowerCase())}` : "", `${s} ${unit(s, t.secondShort, t.secondsLabel.toLowerCase())}`].filter(Boolean).join(" ");
}

export function BitrateTool({ t, language, presets, platformNote }: { t: UiStrings; language: string; presets: readonly string[]; platformNote: string }) {
  const base = useId().replace(/:/g, "");
  const [presetId, setPresetId] = useState<string>("discord-free");
  const [limitText, setLimitText] = useState("25");
  const [miB, setMiB] = useState(false);
  const [h, setH] = useState("0");
  const [m, setM] = useState("1");
  const [s, setS] = useState("0");
  const [audio, setAudio] = useState("128");
  const [spare, setSpare] = useState(0.03);
  const [res, setRes] = useState<(typeof RESOLUTIONS)[number]>("720p");
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const presetIndex = Math.max(0, PRESETS.findIndex((p) => p.id === presetId));

  const limitNumber = parse(limitText);
  const hN = parse(h), mN = parse(m), sN = parse(s), audioN = parse(audio);
  const seconds = (hN ?? 0) * 3600 + (mN ?? 0) * 60 + (sN ?? 0);
  const validDuration = Number.isFinite(seconds) && seconds > 0 &&
    [hN, mN, sN].every((v) => v === null || v >= 0);
  const custom = PRESETS[presetIndex].id === "custom";
  const limitKbits = custom
    ? (limitNumber === null ? 0 : limitNumber * (miB ? 1024 * 1024 : 1_000_000) * 8 / 1000)
    : PRESETS[presetIndex].kbits;

  const result = useMemo(() => {
    if (limitKbits > 0 && validDuration && audioN !== null && audioN >= 0) {
      return computeBudget({ limitKbits, seconds, audioKbps: audioN, spare, unitIsMiB: miB });
    }
    return null;
  }, [limitKbits, validDuration, seconds, audioN, spare, miB]);

  const state: "idle" | "result" | "error" = !result || result.error ? "error" : "result";
  // No stale result: an invalid or empty input shows no number (owner: duration <= 0 → validation state).
  const shown = result && !result.error ? result : null;

  const kbpsText = shown ? formatNumber(shown.videoKbps, language) : "";
  const sizeText = shown ? (shown.unitIsMiB ? `${formatNumber(shown.bytes / 1048576, language, { maximumFractionDigits: 0 })} MiB` : `${formatNumber(shown.bytes / 1e6, language, { maximumFractionDigits: 1 })} MB`) : "";
  const durationText = validDuration ? formatDuration(seconds, t) : "";

  function quality(): ReactNode {
    if (!shown) return null;
    const height = res === "4K" ? 2160 : Number(res.replace("p", ""));
    const width = Math.round(height * 16 / 9);
    const bpp = shown.videoKbps * 1000 / (width * height * 30);
    if (bpp < BPP_FLOOR) return <p className="bb-quality is-low">{formatMessage(t.qualityLow, { res })}</p>;
    return <p className="bb-quality">{formatMessage(t.qualityOk, { res })}</p>;
  }

  useEffect(() => {
    if (copied === "") return;
    const id = window.setTimeout(() => setCopied(""), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  async function copy() {
    if (!shown) return;
    track("copy_bitrate", {});
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(kbpsText);
      } else {
        // Older or restricted contexts: a selected field still copies.
        const ta = document.createElement("textarea");
        ta.value = kbpsText;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const done = document.execCommand("copy");
        ta.remove();
        if (!done) throw new Error("copy refused");
      }
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  function choosePreset(id: string) {
    setPresetId(id);
    const p = PRESETS.find((x) => x.id === id)!;
    if (p.id !== "custom") {
      setMiB(p.id === "500mib");
      setLimitText(p.id === "500mib" ? "500" : String(p.kbits * 1000 / 8 / 1e6));
    }
  }

  const total = shown ? shown.limitKbits : limitKbits;
  const pct = (v: number) => (total > 0 ? `${Math.max(0, Math.min(100, (v / total) * 100))}%` : "0%");
  const id = (n: string) => `${base}-${n}`;

  return (
    <div className="bb" data-capability="bitrate-budget-spec" data-operation="formula" data-state={state} data-tool="bitrate-budget">
      <div className="bb-grid">
        <div className="bb-inputs" onChangeCapture={() => setCopied("")}>
          <div className="bb-field">
            <label htmlFor={id("preset")}>{t.limitLabel}</label>
            <select id={id("preset")} data-tool-input="preset" value={presetId} onChange={(e) => choosePreset(e.target.value)}>
              {presets.map((label, i) => <option key={PRESETS[i].id} value={PRESETS[i].id}>{label}</option>)}
              <option value="custom">{t.presetNone}</option>
            </select>
            <p className="bb-note">{platformNote}</p>
          </div>
            <div className="bb-row">
              <div className="bb-field">
                <label htmlFor={id("limit")}>{t.limitValueLabel}</label>
                <input id={id("limit")} data-tool-input="limit-value" type="text" inputMode="decimal" value={limitText} aria-invalid={custom && !(limitKbits > 0)} onChange={(e) => { setLimitText(e.target.value); setPresetId("custom"); }} />
                {custom && !(limitKbits > 0) ? <p className="bb-error" role="alert" data-tool-error>{limitNumber === null || Number.isNaN(limitNumber) ? t.invalidField : t.invalidLimit}</p> : null}
              </div>
              <div className="bb-field">
                <label htmlFor={id("unit")}>{t.limitUnitLabel}</label>
                <select id={id("unit")} data-tool-input="unit-bytes" value={miB ? "1048576" : "1000000"} onChange={(e) => { setMiB(e.target.value === "1048576"); setPresetId("custom"); }}>
                  <option value="1000000">{t.unitMB}</option>
                  <option value="1048576">{t.unitMiB}</option>
                </select>
                <p className="bb-hint">{miB ? t.unitNoteMiB : t.unitNoteMB}</p>
              </div>
            </div>
          <fieldset className="bb-field bb-duration" data-tool-input="duration">
            <legend>{t.durationLabel}</legend>
            <div className="bb-row bb-3">
              <div><label htmlFor={id("h")}>{t.hoursLabel}</label><input id={id("h")} data-tool-input="duration-h" type="text" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value)} /></div>
              <div><label htmlFor={id("m")}>{t.minutesLabel}</label><input id={id("m")} data-tool-input="duration-m" type="text" inputMode="numeric" value={m} onChange={(e) => setM(e.target.value)} /></div>
              <div><label htmlFor={id("s")}>{t.secondsLabel}</label><input id={id("s")} data-tool-input="duration-s" type="text" inputMode="numeric" value={s} onChange={(e) => setS(e.target.value)} /></div>
            </div>
            {!validDuration ? <p className="bb-error" role="alert" data-tool-error>{t.invalidDuration}</p> : null}
          </fieldset>
          <details className="bb-more" data-tool-options>
            <summary>{t.moreOptions}</summary>
            <div className="bb-row">
              <div className="bb-field">
                <label htmlFor={id("audio")}>{t.audioLabel} <span className="bb-unit">kbps</span></label>
                <input id={id("audio")} data-tool-input="audio-kbps" type="text" inputMode="decimal" value={audio} onChange={(e) => setAudio(e.target.value)} />
                {audioN === null || !(audioN >= 0) ? <p className="bb-error" role="alert" data-tool-error>{t.invalidAudio}</p> : null}
              </div>
              <div className="bb-field">
                <label htmlFor={id("spare")}>{t.spareLabel}</label>
                <select id={id("spare")} data-tool-input="headroom" value={spare * 100} onChange={(e) => setSpare(Number(e.target.value) / 100)}>
                  {SPARE_OPTIONS.map((v) => <option key={v} value={v}>{formatNumber(v, language, { maximumFractionDigits: 0 })}%</option>)}
                </select>
              </div>
              <div className="bb-field">
                <label htmlFor={id("res")}>{t.resolutionLabel}</label>
                <select id={id("res")} data-tool-input="resolution" value={res} onChange={(e) => setRes(e.target.value as (typeof RESOLUTIONS)[number])}>
                  {RESOLUTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
          </details>
        </div>

        <div className="bb-result" data-tool-output="result" aria-live="polite">
          {shown ? (
            <>
              <div className="cap-bar" role="img" aria-label={formatMessage(t.budgetAria, { audio: pct(shown.audioKbits), video: pct(shown.videoKbits), spare: pct(shown.spareKbits), limit: "100%" })}>
                <i className="cap-audio" style={{ width: pct(shown.audioKbits) }} /><i className="cap-video" style={{ width: pct(shown.videoKbits) }} />
              </div>
              <ul className="bb-legend">
                <li><i className="cap-audio" />{t.legendAudio}</li><li><i className="cap-video" />{t.legendVideo}</li><li><i className="cap-spare" />{t.legendSpare}</li>
              </ul>
              <p className="bb-result-title">{t.resultTitle}</p>
              <p className="bb-number"><span data-output="video-kbps">{kbpsText}</span> <span className="bb-unit">{t.kbps}</span></p>
              <p className="bb-mbps"><span data-output="video-mbps">{formatNumber(shown.videoKbps / 1000, language, { maximumFractionDigits: 2 })}</span> {t.mbps}</p>
              <p className="bb-size" data-output="file-size">{formatMessage(t.fileEstimate, { size: sizeText, duration: durationText })}</p>
              {quality()}
              <button type="button" className="ss-primary bb-copy" onClick={copy} disabled={!shown}>
                {copied === "ok" ? t.copied : t.copyBitrate}
              </button>
              {copied === "fail" ? <p className="bb-error" role="alert">{t.copyFailed}</p> : null}
            </>
          ) : result && result.error ? (
            <div className="bb-error-box" data-error="audio_fills_limit">
              <p className="bb-result-title">{t.errorTitle}</p>
              {/* The number left (0) and the reason are two separate announcements. */}
              <data role="alert" data-tool-error data-output="video-kbps" value="0">
                <span className="bb-number">{kbpsText || "0"} <span className="bb-unit">{t.kbps}</span></span>
              </data>
              <p className="bb-error-message" role="alert" data-tool-error>
                {formatMessage(t.errorBody, { limit: custom ? `${limitText || "0"} ${miB ? "MiB" : "MB"}` : presets[presetIndex].split("·").pop()!.trim(), duration: durationText })}
              </p>
            </div>
          ) : (
            <p className="bb-empty">{t.emptyBody}</p>
          )}
        </div>
      </div>
    </div>
  );
}

