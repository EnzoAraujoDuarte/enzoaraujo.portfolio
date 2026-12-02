import Head from 'next/head';
import Link from 'next/link';

import Layout from '../components/layout/Layout';
import { HandNote } from '../components/ui/HandNote';
import { useLanguage } from '../hooks/useLanguage';
import { withAccent } from '../lib/accent';
import { t } from '../locales/translations';
import { FiArrowLeft } from 'react-icons/fi';

/** A dead link: say so plainly and give the visitor the way home. */
export default function Custom404() {
  const { language } = useLanguage();

  return (
    <Layout>
      <Head>
        <title>{t('404.title', language)}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="container flex min-h-[calc(100svh-4rem)] flex-col items-start justify-center py-24">
        <div className="relative max-w-xl">
          <HandNote arrow="right" rotate={-6} delay={0.8} className="absolute -top-10 right-0 hidden tablet:block">
            {t('craft.notfound', language)}
          </HandNote>
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[0.95] tracking-display text-bone text-balance">
            {withAccent(t('404.heading', language))}
          </h1>
          <p className="mt-6 text-base tablet:text-lg leading-relaxed text-bone/70 text-pretty">{t('404.description', language)}</p>

          <div className="mt-10 flex flex-col items-start gap-4 largemobile:flex-row largemobile:items-center">
            <Link href="/" className="btn btn-primary inline-flex items-center gap-2">
              <FiArrowLeft aria-hidden="true" />
              {t('404.home', language)}
            </Link>
            <Link href="/blog" className="inline-flex min-h-[44px] items-center text-sm text-bone/70 underline underline-offset-4 decoration-bone/30 transition-colors hover:text-bone hover:decoration-bone">
              {t('404.blog', language)}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
