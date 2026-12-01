import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

import { useLanguage } from '../../hooks/useLanguage';
import { t } from '../../locales/translations';
import { gsap, useGSAP } from '../../lib/gsap';
import * as M from '../../lib/motion';
import { HandNote } from '../ui/HandNote';
import {
  FIXER_BREAK_EVENT,
  FIXER_FIX_EVENT,
  FIXER_LEVELS,
  FIXER_STORAGE_KEY,
  FIXER_XP_STEPS,
  levelForXp,
} from '../../lib/fixer';

// What he says to someone who keeps poking him at max level, in order. The one that asks for a high five waits for the next touch.
const POKE_KEYS = ['fixer.max1', 'fixer.max2', 'fixer.max3', 'fixer.max4', 'fixer.max5'];
const HIGH_FIVE_ASK_INDEX = POKE_KEYS.length - 1;
const POKE_RESET_MS = 12000;
const HIGH_FIVE_WINDOW_MS = 5000;
const LINE_KEYS = ['fixer.line1', 'fixer.line2', 'fixer.line3', 'fixer.line4', 'fixer.line5'];
const MAX_LEVEL = FIXER_LEVELS.length;
const WAKE_AFTER_MS = 2600;
const HINT_DELAY_MS = 7000;
const LINE_VISIBLE_MS = 3800;
const BANNER_VISIBLE_MS = 3200;
const ACTION_HOLD_S = 0.8;
// What each form does while nobody touches him, and how often. They do not share a rhythm: the apprentice
// fidgets, the master waits for his applause, the electrician never sits still, the architect barely moves.
const GESTURES = {
  1: ['yawn', 'tape', 'thumbs', 'trip'],
  2: ['bow', 'shrug', 'juggle', 'point'],
  3: ['shock', 'plug', 'review', 'merge'],
  4: [],
};
const GESTURE_EVERY_S = { 1: [6, 10], 2: [9, 14], 3: [5, 8], 4: [14, 22] };
const FIRST_GESTURE_AFTER_S = 5;
// Where the neck is in the artwork: the head turns around this point.
const NECK_ORIGIN = '50% 39%';

// He wakes once per page load, not on every client-side navigation back home.
let hasWoken = false;

const asset = (level, name) => `/fixer/l${level}-${name}.webp`;
const sceneAsset = (level) => `/fixer/scene${level}.webp`;

// Fixed positions, so the server and the browser draw the same markup.
const AMBIENT = {
  1: Array.from({ length: 9 }, (_, i) => ({ left: 8 + ((i * 37) % 84), delay: (i * 0.7) % 5, size: 3 + (i % 3), color: '#ffb347' })),
  2: Array.from({ length: 6 }, (_, i) => ({ left: 10 + ((i * 29) % 80), delay: (i * 1.1) % 6, size: 26 + (i % 3) * 8, color: 'rgba(255,255,255,0.35)', steam: true })),
  3: Array.from({ length: 8 }, (_, i) => ({ left: 12 + ((i * 41) % 76), top: 8 + ((i * 17) % 30), delay: (i * 0.45) % 3, size: 5, color: i % 3 === 0 ? '#ff5a5a' : '#5dff8a', blink: true })),
  4: Array.from({ length: 10 }, (_, i) => ({ left: 6 + ((i * 31) % 88), delay: (i * 0.9) % 7, size: 3 + (i % 2), color: '#ffd76a' })),
};

function readXp() {
  try {
    const value = parseInt(window.localStorage.getItem(FIXER_STORAGE_KEY), 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveXp(xp) {
  try {
    window.localStorage.setItem(FIXER_STORAGE_KEY, String(xp));
  } catch {
    // Storage can be blocked; the progress then lasts until the page closes.
  }
}

function preloadLevel(level) {
  ['base', 'head', 'action', 'sit', 'rise', 'iris-l', 'iris-r', ...GESTURES[level]].forEach((name) => {
    const image = new window.Image();
    image.src = asset(level, name);
  });
  const scene = new window.Image();
  scene.src = sceneAsset(level);
}

function burst(stage, x, y, color, count, reach) {
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('span');
    const size = 4 + Math.random() * 6;
    spark.className = 'pointer-events-none absolute rounded-full';
    spark.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color};box-shadow:0 0 8px ${color}`;
    stage.appendChild(spark);

    const angle = Math.random() * Math.PI * 2;
    const distance = reach * (0.5 + Math.random() * 0.5);
    gsap.to(spark, {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance - 10,
      opacity: 0,
      scale: 0.2,
      duration: 0.6 + Math.random() * 0.5,
      ease: M.EASE.out,
      onComplete: () => spark.remove(),
    });
  }
}

/**
 * Kludge (Gambiarra in pt-BR), the hero mascot: a dwarf who fixes what breaks, and who grows with
 * every fix the visitor asks of him. Four forms, from the Kludge Apprentice
 * to Atlas Sudo, the architect.
 *
 * He is a stack of cut-out layers over a scene, not a video: the head turns
 * toward the pointer, the irises follow it, the eyelids blink, the body
 * breathes, and a touch swaps in his action pose while the page background
 * glitches and then resolves. He starts the visit meditating and wakes up on
 * his own, or on the first touch. Progress lives in localStorage.
 *
 * The artwork is decorative and aria-hidden; the button carries the label and
 * the bubble is a live region.
 */
export default function Fixer() {
  const { language } = useLanguage();
  const [xp, setXp] = useState(0);
  const [line, setLine] = useState(null);
  const [banner, setBanner] = useState(null);
  const [loadedLevel, setLoadedLevel] = useState(0);
  // Fixed at the first render: later renders must not undo what the animation did to these layers.
  const [startsSeated] = useState(() => !hasWoken);

  const stageRef = useRef(null);
  const reactRef = useRef(null);
  const figureRef = useRef(null);
  const idleRef = useRef(null);
  const baseRef = useRef(null);
  const headRef = useRef(null);
  const actionRef = useRef(null);
  const sitRef = useRef(null);
  const riseRef = useRef(null);
  const fiveRef = useRef(null);
  const poseRefs = useRef({});
  const gestureRef = useRef(null);
  const languageRef = useRef(language);
  languageRef.current = language;
  const sceneRef = useRef(null);
  const flashRef = useRef(null);

  const busyRef = useRef(false);
  const meditatingRef = useRef(!hasWoken);
  const xpRef = useRef(0);
  const lastLineRef = useRef(null);
  const touchedRef = useRef(false);
  const pokesRef = useRef({ count: 0, at: 0 });
  const highFiveRef = useRef(0);
  const lineTimerRef = useRef(null);
  const bannerTimerRef = useRef(null);

  const level = levelForXp(xp);
  const spec = FIXER_LEVELS[level - 1];
  const nextStep = FIXER_XP_STEPS[level] ?? null;
  const progress = nextStep === null ? 1 : (xp - FIXER_XP_STEPS[level - 1]) / (nextStep - FIXER_XP_STEPS[level - 1]);

  const wakeKey = () => {
    const form = levelForXp(xpRef.current);
    return form <= 2 ? `fixer.wake${form}` : 'fixer.wake';
  };

  const say = (text) => {
    setLine(text);
    clearTimeout(lineTimerRef.current);
    if (text) lineTimerRef.current = setTimeout(() => setLine(null), LINE_VISIBLE_MS);
  };

  // Progress from earlier visits.
  useEffect(() => {
    const saved = readXp();
    xpRef.current = saved;
    setXp(saved);
  }, []);

  // A cached image can finish loading before React attaches onLoad.
  useEffect(() => {
    const image = baseRef.current;
    if (image && image.complete && image.naturalWidth) setLoadedLevel(level);
  }, [level]);

  // The gestures of this form load once the intro is over, so they never compete with it.
  useEffect(() => {
    const timer = setTimeout(() => {
      GESTURES[level].forEach((name) => {
        const image = new window.Image();
        image.src = asset(level, name);
      });
    }, 3000);
    return () => clearTimeout(timer);
  }, [level]);

  // The next form's artwork loads while he is still in this one.
  useEffect(() => {
    if (level >= MAX_LEVEL) return undefined;
    const timer = setTimeout(() => preloadLevel(level + 1), 2000);
    return () => clearTimeout(timer);
  }, [level]);

  // He is sitting on the floor until woken, then gets up in one motion: crouch, push up, stretch, settle.
  const wake = (instant) => {
    if (!meditatingRef.current) return;
    meditatingRef.current = false;
    hasWoken = true;
    const stage = stageRef.current;
    if (!stage) return;
    const sit = sitRef.current;
    const idle = idleRef.current;
    gsap.killTweensOf([sit, idle, riseRef.current]);

    if (instant || M.prefersReducedMotion()) {
      gsap.set(sit, { opacity: 0 });
      gsap.set(idle, { opacity: 1 });
      gsap.set(stage.querySelectorAll('[data-lid]'), { scaleY: 0 });
      gsap.set(headRef.current, { rotation: 0 });
      gsap.set(reactRef.current, { scaleY: 1 });
      if (!instant) say(t(wakeKey(), language));
      return;
    }

    const form = levelForXp(xpRef.current);
    say(t(wakeKey(), language));
    gsap.set(stage.querySelectorAll('[data-lid]'), { scaleY: 0 });
    gsap.set(headRef.current, { rotation: 0 });
    gsap.set(reactRef.current, { scaleY: 1 });
    const rise = riseRef.current;
    gsap.set([idle, rise], { opacity: 0, transformOrigin: '50% 100%' });
    gsap.set(sit, { transformOrigin: '50% 100%' });
    const dust = () => burst(stage, stage.offsetWidth / 2, stage.offsetHeight * 0.93, FIXER_LEVELS[form - 1].spark, 8, stage.offsetWidth * 0.3);

    // Every form gets up in his own way: the apprentice scrambles, the master swaggers,
    // the electrician is pushed up by his arms, the architect simply rises.
    const tl = gsap.timeline();
    if (form === 1) {
      tl.to(sit, { yPercent: -9, scaleY: 1.07, scaleX: 0.96, rotation: 0, duration: 0.16, ease: 'power3.out' })
        .to(sit, { yPercent: 0, scaleY: 1, scaleX: 1, duration: 0.22, ease: 'power2.in' })
        .to({}, { duration: 0.3 })
        .to(sit, { opacity: 0, duration: 0.12, ease: 'none' })
        .to(rise, { opacity: 1, rotation: -5, duration: 0.12, ease: 'none' }, '<')
        .to(rise, { rotation: 5, duration: 0.16, ease: 'sine.inOut' })
        .to(rise, { rotation: -3, duration: 0.16, ease: 'sine.inOut' })
        .to(rise, { rotation: 0, duration: 0.14, ease: 'sine.out' })
        .to(idle, { opacity: 1, duration: 0.14, ease: 'none' }, '<')
        .to(rise, { opacity: 0, duration: 0.14, ease: 'none' }, '<')
        .add(dust, '<')
        .fromTo(idle, { scaleY: 0.92, scaleX: 1.04 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' }, '<');
    } else if (form === 2) {
      tl.to(sit, { scaleY: 0.97, duration: 0.3, ease: 'power2.inOut' })
        .to(sit, { yPercent: -4, scaleY: 1.05, duration: 0.3, ease: 'power2.out' })
        .to(sit, { opacity: 0, duration: 0.25, ease: 'none' }, '<0.1')
        .to(rise, { opacity: 1, duration: 0.25, ease: 'none' }, '<')
        .fromTo(rise, { yPercent: 2 }, { yPercent: 0, duration: 0.4, ease: M.PLAY.pop }, '<')
        .to({}, { duration: 0.55 })
        .to(idle, { opacity: 1, duration: 0.3, ease: 'none' })
        .to(rise, { opacity: 0, duration: 0.3, ease: 'none' }, '<')
        .add(dust, '<')
        .fromTo(idle, { scaleY: 1.03, scaleX: 0.98 }, { scaleY: 1, scaleX: 1, duration: 0.6, ease: 'power3.out' }, '<');
    } else if (form === 3) {
      tl.to(sit, { yPercent: -2, duration: 0.14, ease: 'steps(2)' })
        .to(sit, { opacity: 0, duration: 0.1, ease: 'none' })
        .to(rise, { opacity: 1, duration: 0.1, ease: 'none' }, '<')
        .add(dust, '<')
        .fromTo(rise, { yPercent: 3 }, { yPercent: 0, duration: 0.5, ease: 'steps(5)' })
        .add(dust)
        .to(idle, { opacity: 1, duration: 0.12, ease: 'none' })
        .to(rise, { opacity: 0, duration: 0.12, ease: 'none' }, '<')
        .fromTo(idle, { yPercent: -2 }, { yPercent: 0, duration: 0.3, ease: 'bounce.out' }, '<');
    } else {
      tl.to(sit, { yPercent: -7, duration: 0.7, ease: 'sine.inOut' })
        .to(sit, { opacity: 0, duration: 0.45, ease: 'none' }, '<0.2')
        .to(rise, { opacity: 1, yPercent: 0, duration: 0.45, ease: 'none' }, '<')
        .add(dust, '<0.2')
        .to({}, { duration: 0.35 })
        .to(idle, { opacity: 1, duration: 0.5, ease: 'none' })
        .to(rise, { opacity: 0, duration: 0.5, ease: 'none' }, '<')
        .fromTo(idle, { yPercent: -3 }, { yPercent: 0, duration: 0.9, ease: 'sine.out' }, '<');
    }
  };

  // A touch interrupts a gesture: he drops the pose and is standing again before the reaction starts.
  const abortGesture = () => {
    const running = gestureRef.current;
    if (!running) return;
    gestureRef.current = null;
    running.kill();
    gsap.set(Object.values(poseRefs.current).filter(Boolean), { opacity: 0, clearProps: 'transform' });
    gsap.set(idleRef.current, { opacity: 1 });
  };

  // Meditating on arrival, awake a moment later.
  useEffect(() => {
    if (hasWoken || M.prefersReducedMotion()) {
      wake(true);
      return undefined;
    }
    say(t(`fixer.meditate${levelForXp(xpRef.current)}`, language));
    const timer = setTimeout(() => wake(false), WAKE_AFTER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The hint waits for the intro to finish, and goes away for good once he has been touched.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!busyRef.current && !touchedRef.current && !meditatingRef.current) say(t('fixer.hint', language));
    }, HINT_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(
    () => () => {
      clearTimeout(lineTimerRef.current);
      clearTimeout(bannerTimerRef.current);
    },
    []
  );

  // Idle life: breathing, blinking, and looking where the pointer is. Rebuilt for each form.
  useGSAP(
    () => {
      const stage = stageRef.current;
      const lids = gsap.utils.toArray('[data-lid]', stage);
      const irises = gsap.utils.toArray('[data-iris]', stage);

      gsap.set(lids, { scaleY: meditatingRef.current ? 1 : 0, transformOrigin: '50% 0%' });
      gsap.set(headRef.current, { rotation: meditatingRef.current ? 3 : 0, transformOrigin: NECK_ORIGIN });
      gsap.set(reactRef.current, { scaleY: meditatingRef.current ? 0.985 : 1, transformOrigin: '50% 100%' });

      if (M.prefersReducedMotion()) return undefined;

      if (meditatingRef.current && level === 1) {
        // He is asleep, not meditating: the head slowly sinks and jerks back up.
        gsap.set(sitRef.current, { transformOrigin: '50% 100%' });
        gsap.to(sitRef.current, { rotation: 2.2, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }

      gsap.to(figureRef.current, {
        scaleY: 1.012,
        scaleX: 0.997,
        transformOrigin: '50% 100%',
        duration: 2.1,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
      gsap.to(headRef.current, { yPercent: -0.25, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.15 });

      let blinkCall;
      const blink = () => {
        if (!meditatingRef.current) {
          gsap.to(lids, { scaleY: 1, duration: 0.07, yoyo: true, repeat: 1, ease: 'none' });
        }
        blinkCall = gsap.delayedCall(2.2 + Math.random() * 3.2, blink);
      };
      blinkCall = gsap.delayedCall(1.6, blink);

      // Head, irises and the scene behind him all lean toward the pointer, each by a different amount.
      const lookHead = gsap.quickTo(headRef.current, 'rotation', { duration: 0.5, ease: M.EASE.follow });
      const lookHeadX = gsap.quickTo(headRef.current, 'xPercent', { duration: 0.5, ease: M.EASE.follow });
      const lookIrisX = irises.map((el) => gsap.quickTo(el, 'x', { duration: 0.3, ease: M.EASE.follow }));
      const lookIrisY = irises.map((el) => gsap.quickTo(el, 'y', { duration: 0.3, ease: M.EASE.follow }));
      const lookScene = gsap.quickTo(sceneRef.current, 'x', { duration: 0.8, ease: M.EASE.follow });

      let lastPointerAt = 0;
      const look = (nx, ny) => {
        const width = stage.offsetWidth;
        lookHead(nx * 2.6);
        lookHeadX(nx * 0.8);
        lookIrisX.forEach((to) => to(nx * width * 0.0075));
        lookIrisY.forEach((to) => to(ny * width * 0.005));
        lookScene(-nx * width * 0.014);
      };

      const onMove = (event) => {
        if (meditatingRef.current) return;
        lastPointerAt = performance.now();
        const box = stage.getBoundingClientRect();
        const nx = gsap.utils.clamp(-1, 1, (event.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2));
        const ny = gsap.utils.clamp(-1, 1, (event.clientY - (box.top + box.height * 0.33)) / (window.innerHeight / 2));
        look(nx, ny);
      };
      window.addEventListener('pointermove', onMove, { passive: true });

      // With nothing to follow, he glances around now and then.
      let glanceCall;
      const glance = () => {
        if (!meditatingRef.current && performance.now() - lastPointerAt > 3000) {
          look((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 0.8);
        }
        glanceCall = gsap.delayedCall(2.4 + Math.random() * 3, glance);
      };
      glanceCall = gsap.delayedCall(3, glance);

      // Now and then he does something on his own, in his own way.
      const bag = [];
      const nextGesture = () => {
        if (!bag.length) bag.push(...[...GESTURES[level]].sort(() => Math.random() - 0.5));
        return bag.pop();
      };

      const playGesture = (name) => {
        const pose = poseRefs.current[name];
        const idle = idleRef.current;
        if (!pose) return;
        const spark = () => burst(stage, stage.offsetWidth * 0.5, stage.offsetHeight * 0.4, spec.spark, 8, stage.offsetWidth * 0.4);
        gsap.set(pose, { transformOrigin: '50% 100%' });
        const tl = gsap.timeline({ onComplete: () => { gestureRef.current = null; } });
        gestureRef.current = tl;
        setLine(t(`fixer.pose.${level}.${name}`, languageRef.current));
        clearTimeout(lineTimerRef.current);
        lineTimerRef.current = setTimeout(() => setLine(null), LINE_VISIBLE_MS);

        if (level === 1) {
          // Pops in squashed, wobbles back out.
          tl.to(pose, { opacity: 1, duration: 0.08, ease: 'none' })
            .to(idle, { opacity: 0, duration: 0.08, ease: 'none' }, '<')
            .fromTo(pose, { scaleY: 0.93, scaleX: 1.05 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: M.PLAY.settle }, '<')
            .to({}, { duration: 1.5 })
            .to(pose, { rotation: -2, duration: 0.1, ease: 'sine.inOut' })
            .to(pose, { rotation: 2, duration: 0.12, ease: 'sine.inOut' })
            .to(pose, { rotation: 0, duration: 0.1, ease: 'sine.out' })
            .to(idle, { opacity: 1, duration: 0.16, ease: 'none' })
            .to(pose, { opacity: 0, duration: 0.16, ease: 'none' }, '<');
        } else if (level === 2) {
          // Takes the stage slowly, holds it for the applause.
          tl.to(pose, { opacity: 1, duration: 0.3, ease: 'none' })
            .to(idle, { opacity: 0, duration: 0.3, ease: 'none' }, '<')
            .fromTo(pose, { yPercent: 1.5 }, { yPercent: 0, duration: 0.5, ease: M.PLAY.pop }, '<')
            .to({}, { duration: 2.2 })
            .to(idle, { opacity: 1, duration: 0.4, ease: 'none' })
            .to(pose, { opacity: 0, duration: 0.4, ease: 'none' }, '<');
        } else {
          // Frame by frame, jittering, with sparks.
          tl.to(pose, { opacity: 1, duration: 0.06, ease: 'none' })
            .to(idle, { opacity: 0, duration: 0.06, ease: 'none' }, '<')
            .add(spark, '<')
            .fromTo(pose, { xPercent: -0.8 }, { xPercent: 0.8, duration: 0.15, ease: 'steps(2)', repeat: 7, yoyo: true })
            .set(pose, { xPercent: 0 })
            .to(idle, { opacity: 1, duration: 0.06, ease: 'none' })
            .to(pose, { opacity: 0, duration: 0.06, ease: 'none' }, '<');
        }
      };

      let gestureCall;
      const scheduleGesture = (first) => {
        const [low, high] = GESTURE_EVERY_S[level];
        const wait = first ? FIRST_GESTURE_AFTER_S + Math.random() * 3 : low + Math.random() * (high - low);
        gestureCall = gsap.delayedCall(wait, () => {
          const ready = !busyRef.current && !meditatingRef.current && !gestureRef.current && !document.hidden;
          if (ready && GESTURES[level].length) playGesture(nextGesture());
          scheduleGesture(false);
        });
      };
      if (GESTURES[level].length) scheduleGesture(true);

      return () => {
        blinkCall?.kill();
        glanceCall?.kill();
        gestureCall?.kill();
        abortGesture();
        window.removeEventListener('pointermove', onMove);
      };
    },
    { scope: stageRef, dependencies: [level], revertOnUpdate: true }
  );

  const evolve = (nextLevel, nextXp) => {
    const stage = stageRef.current;
    const reduced = M.prefersReducedMotion();
    const showForm = () => {
      gsap.set(idleRef.current, { opacity: 1 });
      gsap.set(actionRef.current, { opacity: 0 });
      xpRef.current = nextXp;
      setXp(nextXp);
    };

    const announce = () => {
      setBanner(nextLevel);
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setBanner(null), BANNER_VISIBLE_MS);
    };

    if (reduced) {
      showForm();
      announce();
      return;
    }

    gsap
      .timeline()
      .to(reactRef.current, { scale: 1.1, duration: 0.18, ease: 'power2.out', transformOrigin: '50% 100%' })
      .to(flashRef.current, { opacity: 0.95, duration: 0.18, ease: 'power2.in' }, '<')
      .add(() => {
        showForm();
        burst(stage, stage.offsetWidth / 2, stage.offsetHeight * 0.45, FIXER_LEVELS[nextLevel - 1].spark, 22, stage.offsetWidth * 0.55);
      })
      .fromTo(reactRef.current, { scale: 0.9 }, { scale: 1, duration: 0.8, ease: M.PLAY.settle })
      .to(flashRef.current, { opacity: 0, duration: 0.7, ease: M.EASE.out }, '<')
      .add(announce, '-=0.5');
  };

  const randomLine = () => {
    const options = LINE_KEYS.filter((key) => key !== lastLineRef.current);
    const key = options[Math.floor(Math.random() * options.length)];
    lastLineRef.current = key;
    return key;
  };

  // His raised hand swaps in over the standing pose, then he settles back.
  const showFivePose = () => {
    const five = fiveRef.current;
    if (!five || M.prefersReducedMotion()) return;
    gsap
      .timeline()
      .to(five, { opacity: 1, duration: 0.14 })
      .to(idleRef.current, { opacity: 0, duration: 0.14 }, '<')
      .fromTo(reactRef.current, { yPercent: 0 }, { yPercent: -3, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 }, '<')
      .to({}, { duration: 1.1 })
      .to(five, { opacity: 0, duration: 0.25 })
      .to(idleRef.current, { opacity: 1, duration: 0.25 }, '<');
  };

  // At max level he reacts to being poked: a greeting, annoyance, then a high five, and after that his usual lines.
  const maxLevelLine = () => {
    const now = performance.now();
    if (now < highFiveRef.current) {
      highFiveRef.current = 0;
      pokesRef.current = { count: 0, at: now };
      const stage = stageRef.current;
      burst(stage, stage.offsetWidth * 0.8, stage.offsetHeight * 0.42, '#ffd76a', 18, stage.offsetWidth * 0.5);
      showFivePose();
      return 'fixer.five';
    }
    if (highFiveRef.current) {
      highFiveRef.current = 0;
      pokesRef.current = { count: 0, at: now };
      return 'fixer.fiveMiss';
    }
    const poke = pokesRef.current;
    poke.count = now - poke.at > POKE_RESET_MS ? 0 : poke.count;
    poke.at = now;
    const index = poke.count;
    poke.count += 1;
    if (index < POKE_KEYS.length) {
      if (index === HIGH_FIVE_ASK_INDEX) highFiveRef.current = now + HIGH_FIVE_WINDOW_MS;
      return POKE_KEYS[index];
    }
    return Math.random() < 0.5 ? 'fixer.maxline' : randomLine();
  };

  const repair = (event) => {
    if (meditatingRef.current) {
      wake(false);
      return;
    }
    abortGesture();
    if (busyRef.current) return;
    busyRef.current = true;
    touchedRef.current = true;

    const stage = stageRef.current;
    const nextXp = xpRef.current + 1;
    const nextLevel = levelForXp(nextXp);
    const leveledUp = nextLevel > levelForXp(xpRef.current);

    window.dispatchEvent(new CustomEvent(FIXER_BREAK_EVENT));
    saveXp(nextXp);

    const finish = () => {
      window.dispatchEvent(new CustomEvent(FIXER_FIX_EVENT));
      if (leveledUp) {
        say(null);
        evolve(nextLevel, nextXp);
      } else {
        xpRef.current = nextXp;
        setXp(nextXp);
        say(t(nextLevel === MAX_LEVEL ? maxLevelLine() : randomLine(), language));
      }
      busyRef.current = false;
    };

    if (M.prefersReducedMotion()) {
      finish();
      return;
    }

    // Keyboard activation has no pointer position, so the sparks come from his hands' height in the middle.
    const box = stage.getBoundingClientRect();
    const fromPointer = event && event.detail > 0;
    const x = fromPointer ? event.clientX - box.left : box.width / 2;
    const y = fromPointer ? event.clientY - box.top : box.height * 0.5;
    burst(stage, x, y, spec.spark, 10, box.width * 0.3);

    gsap
      .timeline({ onComplete: finish })
      // A squash on contact, then he swaps to the action pose and holds it while the background glitches.
      .to(reactRef.current, { scaleY: 0.95, scaleX: 1.03, duration: 0.09, transformOrigin: '50% 100%', ease: 'power2.in' })
      .to(reactRef.current, { scaleY: 1.025, scaleX: 0.99, duration: 0.14, ease: 'power2.out' })
      .to(actionRef.current, { opacity: 1, duration: 0.08 }, '>')
      .to(idleRef.current, { opacity: 0, duration: 0.08 }, '<')
      .to(reactRef.current, { scaleY: 1, scaleX: 1, duration: 0.25, ease: M.EASE.out })
      .to({}, { duration: ACTION_HOLD_S })
      .to(idleRef.current, { opacity: 1, duration: 0.15 })
      .to(actionRef.current, { opacity: 0, duration: 0.15 }, '<');
  };

  const stageName = t(`fixer.stage${level}`, language);
  const label = `${t('fixer.aria', language)}. ${t('fixer.level', language)} ${level}: ${stageName}`;

  return (
    <div className="absolute z-20 top-[calc(100svh-16.25rem)] [@media(max-height:700px)]:top-[calc(100svh-14.75rem)] right-3 flex flex-col items-end gap-3 tablet:top-auto tablet:bottom-[6%] tablet:right-[6%]">
      <p
        aria-live="polite"
        className={`surface surface-bubble tablet:max-w-[15rem] px-3.5 py-2 font-mono text-xs leading-snug text-bone backdrop-blur-sm transition-opacity duration-300 absolute right-[calc(100%+0.5rem)] top-[22%] w-max max-w-[11.5rem] tablet:right-[calc(100%+0.75rem)] tablet:top-[30%] ${
          line ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {line}
      </p>

      <div
        ref={stageRef}
        className="relative aspect-[3/4] w-28 [@media(max-height:700px)]:w-24 tablet:[@media(max-height:700px)]:w-44 tablet:w-44 laptop:w-60 desktop:w-64"
      >
        <div ref={sceneRef} aria-hidden="true" className="absolute -inset-[3%] opacity-60" style={SCENE_FADE}>
          <Image
            src={sceneAsset(level)}
            alt=""
            width={720}
            height={960}
            unoptimized
            priority
            draggable={false}
            className="h-full w-full select-none object-cover"
          />
        </div>

        <Ambient level={level} />

        {xp === 0 ? (
          <HandNote arrow="down-right" rotate={-6} delay={2.4} className="absolute -left-24 top-[64%] hidden tablet:block laptop:-left-28">
            {t('craft.poke', language)}
          </HandNote>
        ) : null}

        <button
          type="button"
          onClick={repair}
          aria-label={label}
          className="absolute inset-0 touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-bone"
        >
          <div ref={reactRef} aria-hidden="true" className="absolute inset-0">
            <div ref={figureRef} className="absolute inset-0 transition-opacity duration-200" style={{ opacity: loadedLevel === level ? 1 : 0 }}>
              <div ref={idleRef} className="absolute inset-0" style={{ opacity: startsSeated ? 0 : 1 }}>
                <Image ref={baseRef} onLoad={() => setLoadedLevel(level)} onError={() => setLoadedLevel(level)} src={asset(level, 'base')} alt="" width={896} height={1200} unoptimized priority draggable={false} className="absolute inset-0 h-full w-full select-none" />
                <div ref={headRef} className="absolute inset-0">
                  <Image src={asset(level, 'head')} alt="" width={896} height={1200} unoptimized priority draggable={false} className="absolute inset-0 h-full w-full select-none" />
                  {spec.eyes.map((eye, index) => (
                    <Image
                      key={`iris-${level}-${index}`}
                      data-iris=""
                      src={asset(level, index === 0 ? 'iris-l' : 'iris-r')}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized
                      draggable={false}
                      className="absolute select-none"
                      style={{ left: `${eye.x}%`, top: `${eye.y}%`, width: `${eye.w}%`, height: `${eye.h}%` }}
                    />
                  ))}
                  {spec.eyes.map((eye, index) => (
                    <span
                      key={`lid-${level}-${index}`}
                      data-lid=""
                      className="absolute block rounded-[50%]"
                      style={{
                        left: `${eye.cx - eye.lidW / 2}%`,
                        top: `${eye.cy - eye.lidH / 2}%`,
                        width: `${eye.lidW}%`,
                        height: `${eye.lidH}%`,
                        background: eye.skin,
                        boxShadow: `0 0 5px 2px ${eye.skin}`,
                        transform: 'scaleY(0)',
                      }}
                    />
                  ))}
                </div>
              </div>
              <Image ref={sitRef} src={asset(level, 'sit')} alt="" width={896} height={1200} unoptimized priority draggable={false} className="absolute inset-0 h-full w-full select-none" style={{ opacity: startsSeated ? 1 : 0 }} />
              <Image ref={riseRef} src={asset(level, 'rise')} alt="" width={896} height={1200} unoptimized draggable={false} className="absolute inset-0 h-full w-full select-none opacity-0" />
              {GESTURES[level].map((name) => (
                <Image
                  key={`${level}-${name}`}
                  ref={(node) => {
                    poseRefs.current[name] = node;
                  }}
                  src={asset(level, name)}
                  alt=""
                  width={896}
                  height={1200}
                  unoptimized
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none opacity-0"
                />
              ))}
              {level === MAX_LEVEL ? (
                <Image ref={fiveRef} src={asset(level, 'five')} alt="" width={896} height={1200} unoptimized draggable={false} className="absolute inset-0 h-full w-full select-none opacity-0" />
              ) : null}
              <Image
                ref={actionRef}
                src={asset(level, 'action')}
                alt=""
                width={896}
                height={1200}
                unoptimized
                draggable={false}
                className="absolute inset-0 h-full w-full select-none opacity-0"
              />
            </div>
          </div>
        </button>

        <span ref={flashRef} aria-hidden="true" className="pointer-events-none absolute -inset-[10%] bg-[radial-gradient(closest-side,rgba(255,255,255,0.95),transparent)] opacity-0" />

        <span aria-hidden="true" className="pointer-events-none absolute inset-x-[18%] bottom-[1.5%] h-[4%] rounded-[50%] bg-ember/30 blur-md" />

        {banner ? (
          <div className="pointer-events-none absolute inset-x-2 bottom-6 surface surface-bubble px-3 py-2 text-center backdrop-blur-sm tablet:bottom-8">
            <p className="font-mono text-xs uppercase tracking-meta text-ember">{t('fixer.evolved', language)}</p>
            <p className="mt-1 text-sm font-medium leading-tight text-bone tablet:text-base">{t(`fixer.stage${banner}`, language)}</p>
            {banner === MAX_LEVEL ? (
              <p className="mt-1 font-mono text-xs leading-snug text-ash">{t('fixer.stage4.title', language)}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div aria-hidden="true" className="flex w-28 [@media(max-height:700px)]:w-24 flex-col gap-1.5 tablet:[@media(max-height:700px)]:w-44 tablet:w-44 laptop:w-60 desktop:w-64">
        <div className="h-px w-full overflow-hidden bg-bone/15">
          <div className="h-full origin-left bg-ember transition-transform duration-500" style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
        </div>
        <p className="font-mono text-xs uppercase tracking-meta text-ash">
          {t('fixer.level', language)} {level}
          {level === MAX_LEVEL ? ` · ${t('fixer.max', language)}` : ''}
          <span className="hidden tablet:inline"> — {stageName}</span>
        </p>
      </div>
    </div>
  );
}

// The scene is not a framed picture: it dissolves into the hero around him.
const SCENE_FADE = {
  WebkitMaskImage: 'radial-gradient(ellipse 62% 58% at 50% 52%, #000 25%, transparent 100%)',
  maskImage: 'radial-gradient(ellipse 62% 58% at 50% 52%, #000 25%, transparent 100%)',
};

function Ambient({ level }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {AMBIENT[level].map((item, index) => (
        <span
          key={`${level}-${index}`}
          className={`absolute block rounded-full ${item.blink ? 'fixer-blink' : 'fixer-rise'} ${item.steam ? 'blur-md' : ''}`}
          style={{
            left: `${item.left}%`,
            top: item.top !== undefined ? `${item.top}%` : undefined,
            bottom: item.top === undefined ? '6%' : undefined,
            width: item.size,
            height: item.size,
            background: item.color,
            boxShadow: item.steam ? undefined : `0 0 6px ${item.color}`,
            animationDelay: `${item.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
