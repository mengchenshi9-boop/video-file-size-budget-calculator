"use client";
// The site's own measurement tags (lib/site-config.json, analyticsTags).
// Shipsite keeps analyticsTags current. Renders nothing; on a production build
// only, appends each configured tag to document.head exactly once.
import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

function loaded(src: string): boolean {
  return document.head.querySelector(`script[src="${src}"]`) !== null;
}

function addScript(src: string, attrs?: Record<string, string>) {
  if (loaded(src)) return;
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  if (attrs) for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
}

export default function AnalyticsLoader() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags as AnalyticsTags | undefined;
    if (!tags) return;

    // Google Analytics 4
    if (tags.ga4) {
      const w = window as unknown as {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Microsoft Clarity
    if (tags.clarity) {
      const w = window as unknown as {
        clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
      };
      w.clarity =
        w.clarity ||
        function (...args: unknown[]) {
          (w.clarity!.q = w.clarity!.q || []).push(args);
        };
      addScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Google Tag Manager
    if (tags.gtm) {
      const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Cloudflare beacon
    if (tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible
    if (tags.plausible && tags.plausible.src) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") {
          addScript(tags.plausible.src, {
            "data-domain": tags.plausible.domain || "",
          });
        }
      } catch {
        // invalid URL: skip
      }
    }
  }, []);

  return null;
}
