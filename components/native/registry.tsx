import type { ComponentType } from "react";
import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import CookiesPage from "./CookiesPage";
import AboutPage from "./AboutPage";
import FileSizePage from "./FileSizePage";
import BitrateFormulaPage from "./BitrateFormulaPage";

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/cookies/": CookiesPage,
  "/about/": AboutPage,
  "/video-file-size-calculator/": FileSizePage,
  "/how-to-calculate-bitrate-from-file-size/": BitrateFormulaPage,
};
