/**
 * Draws the 1200x630 picture that shows when a page or an article is shared: the title in the site's own
 * typefaces, the accent word in italic serif, and the mascot. Writes public/share/<page>.<locale>.png.
 *
 *   npm run share-images
 *
 * Run it again after changing a title or adding an article. The pictures are committed, so a deploy does not
 * need to draw anything.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import matter from 'gray-matter';
import { ImageResponse } from 'next/dist/compiled/@vercel/og/index.node.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public', 'share');
const LOCALES = ['pt-BR', 'en-US'];

// translations.js is an ES module in a CommonJS package, so it is loaded from a copy with the right extension.
const copy = path.join(os.tmpdir(), `translations-${process.pid}.mjs`);
fs.copyFileSync(path.join(ROOT, 'locales', 'translations.js'), copy);
const { t } = await import(pathToFileURL(copy).href);
fs.unlinkSync(copy);

const font = (file) => fs.readFileSync(path.join(ROOT, 'assets', 'share-fonts', file));
const fonts = [
  { name: 'Clash', data: font('ClashDisplay-Semibold.woff'), weight: 600, style: 'normal' },
  { name: 'Satoshi', data: font('Satoshi-Medium.woff'), weight: 500, style: 'normal' },
  { name: 'Serif', data: font('InstrumentSerif-Italic.woff'), weight: 400, style: 'italic' },
];

const mascot = (key) =>
  `data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'assets', 'share', `${key}.png`)).toString('base64')}`;

const h = (type, style, ...children) => ({ type, props: { style, children: children.flat() } });

/** The words of a title, with the marked one (`*word*`) or else the last one in italic serif. */
function words(title) {
  const marked = title.match(/\*([^*]+)\*/);
  const plain = title.replace(/\*/g, '').split(/\s+/);
  const accent = marked ? marked[1] : plain[plain.length - 1].replace(/[.?!]+$/, '');
  return plain.map((word) => ({ word, accent: word.replace(/[.?!]+$/, '') === accent }));
}

function card({ title, sub, pose }) {
  const size = title.length > 90 ? 46 : title.length > 60 ? 58 : 84;
  const subtitle = sub.length > 120 ? `${sub.slice(0, 120).replace(/\s+\S*$/, '')}…` : sub;
  return h(
    'div',
    {
      display: 'flex',
      width: '100%',
      height: '100%',
      backgroundColor: '#0B0B0C',
      backgroundImage: 'radial-gradient(circle at 88% 85%, rgba(255,77,28,0.30), rgba(11,11,12,0) 55%)',
      position: 'relative',
      color: '#EDEAE3',
    },
    h(
      'div',
      { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px', width: '720px', height: '100%' },
      h('div', { display: 'flex', fontFamily: 'Satoshi', fontSize: 28, color: '#8B8880' }, 'enzoaraujo.site'),
      h(
        'div',
        { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', fontFamily: 'Clash', fontWeight: 600, fontSize: size, lineHeight: 1.04, letterSpacing: -2.5 },
        words(title).map(({ word, accent }) =>
          h(
            'span',
            accent
              ? { fontFamily: 'Serif', fontStyle: 'italic', fontWeight: 400, fontSize: size * 1.08, color: '#FF4D1C', marginRight: 18 }
              : { marginRight: 18 },
            word
          )
        )
      ),
      h('div', { display: 'flex', fontFamily: 'Satoshi', fontSize: 28, lineHeight: 1.35, color: 'rgba(237,234,227,0.7)', maxWidth: 600 }, subtitle)
    ),
    { type: 'img', props: { src: mascot(pose), style: { position: 'absolute', right: 56, bottom: 0, height: 520 } } }
  );
}

async function draw(name, locale, content) {
  const response = new ImageResponse(card(content), { width: 1200, height: 630, fonts });
  fs.writeFileSync(path.join(OUT, `${name}.${locale}.png`), Buffer.from(await response.arrayBuffer()));
}

fs.mkdirSync(OUT, { recursive: true });

for (const locale of LOCALES) {
  const proof = t('home.proof', locale);
  await draw('home', locale, { title: t('home.title', locale), sub: proof, pose: 'home' });
  await draw('about', locale, { title: t('about.headline', locale), sub: proof, pose: 'about' });
  await draw('blog', locale, { title: t('blog.title', locale), sub: proof, pose: 'blog' });
  await draw('contact', locale, { title: t('home.cta.title', locale), sub: t('home.cta.text', locale), pose: 'contact' });
}

// One card per article and language it exists in.
const articlesDir = path.join(ROOT, 'content', 'articles');
for (const file of fs.readdirSync(articlesDir).filter((name) => name.endsWith('.md'))) {
  const [, slug, locale] = file.match(/^(.+)\.([a-zA-Z-]+)\.md$/);
  const { data } = matter(fs.readFileSync(path.join(articlesDir, file), 'utf8'));
  await draw(`article-${slug}`, locale, { title: data.title, sub: data.description ?? '', pose: 'article' });
}

console.log(`Wrote ${fs.readdirSync(OUT).length} pictures to public/share`);
