import { useRouter } from 'next/router';

export const SITE_URL = 'https://enzoaraujo.site';

/**
 * Absolute URL of a page in one locale. The default locale has no prefix, and
 * the home page has no trailing slash, which is how Next serves both.
 */
export function localeUrl(path, locale, defaultLocale) {
  const prefix = locale === defaultLocale ? '' : `/${locale}`;
  return `${SITE_URL}${prefix}${path === '/' ? '' : path}`;
}

/** This page's own absolute URL, in the locale being served. */
export function useLocalizedUrl(path) {
  const { locale, defaultLocale } = useRouter();
  return localeUrl(path, locale, defaultLocale);
}

/**
 * The picture that shows when a page is shared, in the language being served. They are drawn by
 * `npm run share-images` into public/share, one per page and one per article.
 */
export function useShareImage(name) {
  const { locale } = useRouter();
  const url = `${SITE_URL}/share/${name}.${locale}.png`;
  return [
    <meta key="og:image" property="og:image" content={url} />,
    <meta key="og:image:width" property="og:image:width" content="1200" />,
    <meta key="og:image:height" property="og:image:height" content="630" />,
    <meta key="twitter:image" name="twitter:image" content={url} />,
  ];
}

/**
 * Head tags that say which URL this page is and where its translations live.
 * Each locale is its own canonical, so a search engine keeps both languages
 * instead of folding one into the other. `availableLocales` narrows the
 * alternates for content that is not translated everywhere.
 */
export function useLocaleMeta(path, availableLocales) {
  const { locales, defaultLocale } = useRouter();
  const alternates = availableLocales ?? locales;
  const url = useLocalizedUrl(path);
  const fallbackLocale = alternates.includes(defaultLocale) ? defaultLocale : alternates[0];

  return [
    <link key="canonical" rel="canonical" href={url} />,
    <meta key="og:url" property="og:url" content={url} />,
    ...alternates.map((alternate) => (
      <link
        key={`alternate-${alternate}`}
        rel="alternate"
        hrefLang={alternate}
        href={localeUrl(path, alternate, defaultLocale)}
      />
    )),
    <link
      key="alternate-x-default"
      rel="alternate"
      hrefLang="x-default"
      href={localeUrl(path, fallbackLocale, defaultLocale)}
    />,
  ];
}
