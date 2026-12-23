// 栞日網站 Worker：公開頁面讀取雲端內容；後台只有通過 Cloudflare Access 驗證的人能改。
// 儲存空間（KV 綁定名稱 CONTENT）：
//   "content"   目前網站內容（JSON）
//   "content_prev" 上一版內容（備份）
//   "img:<id>"  後台上傳的圖片

const MAX_IMG = 24 * 1024 * 1024;   // KV 單筆上限 25 MiB
const MAX_JSON = 5 * 1024 * 1024;
const STATE_RE = /(<script type="application\/json" id="state">)([\s\S]*?)(<\/script>)/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === '/' || p === '/index.html') return page(request, env, false);
      if (p === '/admin' || p === '/admin/') {
        const who = await verifyAccess(request, env);
        if (!who) return deny();
        return page(request, env, true);
      }
      if (p.startsWith('/api/img/') && request.method === 'GET') return image(request, env, ctx, p.slice(9));
      if (p === '/api/admin/content' && request.method === 'POST') return saveContent(request, env, url);
      if (p === '/api/admin/upload' && request.method === 'POST') return upload(request, env, url);
      if (p.startsWith('/api/')) return json({ error: 'not_found' }, 404);
      return env.ASSETS.fetch(request);
    } catch (e) {
      return json({ error: 'server_error' }, 500);
    }
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
function deny() {
  return new Response('需要登入才能使用後台。', { status: 401, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' } });
}

async function page(request, env, admin) {
  const res = await env.ASSETS.fetch(new Request(new URL('/index.html', request.url).toString()));
  let html = await res.text();
  if (env.CONTENT) {
    const saved = await env.CONTENT.get('content');
    if (saved) {
      const safe = saved.replace(/</g, '\\u003c');
      html = html.replace(STATE_RE, (_m, a, _b, c) => a + safe + c);
    }
  }
  if (admin) html = html.replace('<html', '<html data-admin="1"');
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
      ...(admin ? { 'x-robots-tag': 'noindex' } : {}),
    },
  });
}

async function image(request, env, ctx, id) {
  if (!/^[0-9a-f]{32}$/.test(id) || !env.CONTENT) return json({ error: 'not_found' }, 404);
  const cache = caches.default;
  const key = new Request(new URL('/api/img/' + id, request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const { value, metadata } = await env.CONTENT.getWithMetadata('img:' + id, 'arrayBuffer');
  if (!value) return json({ error: 'not_found' }, 404);
  const res = new Response(value, {
    headers: {
      'content-type': (metadata && metadata.type) || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

function sameOrigin(request, url) {
  const o = request.headers.get('origin');
  return !o || o === url.origin;
}

async function saveContent(request, env, url) {
  if (!(await verifyAccess(request, env))) return deny();
  if (!sameOrigin(request, url)) return json({ error: 'bad_origin' }, 403);
  if (!env.CONTENT) return json({ error: 'no_storage' }, 500);
  const text = await request.text();
  if (text.length > MAX_JSON) return json({ error: 'too_large' }, 413);
  let data;
  try { data = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  if (!data || typeof data !== 'object' || !Array.isArray(data.works) || !data.site || !data.donate || !data.rules) {
    return json({ error: 'bad_shape' }, 400);
  }
  const prev = await env.CONTENT.get('content');
  if (prev) await env.CONTENT.put('content_prev', prev);
  await env.CONTENT.put('content', JSON.stringify(data));
  return json({ ok: true });
}

async function upload(request, env, url) {
  if (!(await verifyAccess(request, env))) return deny();
  if (!sameOrigin(request, url)) return json({ error: 'bad_origin' }, 403);
  if (!env.CONTENT) return json({ error: 'no_storage' }, 500);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(type)) return json({ error: 'unsupported_type' }, 415);
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_IMG) return json({ error: 'too_large' }, 413);
  if (buf.byteLength < 16) return json({ error: 'empty' }, 400);
  const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.CONTENT.put('img:' + id, buf, { metadata: { type } });
  return json({ id, url: '/api/img/' + id });
}

/* ---------- Cloudflare Access 驗證（無設定就一律拒絕） ---------- */
let jwksCache = { at: 0, keys: null };
async function getKeys(env) {
  if (jwksCache.keys && Date.now() - jwksCache.at < 3600e3) return jwksCache.keys;
  const r = await fetch('https://' + env.TEAM_DOMAIN + '/cdn-cgi/access/certs');
  if (!r.ok) throw new Error('jwks');
  const j = await r.json();
  jwksCache = { at: Date.now(), keys: j.keys || [] };
  return jwksCache.keys;
}
function b64u(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
export async function verifyAccess(request, env) {
  try {
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token || !env.TEAM_DOMAIN || !env.POLICY_AUD) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const dec = new TextDecoder();
    const header = JSON.parse(dec.decode(b64u(parts[0])));
    if (header.alg !== 'RS256') return null;
    const jwk = (await getKeys(env)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    if (!ok) return null;
    const c = JSON.parse(dec.decode(b64u(parts[1])));
    const now = Math.floor(Date.now() / 1000);
    if (typeof c.exp !== 'number' || c.exp < now) return null;
    if (typeof c.nbf === 'number' && c.nbf > now + 60) return null;
    if (c.iss !== 'https://' + env.TEAM_DOMAIN) return null;
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (!aud.includes(env.POLICY_AUD)) return null;
    return c;
  } catch {
    return null;
  }
}
