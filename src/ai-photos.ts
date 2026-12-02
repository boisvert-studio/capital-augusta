// « (IA) » photos (Frédérique 2026-11-26, offered 11-26, built 12-02). Webflow galleries have no
// per-photo caption, so the client marks an AI-staged photo by adding « (IA) » to its alt text.
//
//   markAiPhotos()  before the fiches: finds the mark in any img alt, removes it from the alt
//                   (Google and screen readers read the plain description) and sets data-ca-ai.
//   tagAiPhotos()   after the fiches, which copy photos into tiles and galleries: puts a small
//                   « IA » tag on every shown photo carrying data-ca-ai. fiche.ts shows the full
//                   sentence under the photo in the lightbox.
//
// Typo tolerant: (IA), ( ia ), (I.A.), [IA], (AI), (IA. A missing bracket on one side is fine
// when the mark ends the alt. English photos are separate CMS items, tagged the same way.

// A bracketed mark anywhere, or a half-bracketed one at the very end.
const MARK = /\s*[([{]\s*(?:i\.?\s*a|a\.?\s*i)\.?\s*[)\]}]/gi;
const MARK_END =
  /\s*(?:[([{]\s*(?:i\.?\s*a|a\.?\s*i)\.?|\b(?:i\.?\s*a|a\.?\s*i)\.?\s*[)\]}])\s*\.?\s*$/i;

export const AI_ATTR = 'data-ca-ai';

const isFrench = () => !(document.documentElement.lang || 'fr').toLowerCase().startsWith('en');

export const aiSentence = (fr: boolean) =>
  fr ? 'Mise en scène virtuelle réalisée à l’aide de l’IA.' : 'Virtually staged with AI.';

/** Returns the alt without the mark, or null when there is no mark. */
export const stripAiMark = (alt: string): string | null => {
  const cut = alt.replace(MARK, ' ');
  const out = cut === alt ? alt.replace(MARK_END, '') : cut;
  if (out === alt) return null;
  return out
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/[\s,;:–—-]+$/, '')
    .replace(/^[\s,;:–—-]+/, '')
    .trim();
};

export const markAiPhotos = (root: ParentNode = document) => {
  root.querySelectorAll<HTMLImageElement>('img[alt]').forEach((img) => {
    const plain = stripAiMark(img.alt);
    if (plain === null) return;
    img.alt = plain;
    img.setAttribute(AI_ATTR, '');
  });
};

const AI_CSS =
  '.ca-ai-host{position:relative}' +
  '.ca-ai-tag{position:absolute;left:8px;bottom:8px;z-index:2;padding:2px 7px;border-radius:4px;background:rgba(22,28,50,.78);color:#fff;font-size:12px;font-weight:600;line-height:1.4;letter-spacing:.04em;pointer-events:none}' +
  '.fiche_lb{flex-direction:column}' +
  '.fiche_lb-ai{margin:12px 16px 0;color:rgba(255,255,255,.9);font-size:var(--text--small,14px);text-align:center}' +
  '.fiche_lb-ai[hidden]{display:none}' +
  '.fiche_lb.is-ai img{max-height:78vh}' +
  '@media (max-width:767px){.fiche_lb-ai{margin-bottom:64px}}';

let cssOn = false;
export const ensureAiCss = () => {
  if (cssOn) return;
  cssOn = true;
  document.head.append(Object.assign(document.createElement('style'), { textContent: AI_CSS }));
};

// Shown = laid out. Photos in the hidden data lists (display:none) have no boxes.
const shown = (el: Element) => el.getClientRects().length > 0;

export const tagAiPhotos = () => {
  const imgs = [...document.querySelectorAll<HTMLImageElement>(`img[${AI_ATTR}]`)].filter(
    // The hero crossfade stacks its photos in one box: a tag there would outlive its photo.
    (img) => shown(img) && !img.hasAttribute('data-ca-hero-img')
  );
  if (!imgs.length) return;
  ensureAiCss();
  const fr = isFrench();
  imgs.forEach((img) => {
    const host = img.parentElement;
    if (!host || host.querySelector(':scope > .ca-ai-tag')) return;
    if (getComputedStyle(host).position === 'static') host.classList.add('ca-ai-host');
    const tag = document.createElement('span');
    tag.className = 'ca-ai-tag';
    tag.textContent = fr ? 'IA' : 'AI';
    tag.title = aiSentence(fr);
    tag.setAttribute('aria-hidden', 'true');
    host.appendChild(tag);
  });
};
