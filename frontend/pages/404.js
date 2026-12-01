import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';

import Layout from '../components/layout/Layout';
import { HandNote } from '../components/ui/HandNote';
import { useLanguage } from '../hooks/useLanguage';
import { withAccent } from '../lib/accent';
import { FIXER_STORAGE_KEY, levelForXp } from '../lib/fixer';
import { gsap, useGSAP } from '../lib/gsap';
import * as M from '../lib/motion';
import { t } from '../locales/translations';
import { FiTool } from 'react-icons/fi';

const FIX_DURATION_S = 1.1;

// A returning visitor meets the form he evolved into; anyone else meets the apprentice.
function savedLevel() {
  try {
    const xp = parseInt(window.localStorage.getItem(FIXER_STORAGE_KEY), 10);
    return Number.isFinite(xp) && xp > 0 ? levelForXp(xp) : 1;
  } catch {
    return 1;
  }
}

/**
 * A dead link is the one place the mascot has a real job: the visitor taps
 * Fix, he repairs it, and they land back home.
 */
export default function Custom404() {
  const { language } = useLanguage();
  const router = useRouter();
  const [level, setLevel] = useState(1);
  const [status, setStatus] = useState('idle');
  const rootRef = useRef(null);
  const figureRef = useRef(null);

  useEffect(() => setLevel(savedLevel()), []);

  useGSAP(
    () => {
      if (M.prefersReducedMotion()) return;
      gsap.from(figureRef.current, { yPercent: 8, opacity: 0, duration: M.DURATION.slow, ease: M.EASE.expressive, delay: 0.15 });
    },
    { scope: rootRef }
  );

  const fix = () => {
    if (status !== 'idle') return;
    setStatus('fixing');
    const finish = () => {
      setStatus('fixed');
      router.push('/');
    };
    if (M.prefersReducedMotion()) {
      finish();
      return;
    }
    gsap
      .timeline({ onComplete: finish })
      .to(figureRef.current, { scaleY: 0.94, scaleX: 1.03, transformOrigin: '50% 100%', duration: 0.12, ease: 'power2.in' })
      .to(figureRef.current, { scaleY: 1.04, scaleX: 0.98, duration: 0.16, ease: 'power2.out' })
      .to(figureRef.current, { x: 4, duration: 0.05, repeat: 7, yoyo: true, ease: 'none' })
      .to(figureRef.current, { x: 0, scaleY: 1, scaleX: 1, duration: 0.4, ease: M.PLAY.settle })
      .to({}, { duration: FIX_DURATION_S - 0.9 });
  };

  return (
    <Layout>
      <Head>
        <title>{t('404.title', language)}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div ref={rootRef} className="container min-h-[calc(100svh-4rem)] flex flex-col-reverse items-center justify-center gap-10 py-24 laptop:flex-row laptop:justify-between laptop:gap-16">
        <div data-reveal className="max-w-xl text-center laptop:text-left">
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[0.95] tracking-display text-bone text-balance">
            {withAccent(t('404.heading', language))}
          </h1>
          <p className="mt-6 text-base tablet:text-lg leading-relaxed text-bone/70 text-pretty">{t('404.description', language)}</p>

          <div className="mt-10 flex flex-col items-center gap-4 largemobile:flex-row laptop:justify-start">
            <button type="button" onClick={fix} disabled={status !== 'idle'} aria-busy={status === 'fixing'} className="btn btn-primary inline-flex items-center gap-2 disabled:opacity-70">
              <FiTool aria-hidden="true" />
              {status === 'idle' ? t('404.fix', language) : t('404.fixing', language)}
            </button>
            <Link href="/blog" className="inline-flex min-h-[44px] items-center text-sm text-bone/70 underline underline-offset-4 decoration-bone/30 transition-colors hover:text-bone hover:decoration-bone">
              {t('404.blog', language)}
            </Link>
          </div>
          <p role="status" className="mt-4 min-h-[1.5rem] font-mono text-xs text-ash">
            {status === 'fixed' ? t('404.fixed', language) : ''}
          </p>
        </div>

        <div ref={figureRef} aria-hidden="true" className="relative aspect-[3/4] w-48 tablet:w-72 laptop:w-[26rem] shrink-0">
          <HandNote arrow="right" rotate={-6} delay={1.2} className="absolute left-2 top-10 hidden tablet:block">
            {t('craft.notfound', language)}
          </HandNote>
          <Image src={`/fixer/l${level}-rise.webp`} alt="" width={896} height={1200} unoptimized priority draggable={false} className="h-full w-full select-none" />
        </div>
      </div>
    </Layout>
  );
}
