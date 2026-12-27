// The site's own API: the contact form and the measurement kit's events.
// Every answer is JSON for the page's own script; a visitor opening the address
// in a browser gets a sentence, not a raw error.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

function text(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  if (!path.startsWith("/api/")) return null;
  if (path === "/api/_site/events") {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { Allow: "POST, OPTIONS" } });
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    try {
      const body = await request.json();
      if (!body || typeof body.name !== "string" || !body.name) return json({ error: "bad_event" }, 400);
      // Aggregate only: the identifier fields are never kept.
      const props = body.props && typeof body.props === "object" ? { ...body.props } : {};
      if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
      // Aggregate events are best effort: with no database bound the writer fails loudly rather than pretending to store.
      if (!env.DB) return json({ ok: false, error: "not_connected", message: "The event store is not connected yet." }, 503);
      await env.DB.prepare(
        "INSERT INTO site_events (name, path, props, created_at) VALUES (?, ?, ?, ?)",
      ).bind(body.name.slice(0, 80), text(body.path, 200) || "/", JSON.stringify(props).slice(0, 4000), new Date().toISOString()).run();
      return json({ ok: true });
    } catch {
      return json({ error: "bad_request" }, 400);
    }
  }
  if (path === "/api/_site/contact") {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { Allow: "POST, OPTIONS" } });
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed", message: "Post the contact form from the contact page." }, 405);
    if (!env.DB) return json({ ok: false, error: "not_connected", message: "The message store is not connected yet." }, 503);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "bad_request", message: "Send the form again." }, 400);
    }
    const email = text(body?.email, 200);
    const message = text(body?.message, 5000);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
      return json({ ok: false, error: "invalid", message: "Check the email address and the message, then send again." }, 400);
    }
    try {
      const result = await env.DB.prepare(
        "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
      ).bind(
        "msg_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join(""),
        text(body?.page, 200) || "/contact/",
        JSON.stringify({ name: text(body?.name, 120), email, message }),
        new Date().toISOString(),
      ).run();
      if (!result?.success || result.meta?.changes !== 1) throw new Error("Contact insert not confirmed");
      return json({ ok: true, stored: true });
    } catch {
      return json({ ok: false, stored: false, error: "not_stored", message: "The message was not stored. Try again in a moment." }, 500);
    }
  }
  return json({ ok: false, error: "not_found", message: "There is nothing at this address." }, 404);
}
