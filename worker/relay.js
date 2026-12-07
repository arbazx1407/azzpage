/* Azz Page — Telegram relay (Cloudflare Worker).
   Deploy: Cloudflare dashboard -> Workers & Pages -> Create -> paste this file.
   Set secrets in the worker's Settings -> Variables:
     TG_BOT_TOKEN  = your BotFather token      (stays on the server, never public)
     TG_CHAT_ID    = your chat id (or leave empty to require chat_id in the body)
     AZZ_SECRET    = any long random string; the page sends it as X-Azz-Secret
   Then paste the worker URL into the page (SETUP / owner panel -> Relay worker URL).
*/
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-Azz-Secret",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return new Response("Azz Page relay is alive.", { headers: cors });

    const secretOk = !env.AZZ_SECRET || request.headers.get("X-Azz-Secret") === env.AZZ_SECRET;
    if (!secretOk) return new Response(JSON.stringify({ ok: false, error: "bad secret" }), { status: 403, headers: cors });

    let body = {};
    try { body = await request.json(); } catch (e) { return new Response(JSON.stringify({ ok: false, error: "bad json" }), { status: 400, headers: cors }); }

    const token = env.TG_BOT_TOKEN;
    const chat = env.TG_CHAT_ID || body.chat_id;
    if (!token || !chat) return new Response(JSON.stringify({ ok: false, error: "relay not configured" }), { status: 500, headers: cors });

    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: String(body.text || "").slice(0, 4000),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const out = await tg.json();
    return new Response(JSON.stringify(out), { status: tg.status, headers: cors });
  },
};
