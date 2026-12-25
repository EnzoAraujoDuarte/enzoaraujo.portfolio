import { useEffect, useRef } from 'react';
import { HandNote } from '../ui/HandNote';
import { useLanguage } from '../../hooks/useLanguage';
import { withAccent } from '../../lib/accent';
import { ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/motion';
import { t } from '../../locales/translations';

const GAME = 'https://career-brawl.vercel.app';

/**
 * The door to Career Brawl. Enzo opens it and walks in, and its light covers the page while the game takes over.
 * Whoever comes back from the game (?from=game) finds him walking out of the same door.
 * A still picture stands in until the 3D scene is wanted; with reduced motion or data saving it is a plain link.
 */
export default function GameDoor() {
  const { language } = useLanguage();
  const stage = useRef(null);
  const canvas = useRef(null);
  const still = useRef(null);
  const ink = useRef(null);
  const light = useRef(null);
  const door = useRef({ mode: 'still', scene: null, loading: null, frame: 0 });
  const href = `${GAME}/?from=site&lang=${language === 'en-US' ? 'en' : 'pt'}`;

  const load = () => {
    const d = door.current;
    if (prefersReducedMotion() || navigator.connection?.saveData) return Promise.resolve(null);
    d.loading ??= import('../../lib/doorScene')
      .then(async (m) => {
        d.scene = await m.createDoorScene(canvas.current, '/door/');
        d.times = m;
        return d.scene;
      })
      .catch(() => null); // no WebGL: the picture and the link still work
    return d.loading;
  };

  const showScene = (on) => {
    canvas.current.style.opacity = on ? 1 : 0;
    still.current.style.opacity = on ? 0 : 1;
  };
  // step(seconds since the start, clock) runs every frame until it returns false
  const run = (step) => {
    const d = door.current;
    cancelAnimationFrame(d.frame);
    const start = performance.now();
    const frame = (now) => {
      if (step((now - start) / 1000, now / 1000) !== false) d.frame = requestAnimationFrame(frame);
    };
    d.frame = requestAnimationFrame(frame);
  };
  const rest = () => {
    const d = door.current;
    cancelAnimationFrame(d.frame);
    d.mode = 'still';
    showScene(false);
  };
  const idle = () => {
    const d = door.current;
    d.mode = 'idle';
    showScene(true);
    run((_, clock) => {
      d.scene.place(stage.current.getBoundingClientRect());
      d.scene.idle(clock);
    });
  };
  const wake = () => load().then((scene) => scene && door.current.mode === 'still' && idle());

  const enter = async (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || prefersReducedMotion()) return; // the plain link
    const d = door.current;
    if (d.mode === 'going') return; // a second press doesn't wait for the walk
    event.preventDefault();
    d.mode = 'going';
    const scene = await Promise.race([load(), new Promise((resolve) => { setTimeout(resolve, 900); })]);
    if (!scene) {
      window.location.assign(href);
      return;
    }
    const rect = stage.current.getBoundingClientRect();
    window.lenis?.stop();
    showScene(true);
    ink.current.style.opacity = 1;
    run((seconds, clock) => {
      scene.place(rect, scene.zoomAt(seconds));
      scene.enter(seconds, clock);
      light.current.style.opacity = scene.floodAt(seconds);
      if (seconds < d.times.ENTER) return true;
      window.location.assign(href);
      return false;
    });
  };

  useEffect(() => {
    const d = door.current;
    const comeOut = async () => {
      ink.current.style.opacity = 0;
      light.current.style.opacity = 0;
      window.lenis?.start();
      rest();
      const scene = await load();
      if (!scene) return;
      d.mode = 'back';
      showScene(true);
      run((seconds, clock) => {
        scene.place(stage.current.getBoundingClientRect());
        scene.leave(seconds, clock);
        if (seconds < d.times.LEAVE) return true;
        idle();
        return false;
      });
    };
    // the Back button brings the page back as it was left: covered by the light
    const onShow = (event) => { if (event.persisted && d.mode === 'going') comeOut(); };
    window.addEventListener('pageshow', onShow);

    const url = new URL(window.location.href);
    if (url.searchParams.get('from') === 'game') {
      url.searchParams.delete('from'); // reloading the page later should not replay it
      const path = url.pathname + url.search;
      window.history.replaceState({ ...window.history.state, as: path, url: path }, '', path);
      ScrollTrigger.refresh();
      const { top, height } = stage.current.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + top - (window.innerHeight - height) / 2, behavior: 'instant' });
      comeOut();
    }

    // a tap gives no warning, so the scene is ready before the door is reached; it rests once out of sight
    const nearby = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load();
      else if (d.mode === 'idle') rest();
    }, { rootMargin: '300px' });
    nearby.observe(stage.current);

    return () => {
      nearby.disconnect();
      window.removeEventListener('pageshow', onShow);
      cancelAnimationFrame(d.frame);
      d.scene?.dispose();
      Object.assign(d, { mode: 'still', scene: null, loading: null });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const link = { href, onClick: enter, onPointerEnter: wake, onTouchStart: wake };
  return (
    <section className="container section">
      <div ref={ink} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[104] bg-ink opacity-0 transition-opacity duration-300" />
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[105] h-full w-full opacity-0" />
      <div ref={light} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[106] bg-[#efe3d2] opacity-0" />

      <div className="grid items-end gap-10 laptop:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] laptop:gap-16">
        <div className="laptop:pb-16">
          <h2 className="font-display text-3xl tablet:text-4xl laptop:text-5xl font-semibold text-bone tracking-display leading-[1.05] text-balance">
            {withAccent(t('door.title', language))}
          </h2>
          <p className="mt-5 max-w-lg text-base tablet:text-lg text-bone/55 leading-relaxed text-pretty">{t('door.text', language)}</p>
          <a {...link} onFocus={wake} className="cta-hand group mt-9">
            {t('door.button', language)}
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </a>
        </div>
        <a
          ref={stage}
          {...link}
          tabIndex={-1}
          aria-hidden="true"
          className="relative mx-auto block aspect-[5/6] w-full max-w-[25rem] laptop:max-w-none border-b border-bone/10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the 3D scene lines up with this exact box */}
          <img ref={still} src="/door/still.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full" />
          <HandNote arrow="down" rotate={-4} delay={0.6} className="absolute left-[2%] -top-10 tablet:-top-6">
            {t('door.note', language)}
          </HandNote>
        </a>
      </div>
    </section>
  );
}
