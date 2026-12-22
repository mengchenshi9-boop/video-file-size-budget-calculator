// The site's analytics tags, read from lib/site-config.json (analyticsTags) and
// loaded on the production build only. Each vendor's bootstrap is ordinary code
// here, never script text; the vendor library is appended to document.head by
// createElement. Nothing renders, so the server markup carries no tag.
"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type TagConfig = { ga4?: string; gtm?: string; clarity?: string; cloudflare?: string; plausible?: { domain?: string; src?: string } };

const id = (value: unknown): string => (typeof value === "string" && /^[A-Za-z0-9_-]{3,64}$/.test(value.trim()) ? value.trim() : "");

function appendScript(src: string, attributes: Record<string, string> = {}) {
  if ([...document.head.querySelectorAll("script[src]")].some((s) => s.getAttribute("src") === src)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

function loadAnalytics(tags: TagConfig) {
  const w = window as unknown as Record<string, any>;
  const ga4 = id(tags.ga4);
  if (ga4) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", ga4);
    appendScript(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
  }
  const gtm = id(tags.gtm);
  if (gtm) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    appendScript(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
  }
  const clarity = id(tags.clarity);
  if (clarity) {
    w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
    appendScript(`https://www.clarity.ms/tag/${clarity}`);
  }
  if (typeof tags.cloudflare === "string" && tags.cloudflare.trim()) {
    appendScript("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare.trim() }) });
  }
  const domain = typeof tags.plausible?.domain === "string" ? tags.plausible.domain.trim() : "";
  const src = typeof tags.plausible?.src === "string" ? tags.plausible.src.trim() : "";
  if (domain && src) {
    try {
      if (new URL(src).protocol === "https:") appendScript(src, { "data-domain": domain });
    } catch { /* an invalid address is skipped */ }
  }
}

export function SiteAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    loadAnalytics((siteConfig as { analyticsTags?: TagConfig }).analyticsTags ?? {});
  }, []);
  return null;
}
