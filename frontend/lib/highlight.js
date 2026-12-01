/**
 * Colours the code in an article. A small scanner instead of a library: the articles only show a few short
 * snippets in JS, JSX, CSS and GLSL, and a highlighter would add far more code than these snippets are worth.
 * Unknown languages come back untouched.
 */

const ESCAPES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

const KEYWORDS = {
  js: 'const let var function return if else for while do switch case break continue new class extends import export from default async await try catch throw typeof instanceof of in this null undefined true false',
  css: 'important',
  glsl: 'uniform varying attribute precision highp mediump lowp void float int bool vec2 vec3 vec4 mat3 mat4 sampler2D const in out if else for while return discard true false',
};
const ALIASES = { js: 'js', jsx: 'js', javascript: 'js', css: 'css', glsl: 'glsl' };

const COMMENTS = { js: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`, css: String.raw`\/\*[\s\S]*?\*\/`, glsl: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/` };
const STRING = String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` + '`(?:\\\\.|[^`\\\\])*`';
const NUMBER = String.raw`\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|s|ms|%)?`;

const escapeHtml = (text) => text.replace(/[&<>]/g, (char) => (char === '&' ? '&amp;' : char === '<' ? '&lt;' : '&gt;'));
const wrap = (kind, text) => `<span class="tok-${kind}">${escapeHtml(text)}</span>`;

export function highlight(escapedCode, language) {
  const kind = ALIASES[language];
  if (!kind) return escapedCode;

  const code = escapedCode.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ESCAPES[entity]);
  const words = KEYWORDS[kind].split(' ').join('|');
  const pattern = new RegExp(`(${COMMENTS[kind]})|(${STRING})|(${NUMBER})|\\b(${words})\\b`, 'g');

  let out = '';
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    out += escapeHtml(code.slice(last, match.index));
    if (match[1]) out += wrap('c', match[0]);
    else if (match[2]) out += wrap('s', match[0]);
    else if (match[3]) out += wrap('n', match[0]);
    else out += wrap('k', match[0]);
    last = match.index + match[0].length;
  }
  return out + escapeHtml(code.slice(last));
}
