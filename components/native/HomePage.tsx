import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Closing, Faq, HeroTool, Section, ToolFrame, Points, Cards } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { BitrateTool } from "./BitrateTool";

const LAST_UPDATED = "Last updated";

function renderSection(section: NativeRouteProps["content"]["sections"][number], contentFaq: { question: string; answer: string }[] | undefined) {
  const { id } = section;
  const faq = contentFaq;
  if (id === "closing") return null;
  if (id === "faq") {
    return (
      <Section key={id} id={id} title={section.title} lead={section.body}>
        <Faq items={(faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))} />
      </Section>
    );
  }
  if (id === "example" && section.table) {
    const { rows, columns } = section.table;
    return (
      <Section key={id} id={id} title={section.title} lead={section.body}>
        <div className="ss-scroll">
          <table className="site-table" aria-label={section.table.caption}>
            <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((row) => <tr key={row.cells[0]}>{row.cells.map((cell, i) => i === 0 ? <th key={i} scope="row" data-label={columns[0]}>{cell}</th> : <td key={i} data-label={columns[i]}>{cell}</td>)}</tr>)}</tbody>
          </table>
          {section.table.lastCheckedAt ? (
            <p className="ss-updated">
              {LAST_UPDATED}{" "}
              <time dateTime={section.table.lastCheckedAt}>
                {new Date(`${section.table.lastCheckedAt}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          ) : null}
        </div>
      </Section>
    );
  }
  if (section.items && section.items.length) {
    return (
      <Section key={id} id={id} title={section.title} lead={section.body}>
        <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} ordered={id === "how-it-works"} />
      </Section>
    );
  }
  return <Section key={id} id={id} title={section.title} lead={section.body} />;
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const by = (id: string) => sections.find((s) => s.id === id);
  const table = by("example")?.table;
  const closing = by("closing");
  const closingAction = (
    <a className="ss-primary site-button" href="#calculator">
      {t.closingAction}
    </a>
  );
  return (
    <div className="site-page">
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main">
        <HeroTool id="calculator" title={content.h1} intro={content.heroText}>
          <ToolFrame id="tool" label={t.toolLabel}>
            <BitrateTool t={t} language={config.language || "en"} platformNote={t.presetSource}
              presets={["Discord free · 25 MB", "Discord Nitro · 500 MB", "8 MB compressor · 8 MB", "100 MB upload · 100 MB", "500 MiB upload · 500 MiB"]} />
          </ToolFrame>
        </HeroTool>
        {sections.map((section) => renderSection(section, content.faq))}
        {closing ? (
          <Closing id="closing" title={closing.title} line={closing.body} action={closingAction} />
        ) : null}
      </main>
      <SiteFooter config={config} t={t} />
    </div>
  );
}
