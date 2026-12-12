// Optional free Cloudflare Worker proxy for remote GitHub Models access from studio.html.
// Deploy via Cloudflare Dashboard Workers (free tier) — uses caller's own GitHub PAT header.

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const allowOrigin =
      origin === "https://mahamudul03.github.io" || origin.startsWith("http://127.0.0.1:")
        ? origin
        : "https://mahamudul03.github.io";

    const corsHeaders = {
      "Access-Control-Allow-Origin": allowOrigin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-GitHub-Token",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method === "GET") {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = request.headers.get("X-GitHub-Token") || "";
    if (!token) {
      return new Response(JSON.stringify({ error: "Missing X-GitHub-Token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const upstream = await fetch("https://models.github.ai/inference/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: await request.text(),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  },
};
