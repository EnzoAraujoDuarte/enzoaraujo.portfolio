import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiBookOpen, FiHome, FiMail, FiUser } from 'react-icons/fi';

import { useLanguage } from '../../hooks/useLanguage';
import { getNavItems, isActiveRoute } from '../../lib/navigation';

const ICONS = {
  '/': FiHome,
  '/about': FiUser,
  '/blog': FiBookOpen,
  '/contact': FiMail,
};

/**
 * The phone's version of the main navigation: a bar at the thumb instead of a
 * menu behind a button. Hidden from the tablet breakpoint up, where the header
 * carries the links.
 */
export default function MobileTabBar() {
  const { language } = useLanguage();
  const { pathname } = useRouter();

  const items = getNavItems(language);
  const activeIndex = items.findIndex((item) => isActiveRoute(pathname, item.href));

  return (
    <nav
      aria-label={language === 'en-US' ? 'Main' : 'Principal'}
      className="tablet:hidden fixed inset-x-0 bottom-0 z-40 border-t border-bone/10 bg-ink/80 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      {activeIndex >= 0 && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 h-0.5 w-1/4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        >
          <span className="mx-auto block h-full w-8 rounded-full bg-ember" />
        </span>
      )}

      <ul className="grid grid-cols-4">
        {items.map((item) => {
          const active = isActiveRoute(pathname, item.href);
          const Icon = ICONS[item.href];

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-meta transition-colors duration-300 active:opacity-60 ${
                  active ? 'text-bone' : 'text-ash'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
