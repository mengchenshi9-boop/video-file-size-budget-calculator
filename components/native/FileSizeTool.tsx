"use client";

import { useEffect, useId, useState } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { formatMessage, formatNumber } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";

// The home engine's formula in reverse: (video + audio) bitrate over the duration, plus the spare share.
export function computeFileSize(input: { videoKbps: number; seconds: number; audioKbps: number; spare: number }) {
  const { videoKbps, seconds, audioKbps, spare } = input;
  if (!(videoKbps > 0) || !(seconds > 0) || !(audioKbps >= 0) || !(spare >= 0)) return null;
  const videoKbits = videoKbps * seconds;
  const audioKbits = audioKbps * seconds;
  const bytes = (videoKbits + audioKbits) * 1000 / 8 * (1 + spare);
  return { bytes, videoBytes: videoKbits * 1000 / 8, audioBytes: audioKbits * 1000 / 8, spareBytes: bytes - (videoKbits + audioKbits) * 1000 / 8 };
}

function parse(value: string): number | null {
  const t = value.trim().replace(/,/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

const SPARE_OPTIONS = [0, 3, 5, 10];

export function FileSizeTool({ t, language }: { t: UiStrings; language: string }) {
  const base = useId().replace(/:/g, "");
  const [mbps, setMbps] = useState("8");
  const [h, setH] = useState("0");
  const [m, setM] = useState("10");
  const [s, setS] = useState("0");
  const [audio, setAudio] = useState("128");
  const [spare, setSpare] = useState(0.03);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");

  const mbpsN = parse(mbps);
  const hN = parse(h), mN = parse(m), sN = parse(s), audioN = parse(audio);
  const seconds = (hN ?? 0) * 3600 + (mN ?? 0) * 60 + (sN ?? 0);
  const validDuration = Number.isFinite(seconds) && seconds > 0 &&
    [hN, mN, sN].every((v) => v === null || v >= 0);
  const videoKbps = mbpsN === null || Number.isNaN(mbpsN) ? 0 : mbpsN * 1000;
  const audioKbps = audioN === null || Number.isNaN(audioN) || audioN < 0 ? -1 : audioN;
  const valid = videoKbps > 0 && validDuration && audioKbps >= 0;
  const result = valid ? computeFileSize({ videoKbps, seconds, audioKbps, spare }) : null;

  useEffect(() => {
    if (copied === "") return;
    const id = window.setTimeout(() => setCopied(""), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const mbText = result ? formatNumber(result.bytes / 1e6, language, { maximumFractionDigits: 1 }) : "";
  const mibText = result ? formatNumber(result.bytes / 1048576, language, { maximumFractionDigits: 1 }) : "";
  const sizeText = mbText ? `${mbText} MB` : "";
  const unit = (n: number, one: string, many: string) => (n === 1 ? one : many);
  const hs = Math.floor(seconds / 3600), ms = Math.floor((seconds % 3600) / 60), ss = Math.round(seconds % 60);
  const durationText = [hs ? `${hs} ${unit(hs, t.hourShort, t.hoursLabel.toLowerCase())}` : "", ms ? `${ms} ${unit(ms, t.minuteShort, t.minutesLabel.toLowerCase())}` : "", `${ss} ${unit(ss, t.secondShort, t.secondsLabel.toLowerCase())}`].filter(Boolean).join(" ");

  async function copy() {
    if (!sizeText) return;
    track("copy_file_size", {});
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(sizeText);
      } else {
        const ta = document.createElement("textarea");
        ta.value = sizeText;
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

  const id = (n: string) => `${base}-${n}`;
  return (
    <div className="bb" data-capability="file-size-spec" data-operation="formula" data-state={result ? "result" : "error"} data-tool="file-size">
      <div className="bb-grid">
        <div className="bb-inputs" onChangeCapture={() => setCopied("")}>
          <div className="bb-field">
            <label htmlFor={id("mbps")}>{t.videoBitrateLabel} <span className="bb-unit">{t.mbps}</span></label>
            <input id={id("mbps")} data-tool-input="video-bitrate" type="text" inputMode="decimal" value={mbps} aria-invalid={!(videoKbps > 0)} onChange={(e) => setMbps(e.target.value)} />
            {!(videoKbps > 0) ? <p className="bb-error" role="alert" data-tool-error>{mbpsN === null || Number.isNaN(mbpsN) ? t.invalidField : t.invalidBitrate}</p> : null}
          </div>
          <fieldset className="bb-field bb-duration">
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
                {audioKbps < 0 ? <p className="bb-error" role="alert" data-tool-error>{audioN === null || Number.isNaN(audioN) ? t.invalidField : t.invalidAudio}</p> : null}
              </div>
              <div className="bb-field">
                <label htmlFor={id("spare")}>{t.spareLabel}</label>
                <select id={id("spare")} data-tool-input="headroom" value={spare * 100} onChange={(e) => setSpare(Number(e.target.value) / 100)}>
                  {SPARE_OPTIONS.map((v) => <option key={v} value={v}>{formatNumber(v, language, { maximumFractionDigits: 0 })}%</option>)}
                </select>
              </div>
            </div>
          </details>
        </div>

        <div className="bb-result" data-tool-output="result" aria-live="polite">
          {result ? (
            <>
              <p className="bb-result-title">{t.sizeResultTitle}</p>
              <p className="bb-number"><span data-output="size-mb">{mbText}</span> <span className="bb-unit">{t.unitMB}</span></p>
              <p className="bb-mbps"><span data-output="size-mib">{mibText}</span> {t.unitMiB}</p>
              <p className="bb-size" data-output="file-size">{formatMessage(t.fileEstimate, { size: sizeText, duration: durationText })}</p>
              <p className="bb-size-breakdown">{formatMessage(t.sizeBreakdown, { video: `${formatNumber(result.videoBytes / 1e6, language, { maximumFractionDigits: 1 })} MB`, audio: `${formatNumber(result.audioBytes / 1e6, language, { maximumFractionDigits: 1 })} MB`, spare: `${formatNumber(result.spareBytes / 1e6, language, { maximumFractionDigits: 1 })} MB` })}</p>
              <button type="button" className="ss-primary bb-copy" onClick={copy}>{copied === "ok" ? t.copied : t.copySize}</button>
              {copied === "fail" ? <p className="bb-error" role="alert">{t.copyFailed}</p> : null}
            </>
          ) : (
            <p className="bb-empty">{t.emptySizeBody}</p>
          )}
        </div>
      </div>
    </div>
  );
}
