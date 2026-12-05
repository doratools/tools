export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Max-Age": "86400",
    };

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonResponse({ error: "Method not allowed" }, 405, corsHeaders);
    }

    const reqUrl = new URL(request.url);
    const targetParam = reqUrl.searchParams.get("url");

    if (!targetParam) {
      return jsonResponse(
        {
          ok: false,
          error: "Missing ?url= parameter",
          example: `${reqUrl.origin}/?url=https://www.joyland.ai/profile/EXAMPLE`,
        },
        400,
        corsHeaders
      );
    }

    let target;
    try {
      target = new URL(targetParam);
    } catch {
      return jsonResponse({ ok: false, error: "Invalid target URL" }, 400, corsHeaders);
    }

    // Only allow HTTPS/HTTP requests to joyland.ai domains
    if (!["http:", "https:"].includes(target.protocol)) {
      return jsonResponse({ ok: false, error: "Only HTTP/HTTPS URLs are allowed" }, 400, corsHeaders);
    }

    if (!isAllowedJoylandHost(target.hostname)) {
      return jsonResponse(
        { ok: false, error: "Forbidden host: only joyland.ai domains are permitted" },
        403,
        corsHeaders
      );
    }

    // Optional short-lived edge cache (30s) to protect against rapid refresh clicks
    const cache = caches.default;
    const cacheKey = new Request(
      `${reqUrl.origin}/?url=${encodeURIComponent(target.toString())}`,
      { method: "GET" }
    );

    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => headers.set(k, v));
      headers.set("X-Proxy-Cache", "HIT");
      return new Response(cached.body, { status: cached.status, headers });
    }

    try {
      const upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
          "Accept-Language": "en-US,en;q=0.9",
          "Referer": "https://www.joyland.ai/",
          "Cache-Control": "no-cache",
        },
      });

      const contentType = upstream.headers.get("content-type") || "text/html; charset=utf-8";
      const rawText = await upstream.text();

      const responseHeaders = new Headers({
        ...corsHeaders,
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=30, s-maxage=30",
        "X-Proxy-Cache": "MISS",
        "X-Upstream-Status": String(upstream.status),
      });

      const responseToCache = new Response(rawText, {
        status: upstream.status,
        headers: responseHeaders,
      });

      // Store in Cloudflare edge cache for 30 seconds
      ctx.waitUntil(cache.put(cacheKey, responseToCache.clone()));

      return responseToCache;
    } catch (err) {
      return jsonResponse(
        {
          ok: false,
          error: "Failed to fetch upstream Joyland URL",
          message: err instanceof Error ? err.message : String(err),
        },
        502,
        corsHeaders
      );
    }
  },
};

function isAllowedJoylandHost(hostname) {
  const host = hostname.toLowerCase();
  return host === "joyland.ai" || host.endsWith(".joyland.ai");
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}
