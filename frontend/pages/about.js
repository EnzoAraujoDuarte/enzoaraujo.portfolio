import { useMemo, useRef } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';

import Layout from '../components/layout/Layout';
import PageBackdrop from '../components/layout/PageBackdrop';
import SectionHeading from '../components/about/SectionHeading';
import CareerTimeline from '../components/about/CareerTimeline';
import { HandNote } from '../components/ui/HandNote';
import { useReveal } from '../hooks/useReveal';
import { useLanguage } from '../hooks/useLanguage';
import { useLocaleMeta, useShareImage } from '../lib/seo';
import { t } from '../locales/translations';
import { getCareer, getEducation } from '../components/about/data';
import { FiArrowUpRight, FiCheck } from 'react-icons/fi';

function AboutHero({ language, isEnglish }) {
  return (
    <section
      data-reveal-group
      className="grid grid-cols-1 tablet:grid-cols-[minmax(0,1fr)_auto] tablet:items-end gap-10 tablet:gap-14">
      <div>
        <h1 data-reveal className="font-display text-4xl tablet:text-5xl laptop:text-6xl desktop:text-7xl font-semibold text-bone leading-[0.98] tracking-display text-balance">
          {t('about.headline', language)}
        </h1>

        <p data-reveal className="mt-8 text-sm text-bone/80">
          <span className="font-medium text-bone">{t('about.currentRole', language)}</span>
          <span aria-hidden="true" className="mx-2.5 text-ember">/</span>
          <span className="text-ash">{isEnglish ? 'New York, remote' : 'Nova York, remoto'}</span>
        </p>

        <div data-reveal className="mt-8">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold cta text-ink"
          >
            {t('home.cta.button', language)}
            <FiArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <figure data-reveal className="mx-auto w-full max-w-[19rem] flex-shrink-0 tablet:mx-0 tablet:max-w-[17rem] laptop:max-w-[21rem]">
        {/* The note is part of the flow, so it sits above the photo on a phone too. */}
        <div className="mb-8 pl-2">
          <HandNote arrow="down" rotate={-6} delay={0.6}>
            {t('craft.about', language)}
          </HandNote>
        </div>

        <div className="relative aspect-[4/5] overflow-hidden">
          <Image
            src="/Images/enzo-profile.webp"
            alt="Enzo Araujo Duarte"
            fill
            sizes="(max-width: 768px) 304px, (max-width: 1024px) 272px, 336px"
            className="object-cover object-[center_18%]"
            priority
            quality={88}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent"
          />
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-ember/70 pt-3">
          <figcaption className="meta">Enzo Araujo Duarte</figcaption>
          <span className="font-mono text-xs text-ash">
            {isEnglish ? 'New York · Remote' : 'Nova York · Remoto'}
          </span>
        </div>
      </figure>
    </section>
  );
}

function EducationSection({ language, isEnglish }) {
  const education = useMemo(() => getEducation(isEnglish), [isEnglish]);

  return (
    <section>
      <SectionHeading title={t('about.education.title', language)} />

      <div>
        {education.map((item) => (
          <article data-reveal
            key={item.institution}
            className="flex items-start gap-5 py-7 border-t border-bone/10 last:border-b">
            <div className="relative w-11 h-11 flex-shrink-0 mt-0.5 opacity-80">
              <Image src={item.logo} alt={item.institution} fill className="object-contain" />
            </div>

            <div className="min-w-0 flex-grow">
              <div className="flex items-center gap-2.5 flex-wrap mb-2">
                <p className="text-xs font-semibold uppercase tracking-label text-ember">
                  {item.institution} — {item.period}
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-label ${
                    item.isOngoing ? 'text-ember' : 'text-signal-ok'
                  }`}
                >
                  {item.isOngoing ? null : <FiCheck size={9} />}
                  {item.status}
                </span>
              </div>

              <h3 className="font-display text-lg laptop:text-xl font-semibold text-bone leading-snug tracking-title">
                {item.degree}
              </h3>

              <span aria-hidden="true" className="hand mt-2 inline-block -rotate-2 text-ember">
                {item.isOngoing ? t('craft.studying', language) : t('craft.started', language)}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ClosingCallToAction({ language }) {
  return (
    <section data-reveal className="pt-4">
      <div className="h-px bg-bone/10 mb-10 tablet:mb-14" />

      <div className="flex flex-col tablet:flex-row tablet:items-end tablet:justify-between gap-8">
        <h2 className="font-display text-2xl tablet:text-3xl laptop:text-4xl font-semibold text-bone tracking-display leading-tight max-w-lg text-balance">
          {t('about.cta.title', language)}
        </h2>

        <div className="flex flex-shrink-0 items-center gap-5">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold cta text-ink"
          >
            {t('home.cta.button', language)}
            <FiArrowUpRight className="w-4 h-4" />
          </Link>
          <span aria-hidden="true" className="hand -rotate-3 text-ember">
            {t('craft.cta', language)}
          </span>
        </div>
      </div>
    </section>
  );
}

export default function About() {
  const rootRef = useRef(null);
  const { language } = useLanguage();
  const isEnglish = language === 'en-US';
  const localeMeta = useLocaleMeta('/about');
  const shareImage = useShareImage('about');

  const career = useMemo(() => getCareer(isEnglish), [isEnglish]);

  useReveal(rootRef, [isEnglish]);

  const pageTitle = isEnglish
    ? 'About | Enzo Araujo Duarte — Software Developer'
    : 'Sobre | Enzo Araujo Duarte — Desenvolvedor de Software';

  const pageDescription = isEnglish
    ? 'Software Developer at 260 Sample Sale, working on Shopify storefronts and internal systems with PHP, Laravel, React, Next.js, Liquid and GraphQL, backed by an enterprise SAP/ABAP foundation.'
    : 'Software Developer na 260 Sample Sale, atuando em lojas Shopify e sistemas internos com PHP, Laravel, React, Next.js, Liquid e GraphQL, com base em sistemas corporativos SAP/ABAP.';

  return (
    <Layout>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        {localeMeta}

        <meta property="og:type" content="profile" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />

        <meta name="twitter:card" content="summary_large_image" />
        {shareImage}
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
      </Head>

      <div ref={rootRef} className="relative min-h-screen">
        <PageBackdrop />

        <div className="relative z-10 container page-top">
          <AboutHero language={language} isEnglish={isEnglish} />

          <div className="mt-20 tablet:mt-28 space-y-20 tablet:space-y-28">
            <section>
              <SectionHeading title={t('about.career.title', language)} />
              <div className="mb-8 pl-2">
                <HandNote arrow="down" rotate={-3} delay={0.4}>
                  {t('craft.career', language)}
                </HandNote>
              </div>
              <div className="mt-8">
                <CareerTimeline career={career} isEnglish={isEnglish} />
              </div>
            </section>

            <EducationSection language={language} isEnglish={isEnglish} />

            <ClosingCallToAction language={language} />
          </div>
        </div>
      </div>
    </Layout>
  );
}
