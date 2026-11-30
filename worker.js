// Cloudflare Worker proxy for GitHub Trending AI features
// Deploy this Worker at a URL, then configure that URL in the website's AI Settings.
// Add DEEPSEEK_API_KEY as a Worker Secret. Never put the API key in GitHub or frontend code.

const ALLOWED_ORIGIN = "https://offddo.github.io";
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGES = 4;
const MAX_TEXT_CHARS = 12_000;
const MAX_OUTPUT_TOKENS = 1200;

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
function reply(body, status, origin) {
  return new Response(body, { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (request.method !== "POST") return reply(JSON.stringify({ error: "POST only" }), 405, origin);
    if (!env.DEEPSEEK_API_KEY) return reply(JSON.stringify({ error: "Worker secret DEEPSEEK_API_KEY is not configured" }), 500, origin);

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_BYTES) return reply(JSON.stringify({ error: "Request too large" }), 413, origin);

    let payload;
    try { payload = await request.json(); } catch { return reply(JSON.stringify({ error: "Invalid JSON" }), 400, origin); }
    if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) {
      return reply(JSON.stringify({ error: "Invalid messages" }), 400, origin);
    }
    const messages = payload.messages.map(m => ({
      role: m?.role === "system" ? "system" : "user",
      content: typeof m?.content === "string" ? m.content.slice(0, MAX_TEXT_CHARS) : ""
    })).filter(m => m.content);
    if (!messages.length) return reply(JSON.stringify({ error: "Empty prompt" }), 400, origin);

    try {
      const upstream = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.DEEPSEEK_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages,
          temperature: 0.3,
          max_tokens: MAX_OUTPUT_TOKENS
        })
      });
      const text = await upstream.text();
      return reply(text, upstream.status, origin);
    } catch (err) {
      return reply(JSON.stringify({ error: "Upstream request failed" }), 502, origin);
    }
  }
};
