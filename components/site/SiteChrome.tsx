"use client";
import type { SiteConfig } from "../../lib/site-config";
import type { UiStrings } from "../../lib/ui-strings";
import { Brand, Footer, Header } from "../Layout";

import { usePathname } from "next/navigation";

function navLink(href: string, label: string, current: string) {
  const active = href === "/" ? current === "/" : current === href || current.startsWith(`${href.replace(/\/$/, "")}/`);
  return <a key={href} href={href} aria-current={active ? "page" : undefined}>{label}</a>;
}

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const cur = usePathname() ?? "/";
  return <>{links.map((item) => navLink(item.href, item.label, cur))}</>;
}

export function SiteHeader({ config, current, currentPath, t }: { config: SiteConfig; current?: string; currentPath?: string; t: UiStrings }) {
  const nav = config.nav ?? [];
  const logo = config.brandLogo
    ? <img src={config.brandLogo} alt="" width={28} height={28} />
    : <span className="site-mark" aria-hidden="true"><i /><i /><i /></span>;
  return (
    <Header menuLabel={t.menuLabel} brand={<Brand name={config.brandName} logo={logo} />} links={<NavLinks links={nav} />} />
  );
}

export function SiteFooter({ config, t }: { config: SiteConfig; t: UiStrings }) {
  const groups = config.footerGroups ?? [];
  return (
    <Footer smallprint={<><p>{t.footerSmallTitle}</p>{config.footerNote ? <p>{config.footerNote}</p> : null}</>}>
      {groups.map((group) => (
        <div className="site-footer-col" key={group.title}>
          <p className="site-footer-title">{group.title}</p>
          <ul>{group.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
        </div>
      ))}
    </Footer>
  );
}

export function SkipLink({ t }: { t: UiStrings }) {
  return <a className="ss-skip" href="#main">{t.skipToContent}</a>;
}
