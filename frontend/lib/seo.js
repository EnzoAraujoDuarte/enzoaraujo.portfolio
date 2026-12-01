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
