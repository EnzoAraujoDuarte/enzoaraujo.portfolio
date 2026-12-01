import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { Marked } from 'marked';

import { highlight } from './highlight';
import { t } from '../locales/translations';

const ARTICLES_DIR = path.join(process.cwd(), 'content', 'articles');
const WORDS_READ_PER_MINUTE = 200;

const markdown = new Marked({ gfm: true });

function articlePath(slug, locale) {
  return path.join(ARTICLES_DIR, `${slug}.${locale}.md`);
}

function readArticleFile(slug, locale) {
  const file = articlePath(slug, locale);
  if (!fs.existsSync(file)) return null;

  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  const wordCount = content.trim().split(/\s+/).length;

  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? '',
    date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? ''),
    tags: data.tags ?? [],
    readingMinutes: Math.max(1, Math.round(wordCount / WORDS_READ_PER_MINUTE)),
    content,
  };
}

/** The locales an article is written in, out of the ones the site serves. */
export function getArticleLocales(slug, locales) {
  return locales.filter((locale) => fs.existsSync(articlePath(slug, locale)));
}

export function getArticleSlugs() {
  if (!fs.existsSync(ARTICLES_DIR)) return [];

  const slugs = fs
    .readdirSync(ARTICLES_DIR)
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.replace(/\.[^.]+\.md$/, ''));

  return [...new Set(slugs)];
}

/** Listing entries for a locale, newest first. Content is stripped — the list never renders it. */
export function getArticleSummaries(locale) {
  return getArticleSlugs()
    .map((slug) => readArticleFile(slug, locale))
    .filter(Boolean)
    .map(({ content, ...summary }) => summary)
    .sort((a, b) => b.date.localeCompare(a.date));
}

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * What the reader needs and markdown does not give: an id and a link on every section heading, the list of
 * those headings for a contents list, and a label and a copy button on every code block.
 */
function enhance(html, locale) {
  const headings = [];
  const used = new Set();

  const withIds = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (match, level, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);
    const base = slugify(text) || 'section';
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    if (level === '2') headings.push({ id, text });
    return `<h${level} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a></h${level}>`;
  });

  const copy = t('blog.copy', locale);
  const copied = t('blog.copied', locale);
  const withCode = withIds.replace(
    /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g,
    (match, language, code) =>
      `<div class="code-block"><div class="code-bar"><span>${language ?? 'code'}</span>` +
      `<button type="button" data-copy data-copied="${copied}">${copy}</button></div>` +
      `<pre><code${language ? ` class="language-${language}"` : ''}>${highlight(code, language)}</code></pre></div>`
  );

  return { html: withCode, headings };
}

export function getArticle(slug, locale) {
  const article = readArticleFile(slug, locale);
  if (!article) return null;

  const { content, ...meta } = article;
  const { html, headings } = enhance(markdown.parse(content), locale);
  return { ...meta, html, headings };
}
