import { MD_PAGES, MD_404 } from './_md-content.mjs';

/**
 * Normalise a request path so trailing slashes, `.html` suffixes, and
 * repeated slashes resolve consistently against pre-rendered Markdown pages.
 */
function normalisePath(raw) {
  let decoded = String(raw || '/');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw path safely when an external scanner sends malformed encoding.
  }

  let cleaned = decoded.split('?')[0].split('#')[0].trim();
  if (!cleaned.startsWith('/')) {
    cleaned = `/${cleaned}`;
  }
  cleaned = cleaned.replace(/\/{2,}/g, '/');
  cleaned = cleaned.replace(/\/index\.html$/i, '');
  cleaned = cleaned.replace(/\.html$/i, '');
  if (cleaned.length > 1) {
    cleaned = cleaned.replace(/\/+$/, '');
  }
  return cleaned.toLowerCase() || '/';
}

function resolveMarkdown(request) {
  const url = new URL(request.url);
  const path = normalisePath(url.searchParams.get('path') || '/');
  const content = Object.hasOwn(MD_PAGES, path) ? MD_PAGES[path] : null;
  const status = content ? 200 : 404;

  return {
    status,
    body: content || MD_404,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'Cache-Control':
        status === 200 ? 'public, max-age=300, stale-while-revalidate=3600' : 'public, max-age=60',
      'X-Content-Type-Options': 'nosniff'
    }
  };
}

export function GET(request) {
  const { status, body, headers } = resolveMarkdown(request);
  return new Response(body, { status, headers });
}

export function HEAD(request) {
  const { status, headers } = resolveMarkdown(request);
  return new Response(null, { status, headers });
}
