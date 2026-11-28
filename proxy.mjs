import { next } from '@vercel/functions';
import { MD_PAGES, MD_404 } from './api/_md-content.mjs';

const LEGACY_ALIASES = {
  '/work/cora-health': '/work/cora',
  '/work/grain-connect': '/work/grain',
  '/work/loka-energy': '/work/loka',
  '/work/south-west-food-and-drink': '/work/swfd'
};

/**
 * Normalise a request pathname so trailing slashes, `.html` suffixes, repeated
 * slashes, and legacy slugs map cleanly onto pre-rendered Markdown pages.
 */
function normalisePath(raw) {
  let decoded = String(raw || '/');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw pathname safely if a scanner sends malformed encoding.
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
  const lower = cleaned.toLowerCase() || '/';
  return Object.hasOwn(LEGACY_ALIASES, lower) ? LEGACY_ALIASES[lower] : lower;
}

export default function proxy(request) {
  const accept = (request.headers.get('accept') || '').toLowerCase();
  const isRead = request.method === 'GET' || request.method === 'HEAD';
  if (!isRead || !accept.includes('text/markdown')) {
    return next();
  }

  const pathname = normalisePath(new URL(request.url).pathname);
  const content = Object.hasOwn(MD_PAGES, pathname) ? MD_PAGES[pathname] : null;
  const status = content ? 200 : 404;
  const body = content || MD_404;

  const headers = {
    'Content-Type': 'text/markdown; charset=utf-8',
    Vary: 'Accept',
    'Cache-Control':
      status === 200 ? 'public, max-age=300, stale-while-revalidate=3600' : 'public, max-age=60',
    'X-Content-Type-Options': 'nosniff'
  };

  return new Response(request.method === 'HEAD' ? null : body, { status, headers });
}
