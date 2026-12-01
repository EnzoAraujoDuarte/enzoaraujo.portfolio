import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { useLanguage } from '../../hooks/useLanguage';
import { FIXER_STORAGE_KEY, levelForXp } from '../../lib/fixer';
import { getNavItems } from '../../lib/navigation';
import { t } from '../../locales/translations';
import { HandNote } from '../ui/HandNote';
import { FiArrowUpRight, FiGithub, FiLinkedin, FiMail } from 'react-icons/fi';

const SOCIAL_LINKS = [
  { label: 'GitHub', href: 'https://github.com/EnzoAraujoDuarte', Icon: FiGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/enzo-araujo-duarte/', Icon: FiLinkedin },
  { label: 'Email', href: 'mailto:araujoduarteenzo@gmail.com', Icon: FiMail },
];

/** The mascot looks over the top edge of the footer, as if he had been waiting down there. */
function FooterMascot() {
  const ref = useRef(null);
  const [level, setLevel] = useState(1);
  const [up, setUp] = useState(false);

  useEffect(() => {
    try {
      const xp = parseInt(window.localStorage.getItem(FIXER_STORAGE_KEY), 10);
      setLevel(levelForXp(Number.isFinite(xp) ? xp : 0));
    } catch {
      // Storage can be blocked: he is the apprentice then.
    }
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setUp(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setUp(true);
        observer.disconnect();
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute bottom-full right-6 h-24 w-28 overflow-hidden tablet:right-12 tablet:h-28 tablet:w-32 laptop:right-24">
      <Image
        src={`/fixer/l${level}-rise.webp`}
        alt=""
        width={896}
        height={1200}
        unoptimized
        draggable={false}
        className={`absolute left-0 top-0 h-auto w-full select-none transition-transform duration-[900ms] ease-out-expo motion-reduce:transition-none ${
          up ? 'translate-y-0' : 'translate-y-full'
        }`}
      />
    </div>
  );
}

export default function Footer() {
  const { language } = useLanguage();
  const isEnglish = language === 'en-US';

  const navLinks = getNavItems(language);

  return (
    <footer className="relative border-t border-bone/[0.07] bg-ink">
      <FooterMascot />
      <div className="container pt-20 tablet:pt-28 pb-10">
        <div data-reveal
          className="grid grid-cols-1 laptop:grid-cols-[minmax(0,1fr)_auto] gap-12 laptop:gap-20">
          <div className="relative">
            <HandNote arrow="right" rotate={-3} delay={0.8} className="absolute bottom-full right-[5.5rem] mb-6 hidden laptop:block">
              {t('craft.footer', language)}
            </HandNote>
            <Link href="/contact" className="group inline-block">
              <h2 className="font-display text-4xl tablet:text-5xl laptop:text-6xl font-semibold text-bone leading-[0.98] tracking-display text-balance">
                {t('footer.title', language)}
              </h2>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ember">
                {t('footer.cta', language)}
                <FiArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </div>

          <nav className="flex flex-col gap-10 largemobile:flex-row laptop:flex-col laptop:gap-12 largemobile:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-label text-ash mb-4">
                {isEnglish ? 'Navigate' : 'Navegar'}
              </p>
              <ul>
                {navLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-[44px] items-center text-sm text-bone/55 hover:text-bone transition-colors duration-200"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-label text-ash mb-4">
                {isEnglish ? 'Elsewhere' : 'Onde me achar'}
              </p>
              <ul>
                {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex min-h-[44px] items-center gap-2.5 text-sm text-bone/55 hover:text-bone transition-colors duration-200"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                      <FiArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-16 tablet:mt-20 pt-8 border-t border-bone/[0.06] flex flex-col largemobile:flex-row largemobile:items-center largemobile:justify-between gap-4">
          <p className="text-xs text-ash">
            © {new Date().getFullYear()} Enzo Araujo Duarte
          </p>
          <p className="text-xs text-ash">{t('footer.builtWith', language)}</p>
        </div>
      </div>
    </footer>
  );
}
