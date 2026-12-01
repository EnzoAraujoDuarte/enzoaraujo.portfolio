import { getArticleLocales, getArticleSummaries } from '../lib/articles';
import { localeUrl } from '../lib/seo';

/**
 * One entry per language version. Each lists every version, itself included,
 * which is what search engines expect of hreflang annotations.
 */
function urlEntries(path, locales, defaultLocale, lastmod, priority) {
  const fallbackLocale = locales.includes(defaultLocale) ? defaultLocale : locales[0];
  const alternates = [
    ...locales.map((locale) => ({ hreflang: locale, href: localeUrl(path, locale, defaultLocale) })),
    { hreflang: 'x-default', href: localeUrl(path, fallbackLocale, defaultLocale) },
  ]
    .map(
      ({ hreflang, href }) =>
        `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
    )
    .join('\n');

  return locales.map(
    (locale) => `  <url>
    <loc>${localeUrl(path, locale, defaultLocale)}</loc>
${alternates}
    <lastmod>${lastmod}</lastmod>
    <priority>${priority}</priority>
  </url>`
  );
}

export function getServerSideProps({ res, locales, defaultLocale }) {
  const today = new Date().toISOString().slice(0, 10);

  const pages = [
    ...urlEntries('/', locales, defaultLocale, today, '1.0'),
    ...urlEntries('/about', locales, defaultLocale, today, '0.9'),
    ...urlEntries('/blog', locales, defaultLocale, today, '0.8'),
    ...urlEntries('/contact', locales, defaultLocale, today, '0.6'),
    ...getArticleSummaries(defaultLocale).flatMap((article) =>
      urlEntries(
        `/blog/${article.slug}`,
        getArticleLocales(article.slug, locales),
        defaultLocale,
        article.date,
        '0.7'
      )
    ),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'text/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate');
  res.write(sitemap);
  res.end();

  return { props: {} };
}

export default function Sitemap() {
  return null;
}
