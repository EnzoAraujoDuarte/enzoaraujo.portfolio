import { t } from '../locales/translations';

const ROUTES = [
  { key: 'nav.home', href: '/' },
  { key: 'nav.about', href: '/about' },
  { key: 'nav.blog', href: '/blog' },
  { key: 'nav.contact', href: '/contact' },
];

/** The site's main destinations, labelled in the given language. */
export function getNavItems(language) {
  return ROUTES.map(({ key, href }) => ({ name: t(key, language), href }));
}

export function isActiveRoute(pathname, href) {
  return href === '/' ? pathname === href : pathname.startsWith(href);
}
