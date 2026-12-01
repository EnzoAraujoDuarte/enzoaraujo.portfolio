import { useEffect, useState } from 'react';

import { useLanguage } from '../../hooks/useLanguage';
import { t } from '../../locales/translations';

/** The article's sections as a list that follows the reader: `margin` sits beside the text on wide screens, `inline` folds up on phones. */
export default function ArticleContents({ headings, variant }) {
  const { language } = useLanguage();
  const [active, setActive] = useState(headings[0]?.id ?? null);

  useEffect(() => {
    const nodes = headings.map((heading) => document.getElementById(heading.id)).filter(Boolean);
    if (!nodes.length || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    nodes.forEach((node) => observer.observe(node));

    // The last section may never reach the observed band when the page ends first, so at the very bottom it wins.
    const onScroll = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) setActive(nodes[nodes.length - 1].id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [headings]);

  if (headings.length < 3) return null;

  const list = (
    <ol className="space-y-2.5 text-sm">
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            className={`block border-l py-0.5 pl-4 transition-colors duration-200 ${
              active === heading.id ? 'border-ember text-bone' : 'border-bone/10 text-ash hover:text-bone'
            }`}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === 'inline') {
    return (
      <details className="mt-10 border-y border-bone/10 py-4 laptop:hidden">
        <summary className="cursor-pointer text-sm font-semibold text-bone">{t('blog.contents', language)}</summary>
        <div className="mt-4">{list}</div>
      </details>
    );
  }

  return (
    <nav aria-label={t('blog.contents', language)} className="sticky top-28 hidden laptop:block">
      <p className="meta mb-4">{t('blog.contents', language)}</p>
      {list}
    </nav>
  );
}
