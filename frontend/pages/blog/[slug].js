import { useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';

import Layout from '../../components/layout/Layout';
import { useReveal } from '../../hooks/useReveal';
import PageBackdrop from '../../components/layout/PageBackdrop';
import { HandNote } from '../../components/ui/HandNote';
import ReadingProgress from '../../components/blog/ReadingProgress';
import ArticleContents from '../../components/blog/ArticleContents';
import { useLanguage } from '../../hooks/useLanguage';
import { t } from '../../locales/translations';
import { getArticle, getArticleLocales, getArticleSlugs } from '../../lib/articles';
import { useLocaleMeta, useLocalizedUrl } from '../../lib/seo';
import { formatArticleDate } from '../../utils/dateUtils';
import { ArrowLeft } from '../../components/ui/HandIcons';

export default function Article({ article, availableLocales }) {
  const rootRef = useRef(null);
  const proseRef = useRef(null);
  useReveal(rootRef);

  // Code blocks carry a copy button; one listener on the article handles all of them.
  useEffect(() => {
    const prose = proseRef.current;
    if (!prose) return undefined;
    const onClick = async (event) => {
      const button = event.target.closest('[data-copy]');
      if (!button) return;
      const code = button.closest('.code-block')?.querySelector('code');
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code.textContent);
        const label = button.textContent;
        button.textContent = button.dataset.copied;
        setTimeout(() => {
          button.textContent = label;
        }, 1600);
      } catch {
        // Clipboard access can be refused; the code stays selectable by hand.
      }
    };
    prose.addEventListener('click', onClick);
    return () => prose.removeEventListener('click', onClick);
  }, []);
  const { language } = useLanguage();
  const isEnglish = language === 'en-US';

  const path = `/blog/${article.slug}`;
  const canonical = useLocalizedUrl(path);
  const localeMeta = useLocaleMeta(path, availableLocales);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    datePublished: article.date,
    inLanguage: language,
    author: { '@type': 'Person', name: 'Enzo Araujo Duarte', url: 'https://enzoaraujo.site' },
    mainEntityOfPage: canonical,
  };

  return (
    <Layout>
      <div ref={rootRef}>
      <Head>
        <title>{`${article.title} | Enzo Araujo Duarte`}</title>
        <meta name="description" content={article.description} />
        {localeMeta}
        <meta property="og:type" content="article" />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.description} />
        <meta property="og:image" content="https://enzoaraujo.site/Images/art/og.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:image" content="https://enzoaraujo.site/Images/art/og.jpg" />
        <meta property="article:published_time" content={article.date} />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={article.title} />
        <meta name="twitter:description" content={article.description} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </Head>

      <ReadingProgress />

      <div className="relative min-h-screen">
        <PageBackdrop />

        <div className="relative z-10 container page-top">
          <div className="max-w-5xl mx-auto">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-label text-ash hover:text-ember transition-colors duration-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('blog.backToList', language)}
            </Link>

            <header data-reveal
              className="mt-10">
              <div className="flex items-center gap-3 flex-wrap text-xs">
                <time
                  dateTime={article.date}
                  className="font-semibold uppercase tracking-label text-ember tabular-nums"
                >
                  {formatArticleDate(article.date, isEnglish)}
                </time>
                <span className="text-ash">·</span>
                <span className="text-ash">
                  {article.readingMinutes} {t('blog.readingTime', language)}
                </span>
              </div>

              <h1 className="mt-5 font-display text-3xl tablet:text-4xl laptop:text-5xl font-semibold text-bone leading-[1.05] tracking-display text-balance">
                {article.title}
              </h1>

              <p className="mt-6 text-lg text-bone/55 leading-relaxed text-pretty">
                {article.description}
              </p>

              {article.tags.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-graphite text-bone/70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-10 h-px bg-bone/10" />
            </header>

            <ArticleContents headings={article.headings} variant="inline" />

            <div className="mt-12 grid grid-cols-1 laptop:grid-cols-[minmax(0,38rem)_minmax(0,1fr)] laptop:gap-16">
              <div>
                <div
                  ref={proseRef}
                  data-reveal
                  className="prose-article"
                  dangerouslySetInnerHTML={{ __html: article.html }}
                />
              </div>

              <aside>
                <ArticleContents headings={article.headings} variant="margin" />
              </aside>
            </div>

            <div className="mt-16 pt-10 border-t border-bone/10 flex flex-wrap items-center justify-between gap-6">
              <div>
                <HandNote arrow={null} rotate={-3} className="mb-2 block">
                  {t('craft.thanks', language)}
                </HandNote>
                <p className="text-sm text-ash">
                  {isEnglish ? 'Written by Enzo Araujo Duarte' : 'Escrito por Enzo Araujo Duarte'}
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cta-ghost text-bone/80 hover:text-ember"
              >
                {isEnglish ? 'Get in touch' : 'Falar comigo'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
    </Layout>
  );
}

export function getStaticPaths({ locales }) {
  const slugs = getArticleSlugs();

  return {
    paths: locales.flatMap((locale) => slugs.map((slug) => ({ params: { slug }, locale }))),
    fallback: false,
  };
}

export function getStaticProps({ params, locale, locales }) {
  const article = getArticle(params.slug, locale);
  if (!article) return { notFound: true };

  return { props: { article, availableLocales: getArticleLocales(params.slug, locales) } };
}
