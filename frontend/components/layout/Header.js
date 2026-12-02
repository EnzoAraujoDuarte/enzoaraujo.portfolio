import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useLanguage } from '../../hooks/useLanguage';
import { getNavItems, isActiveRoute } from '../../lib/navigation';
import { FiGlobe } from 'react-icons/fi';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { language, toggleLanguage } = useLanguage();
  const router = useRouter();

  const languageText = language === 'pt-BR' ? 'EN' : 'PT';

  // Detectar scroll para efeito sutil de backdrop
  useEffect(() => {
    let frame = null;

    const handleScroll = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 20);
        frame = null;
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  const navItems = useMemo(() => getNavItems(language), [language]);

  const isActive = (href) => isActiveRoute(router.pathname, href);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled
          ? 'bg-ink/95 tablet:bg-ink/50 tablet:backdrop-blur-md border-b border-bone/[0.06]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="container">
        <div className="flex items-center justify-between h-16 tablet:h-20">
          {/* Logo */}
          <Link
            href="/"
            className="relative z-10 font-display text-xl tablet:text-2xl font-semibold tracking-display group flex items-baseline gap-0.5"
          >
            <span className="text-bone">Enzo</span>
            <span className="text-ash transition-colors duration-300 group-hover:text-bone/70">
              Araujo
            </span>
            <span className="h-1 w-1 rounded-full bg-ember transition-transform duration-500 group-hover:scale-150" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden tablet:flex items-center gap-1 laptop:gap-2">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`relative flex min-h-[44px] items-center px-4 font-mono text-xs uppercase tracking-meta transition-colors duration-300 group ${
                  isActive(item.href) ? 'text-bone' : 'text-ash hover:text-bone'
                }`}
              >
                {/* Clipped swap: the label slides out while its twin slides in */}
                <span className="relative block overflow-hidden">
                  <span className="block transition-transform duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-full">
                    {item.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 block translate-y-full transition-transform duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
                  >
                    {item.name}
                  </span>
                </span>

                {/* Indicador de página ativa */}
                <span
                  className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-ember rounded-full transition-[width,background-color] duration-300 ${
                    isActive(item.href)
                      ? 'w-6'
                      : 'w-0 group-hover:w-4 group-hover:bg-ash'
                  }`}
                />
              </Link>
            ))}

            {/* Separador */}
            <div className="w-px h-5 bg-bone/15 mx-2" />

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-ash hover:text-bone transition-colors duration-300 rounded-lg hover:bg-bone/[0.04]"
              aria-label={`Switch to ${languageText}`}
            >
              <FiGlobe className="w-4 h-4" />
              <span>{languageText}</span>
            </button>
          </div>

          {/* On a phone the links live in the tab bar, so the header keeps only the language switch */}
          <button
            onClick={toggleLanguage}
            className="tablet:hidden flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-medium text-bone/80 transition-colors duration-300 hover:text-bone"
            aria-label={`Switch to ${languageText}`}
          >
            <FiGlobe className="w-4 h-4" />
            <span>{languageText}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
