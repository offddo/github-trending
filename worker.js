// Cloudflare Worker proxy for GitHub Trending AI features.
// Keep DEEPSEEK_API_KEY and TURNSTILE_SECRET in Worker Runtime Secrets only.

const ALLOWED_ORIGIN = "https://offddo.github.io";
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGES = 4;
const MAX_TEXT_CHARS = 12_000;
const MAX_OUTPUT_TOKENS = 1200;
const TURNSTILE_EXPECTED_HOSTNAME = "offddo.github.io";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
function reply(body, status) {
  return new Response(body, { status, headers: { ...corsHeaders(), "Content-Type": "application/json" } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    if (request.method !== "POST") return reply(JSON.stringify({ error: "POST only" }), 405);
    if (!env.DEEPSEEK_API_KEY) return reply(JSON.stringify({ error: "Worker secret DEEPSEEK_API_KEY is not configured" }), 500);
    if (!env.TURNSTILE_SECRET) return reply(JSON.stringify({ error: "Worker secret TURNSTILE_SECRET is not configured" }), 500);
    if (!env.AI_RATE_LIMITER) return reply(JSON.stringify({ error: "Rate limiter binding AI_RATE_LIMITER is not configured" }), 503);

    // Approximate per-IP limit: 10 AI requests per 60 seconds.
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success: withinLimit } = await env.AI_RATE_LIMITER.limit({ key: ip });
    if (!withinLimit) return reply(JSON.stringify({ error: "请求过于频繁，请稍后再试（每分钟最多 10 次）" }), 429);

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_BYTES) return reply(JSON.stringify({ error: "Request too large" }), 413);

    let payload;
    try { payload = await request.json(); } catch { return reply(JSON.stringify({ error: "Invalid JSON" }), 400); }
    if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) {
      return reply(JSON.stringify({ error: "Invalid messages" }), 400);
    }
    if (typeof payload.turnstileToken !== "string" || !payload.turnstileToken) {
      return reply(JSON.stringify({ error: "请先完成人机验证" }), 403);
    }

    // Turnstile tokens are single-use and expire after five minutes.
    try {
      const form = new URLSearchParams();
      form.set("secret", env.TURNSTILE_SECRET);
      form.set("response", payload.turnstileToken);
      if (ip !== "unknown") form.set("remoteip", ip);
      const verificationResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString()
      });
      const verification = await verificationResponse.json();
      if (!verification.success || verification.hostname !== TURNSTILE_EXPECTED_HOSTNAME) {
        return reply(JSON.stringify({ error: "人机验证未通过，请重新验证后再试" }), 403);
      }
    } catch {
      return reply(JSON.stringify({ error: "无法完成安全验证，请稍后重试" }), 502);
    }

    const messages = payload.messages.map(m => ({
      role: m?.role === "system" ? "system" : "user",
      content: typeof m?.content === "string" ? m.content.slice(0, MAX_TEXT_CHARS) : ""
    })).filter(m => m.content);
    if (!messages.length) return reply(JSON.stringify({ error: "Empty prompt" }), 400);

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
      return reply(text, upstream.status);
    } catch {
      return reply(JSON.stringify({ error: "Upstream request failed" }), 502);
    }
  }
};
