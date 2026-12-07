/**
 * hinime reverse proxy — Cloudflare Worker (module syntax, no dependencies).
 *
 * Forwards every request to https://zanix.tr and adds a full set of browser
 * headers (User-Agent, Accept, Accept-Language, Referer, sec-fetch-*) so the
 * upstream stops answering 403 to datacenter IPs.
 *
 * Local check:  npx wrangler dev cloudflare/proxy-worker.js
 * Deploy:       npx wrangler deploy cloudflare/proxy-worker.js --name hinime-proxy
 *               (or paste this file into Workers → Create Worker in the dashboard)
 *
 * After deploying, set `baseurl` in src/config.ts to the Worker URL, e.g.
 *   baseurl: 'https://hinime-proxy.<your-subdomain>.workers.dev'
 */

const UPSTREAM = 'https://zanix.tr';
const UPSTREAM_URL = new URL(UPSTREAM);

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
  'Upgrade-Insecure-Requests': '1',
  'Sec-CH-UA': '"Chromium";v="131", "Not_A Brand";v="24", "Google Chrome";v="131"',
  'Sec-CH-UA-Mobile': '?0',
  'Sec-CH-UA-Platform': '"Windows"',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'same-origin',
  'Sec-Fetch-User': '?1',
};

// Headers Cloudflare or the client add that must not reach the upstream.
const REQUEST_STRIP = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'cf-connecting-ip',
  'cf-connecting-ipv6',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'cf-worker',
  'cf-ew-via',
  'cdn-loop',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'true-client-ip',
]);

// Headers the upstream sets that would confuse the caller if passed through.
const RESPONSE_STRIP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-security-policy',
  'content-security-policy-report-only',
  'strict-transport-security',
  'alt-svc',
]);

const isUpstreamReferer = value => {
  try {
    return new URL(value).host === UPSTREAM_URL.host;
  } catch {
    return false;
  }
};

/** Point any Referer/Origin coming from the Worker URL back at the upstream. */
const rewriteSiteHeader = value => {
  try {
    const url = new URL(value);
    if (url.host === UPSTREAM_URL.host) return value;
    return UPSTREAM_URL.origin + url.pathname + url.search;
  } catch {
    return value;
  }
};

const buildRequestHeaders = request => {
  const headers = new Headers();

  // Keep what the caller sent (cookies, X-Page-Token, X-Requested-With, UA from app…),
  // then override with the browser defaults below.
  for (const [key, value] of request.headers) {
    const lower = key.toLowerCase();
    if (REQUEST_STRIP.has(lower)) continue;
    if (lower === 'referer' || lower === 'origin') continue;
    headers.set(key, value);
  }

  for (const [key, value] of Object.entries(BROWSER_HEADERS)) {
    headers.set(key, value);
  }

  const referer = request.headers.get('referer');
  headers.set(
    'Referer',
    referer ? rewriteSiteHeader(referer) : UPSTREAM_URL.origin + new URL(request.url).pathname
  );

  const origin = request.headers.get('origin');
  if (origin) {
    headers.set('Origin', isUpstreamReferer(origin) ? origin : UPSTREAM_URL.origin);
  }

  // JSON/ajax calls must not advertise HTML as the expected type.
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  if (wantsJson) headers.set('Accept', 'application/json, text/plain, */*');

  return headers;
};

const proxy = async request => {
  const incoming = new URL(request.url);
  const target = new URL(UPSTREAM_URL.origin);
  target.pathname = incoming.pathname;
  target.search = incoming.search;

  const init = {
    method: request.method,
    headers: buildRequestHeaders(request),
    redirect: 'follow',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const upstream = await fetch(target.toString(), init);

  const headers = new Headers();
  for (const [key, value] of upstream.headers) {
    const lower = key.toLowerCase();
    if (RESPONSE_STRIP.has(lower)) continue;
    if (lower === 'location') {
      headers.set(key, rewriteSiteHeader(value));
      continue;
    }
    if (lower === 'set-cookie') continue; // added separately below
    headers.append(key, value);
  }

  for (const cookie of upstream.headers.getSetCookie?.() ?? []) {
    headers.append('Set-Cookie', cookie);
  }

  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Expose-Headers', 'Content-Length, X-Request-Id');

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
};

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);

    // Health/diagnostic endpoints — never forwarded upstream.
    if (pathname === '/__health') {
      return Response.json({
        status: 'ok',
        upstream: UPSTREAM,
        proxy: 'hinime-proxy',
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/__probe') {
      try {
        const upstream = await fetch(UPSTREAM + '/home', {
          headers: buildRequestHeaders(request),
          redirect: 'follow',
        });
        return Response.json({
          upstream: UPSTREAM + '/home',
          status: upstream.status,
          ok: upstream.ok,
          server: upstream.headers.get('server'),
          cfRay: upstream.headers.get('cf-ray'),
        });
      } catch (error) {
        return Response.json(
          { upstream: UPSTREAM + '/home', error: String(error?.message ?? error) },
          { status: 502 }
        );
      }
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers':
            request.headers.get('access-control-request-headers') ||
            'Content-Type, Authorization, X-Requested-With, X-Page-Token',
          'Access-Control-Max-Age': '600',
        },
      });
    }

    try {
      return await proxy(request);
    } catch (error) {
      return Response.json(
        {
          success: false,
          message: `Proxy error: ${String(error?.message ?? error)}`,
        },
        { status: 502, headers: { 'Access-Control-Allow-Origin': '*' } }
      );
    }
  },
};
