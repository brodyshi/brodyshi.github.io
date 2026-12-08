import { config } from '../config';

export function GET() {
  const sitemap = new URL('/sitemap-index.xml', config.url).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
