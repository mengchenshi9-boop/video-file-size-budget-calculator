"use client";
// The owner's analytics tags (lib/site-config.json, analyticsTags: Shipsite keeps them current), loaded on the
// production site only. It renders nothing; each vendor is appended to document.head in an effect, with its
// bootstrap written as ordinary code. A platform without its key is simply not loaded.
import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type Tags = {
  ga4?: string;
  clarity?: string;
  cloudflare?: string;
  gtm?: string;
  plausible?: { src?: string; domain?: string };
};

const id = (value: unknown): string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{3,64}$/.test(value.trim()) ? value.trim() : "";

/** Appends one script to document.head; its marker keeps a tag from being loaded twice. */
function addScript(key: string, attributes: Record<string, string>): void {
  const name = `analytics-${key}`;
  if (document.head.querySelector(`script[data-analytics="${name}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.setAttribute("data-analytics", name);
  for (const [attr, value] of Object.entries(attributes)) script.setAttribute(attr, value);
  document.head.appendChild(script);
}

function load(): void {
  const w = window as any;
  const tags = (siteConfig as { analyticsTags?: Tags }).analyticsTags;
  if (!tags) return;

  const ga4 = id(tags.ga4);
  if (ga4) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", ga4);
    addScript("ga4", { src: `https://www.googletagmanager.com/gtag/js?id=${ga4}` });
  }

  const clarity = id(tags.clarity);
  if (clarity) {
    w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
    addScript("clarity", { src: `https://www.clarity.ms/tag/${clarity}` });
  }

  const gtm = id(tags.gtm);
  if (gtm) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    addScript("gtm", { src: `https://www.googletagmanager.com/gtm.js?id=${gtm}` });
  }

  const cloudflare = id(tags.cloudflare);
  if (cloudflare) {
    addScript("cloudflare", { src: "https://static.cloudflareinsights.com/beacon.min.js", "data-cf-beacon": JSON.stringify({ token: cloudflare }) });
  }

  const plausible = tags.plausible;
  if (plausible && typeof plausible.src === "string" && typeof plausible.domain === "string" && plausible.domain) {
    try {
      if (new URL(plausible.src).protocol === "https:") addScript("plausible", { src: plausible.src, "data-domain": plausible.domain });
    } catch {
      // An invalid address is skipped.
    }
  }
}

export function AnalyticsTags(): null {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    try {
      load();
    } catch {
      // A vendor's failure is never the page's.
    }
  }, []);
  return null;
}
