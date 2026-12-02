// Detail pages ("fiches"): building, unit and commercial space. Each part keys on its page's
// main attribute and does nothing elsewhere:
//
//   [data-ca-code][data-ca-name]   building fiche (Immeubles template)
//   [data-ca-unit-page]            unit fiche (Appartements template)
//   [data-cf-main]                 commercial fiche (Immeubles commerciaux)
//
// The unit and commercial mains carry data-ca-code too, so the building key needs both.
//
// Moved from the template embeds in v0.4.7, behaviour unchanged. The CSS stays in the
// embeds: injected from here it would land after first paint and the fiches would jump.
// French and English text are both written here, so i18n.ts has nothing to translate.

import { AI_ATTR, aiSentence, ensureAiCss } from './ai-photos';

const isFrench = () => !(document.documentElement.lang || 'fr').toLowerCase().startsWith('en');

const attr = (el: Element | null | undefined, name: string) =>
  (el?.getAttribute(name) ?? '').trim();

const esc = (t: string) =>
  t.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string
  );

// -- Photo lightbox (building and commercial galleries, unit photos, types table) ----------

// `ai`: the photo carries the client's « (IA) » mark (see ai-photos.ts).
type Shot = { src: string; alt: string; ai?: boolean };

const shotOf = (img: HTMLImageElement): Shot => ({
  src: img.currentSrc || img.src,
  alt: img.alt || '',
  ai: img.hasAttribute(AI_ATTR),
});

// The unit page and the types table reuse the building gallery's lightbox; its rules live in
// the building template's embed, so the other pages get them from here (only shown on demand).
const LB_CSS =
  '.fiche_lb{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(22,28,50,.94);touch-action:pan-y}' +
  '.fiche_lb[hidden]{display:none}' +
  '.fiche_lb img{max-width:92vw;max-height:84vh;object-fit:contain;background:#fff;user-select:none;-webkit-user-drag:none}' +
  '.fiche_lb button{position:absolute;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:24px;cursor:pointer}' +
  '.fiche_lb button:hover{background:rgba(255,255,255,.24)}' +
  '.fiche_lb button[hidden]{display:none}' +
  '.fiche_lb-close{top:20px;right:20px}' +
  '.fiche_lb-prev{left:20px}' +
  '.fiche_lb-next{right:20px}' +
  '.fiche_lb-count{position:absolute;bottom:20px;left:0;right:0;color:rgba(255,255,255,.8);font-size:var(--text--small);text-align:center}' +
  '@media (max-width:767px){.fiche_lb-prev,.fiche_lb-next{bottom:16px;top:auto}}';
let lbCss = false;
const ensureLbCss = () => {
  if (lbCss) return;
  lbCss = true;
  document.head.append(Object.assign(document.createElement('style'), { textContent: LB_CSS }));
};

// One lightbox over a set of photos: arrows, arrow keys, swipe, « 3 / 10 ». Returns `open(n)`.
const pagingLightbox = (shots: Shot[], fr: boolean, label: string) => {
  const d = document;
  const lb = d.createElement('div');
  lb.className = 'fiche_lb';
  lb.hidden = true;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', label);
  lb.innerHTML =
    `<img alt=""><button type="button" class="fiche_lb-close" aria-label="${fr ? 'Fermer' : 'Close'}">×</button>` +
    `<button type="button" class="fiche_lb-prev" aria-label="${fr ? 'Photo précédente' : 'Previous photo'}">‹</button>` +
    `<button type="button" class="fiche_lb-next" aria-label="${fr ? 'Photo suivante' : 'Next photo'}">›</button>` +
    `<p class="fiche_lb-ai" hidden>${aiSentence(fr)}</p>` +
    '<div class="fiche_lb-count" aria-live="polite"></div>';
  d.body.appendChild(lb);

  const im = lb.querySelector('img') as HTMLImageElement;
  const count = lb.querySelector('.fiche_lb-count') as HTMLElement;
  const aiNote = lb.querySelector('.fiche_lb-ai') as HTMLElement;
  if (shots.some((s) => s.ai)) ensureAiCss();
  // No native image drag: it would swallow the swipe below.
  im.draggable = false;
  const btnClose = lb.querySelector('.fiche_lb-close') as HTMLButtonElement;
  const btnPrev = lb.querySelector('.fiche_lb-prev') as HTMLButtonElement;
  const btnNext = lb.querySelector('.fiche_lb-next') as HTMLButtonElement;
  let i = 0;
  let last: Element | null = null;

  const show = (n: number) => {
    i = (n + shots.length) % shots.length;
    im.src = shots[i].src;
    im.alt = shots[i].alt;
    aiNote.hidden = !shots[i].ai;
    lb.classList.toggle('is-ai', !!shots[i].ai);
    count.textContent = shots.length > 1 ? `${i + 1} / ${shots.length}` : '';
  };
  const open = (n: number) => {
    last = d.activeElement;
    show(n);
    lb.hidden = false;
    d.documentElement.style.overflow = 'hidden';
    btnClose.focus();
  };
  const close = () => {
    lb.hidden = true;
    d.documentElement.style.overflow = '';
    if (last instanceof HTMLElement) last.focus();
  };

  if (shots.length < 2) {
    btnPrev.hidden = true;
    btnNext.hidden = true;
  }
  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', () => show(i - 1));
  btnNext.addEventListener('click', () => show(i + 1));
  lb.addEventListener('click', (e) => {
    if (e.target === lb) close();
  });
  // Swipe on touch screens: a mostly horizontal drag of 40 px or more turns the page.
  let x0 = 0;
  let y0 = 0;
  lb.addEventListener('pointerdown', (e) => {
    x0 = e.clientX;
    y0 = e.clientY;
  });
  lb.addEventListener('pointerup', (e) => {
    const dx = e.clientX - x0;
    if (shots.length > 1 && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(e.clientY - y0))
      show(i + (dx < 0 ? 1 : -1));
  });
  d.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === 'ArrowRight') show(i + 1);
    else if (e.key === 'Tab') {
      const f = [...lb.querySelectorAll<HTMLButtonElement>('button:not([hidden])')];
      const k = f.indexOf(d.activeElement as HTMLButtonElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  return open;
};

// Makes a non-button element open the lightbox by click, Enter or Space.
const opener = (el: Element, label: string, open: () => void) => {
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  el.addEventListener('click', open);
  el.addEventListener('keydown', (e) => {
    const { key } = e as KeyboardEvent;
    if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      open();
    }
  });
};

const galleryLightbox = (gallery: Element, fr: boolean) => {
  const imgs = [...gallery.querySelectorAll('img')];
  if (!imgs.length) return;
  // Shots are read when the lightbox opens a photo, so the srcset choice is the loaded one.
  const shots = imgs.map(shotOf);
  const open = pagingLightbox(shots, fr, fr ? 'Photos de l’immeuble' : 'Building photos');
  imgs.forEach((img, n) => {
    opener(
      img.closest('.w-dyn-item') || img,
      `${fr ? 'Agrandir la photo ' : 'Enlarge photo '}${n + 1}`,
      () => {
        shots[n] = shotOf(img);
        open(n);
      }
    );
  });
};

// -- Types table: « Voir le plan » --------------------------------------------------------

// Each type row carries a hidden `[data-ca-tmedia]` block (Designer, 2026-11-24): the type's Plan
// as `img[data-ca-tmedia-plan]` and its Photos in a nested list `[data-ca-tmedia-photos]`. The
// row's « Plan » cell becomes a button opening them in the lightbox, so every type can be seen,
// available or not (Danny 2026-11-24; the prototype had it as plain text). A type with photos
// and no plan gets a « Photos » cell. Hidden images are `loading=lazy`, so nothing downloads
// until the lightbox shows them.
const TYPE_OPEN_CSS =
  '.fiche_t-open{padding:0;border:0;background:none;color:var(--bronze-text);font:inherit;font-size:var(--text--xsmall);text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
  '.fiche_t-open:hover{color:var(--navy)}';

const typeMedia = (fr: boolean) => {
  const d = document;
  const ok = (i: HTMLImageElement) =>
    !!i.getAttribute('src') && !i.classList.contains('w-dyn-bind-empty');
  let css = false;
  d.querySelectorAll<HTMLElement>('[data-ca-section="types"] .fiche_trow').forEach((row) => {
    const media = (row.closest('.w-dyn-item') || row).querySelector('[data-ca-tmedia]');
    if (!media) return;
    const plan = [...media.querySelectorAll<HTMLImageElement>('img[data-ca-tmedia-plan]')].find(ok);
    const photos = [
      ...media.querySelectorAll<HTMLImageElement>('[data-ca-tmedia-photos] img'),
    ].filter(ok);
    if (!plan && !photos.length) return;
    const type = row.querySelector('[data-bt="type"]')?.textContent?.trim() || '';
    const shots: Shot[] = [
      ...(plan
        ? [{ src: plan.src, alt: plan.alt || (fr ? `Plan du ${type}` : `${type} floor plan`) }]
        : []),
      ...photos.map((i) => ({ src: i.src, alt: i.alt || '' })),
    ];
    ensureLbCss();
    if (!css) {
      css = true;
      d.head.append(Object.assign(d.createElement('style'), { textContent: TYPE_OPEN_CSS }));
    }
    const open = pagingLightbox(
      shots,
      fr,
      fr ? `${type} : plan et photos` : `${type}: floor plan and photos`
    );
    let cell = row.querySelector('.fiche_t-plan');
    if (!cell) {
      cell = d.createElement('div');
      cell.className = 'fiche_t-plan';
      cell.innerHTML = '<div class="fiche_u-k"></div><div class="fiche_u-v"></div>';
      row.appendChild(cell);
    }
    const k = cell.querySelector('.fiche_u-k');
    if (k) k.textContent = plan ? (fr ? 'Plan' : 'Floor plan') : 'Photos';
    const v = cell.querySelector('.fiche_u-v');
    if (!v) return;
    const btn = d.createElement('button');
    btn.type = 'button';
    btn.className = 'fiche_t-open';
    btn.textContent = plan
      ? fr
        ? 'Voir le plan'
        : 'View plan'
      : fr
        ? 'Voir les photos'
        : 'View photos';
    const n = photos.length;
    btn.setAttribute(
      'aria-label',
      fr
        ? `${plan ? 'Voir le plan' : 'Voir les photos'} du ${type}${plan && n ? ` et ${n} photo${n > 1 ? 's' : ''}` : ''}`
        : `${plan ? 'View the floor plan' : 'View photos'} of the ${type}${plan && n ? ` and ${n} photo${n > 1 ? 's' : ''}` : ''}`
    );
    btn.addEventListener('click', () => open(0));
    v.textContent = '';
    v.appendChild(btn);
  });
};

// « Certaines exceptions peuvent s’appliquer. » under the included-services pills: heating or
// electricity isn't included in some units (Frédérique, 2026-11-12).
const servicesNote = (box: Element, fr: boolean) => {
  if (!box.children.length || box.nextElementSibling?.classList.contains('fiche_svc-note')) return;
  const p = document.createElement('p');
  p.className = 'fiche_note fiche_svc-note';
  p.style.margin = '8px 0 0';
  p.textContent = fr ? 'Certaines exceptions peuvent s’appliquer.' : 'Some exceptions may apply.';
  box.after(p);
};

// -- Building fiche -----------------------------------------------------------------------

const STM_MARK =
  '<svg class="fiche_metro-mark" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 0H20A4 4 0 0 1 24 4V20A4 4 0 0 1 20 24H4A4 4 0 0 1 0 20V4A4 4 0 0 1 4 0Z" fill="#0061A8"/><circle cx="12" cy="12" r="8.2" fill="#fff"/><path d="M10.3 6.2H13.7V11.4H15.6L12 16.6L8.4 11.4H10.3Z" fill="#0061A8"/></svg>';

// Bus lines from `data-ca-bus-lines`; the group hides when the building has none.
const buildBus = () => {
  let any = false;
  document.querySelectorAll<HTMLElement>('[data-ca-bus]').forEach((el) => {
    const lines = attr(el, 'data-ca-bus-lines')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const group = el.closest<HTMLElement>('.fiche_group');
    if (!lines.length) {
      if (group) group.hidden = true;
      return;
    }
    any = true;
    lines.forEach((n) => {
      const s = document.createElement('span');
      s.className = 'fiche_bus-line';
      s.textContent = n;
      el.appendChild(s);
    });
  });
  return any;
};

// Up to three métro stations (`data-s1..3`, minutes `data-d1..3`, metres `data-m1..3`), each a
// walking-directions link from the building's coordinates.
// « 640 m », and from 1 km « 1,4 km » (EN « 1.4 km »), as the prototype's fmtDist. Non-breaking
// spaces keep the number with its unit (« 1,9 » / « km » wrapped on tablets, 2026-10-13).
const metres = (m: number, fr: boolean) =>
  m < 1000
    ? `${m.toLocaleString(fr ? 'fr-CA' : 'en-CA')}\u00a0m`
    : `${(m / 1000).toLocaleString(fr ? 'fr-CA' : 'en-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0km`;

const buildMetro = (fr: boolean) => {
  const box = document.querySelector<HTMLElement>('[data-ca-metro]');
  if (!box) return false;
  const lat = attr(box, 'data-lat').replace(',', '.');
  const lng = attr(box, 'data-lng').replace(',', '.');
  let out = '';
  for (let k = 1; k < 4; k++) {
    const st = attr(box, `data-s${k}`);
    if (!st) continue;
    const mn = attr(box, `data-d${k}`);
    const m = attr(box, `data-m${k}`);
    const dist =
      (mn ? mn + (fr ? '\u00a0min à pied' : '\u00a0min walk') : '') +
      (mn && m ? ' · ' : '') +
      (m ? metres(Number(m), fr) : '');
    const url =
      'https://www.google.com/maps/dir/?api=1' +
      (lat && lng ? `&origin=${lat},${lng}` : '') +
      `&destination=${encodeURIComponent(`station ${st} Montréal`)}&travelmode=walking`;
    const label = (fr ? 'Itinéraire à pied vers la station ' : 'Walking directions to ') + st;
    out +=
      `<a class="fiche_metro" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}">` +
      STM_MARK +
      `<span class="fiche_metro-body"><span class="fiche_metro-name">${esc(st)}</span>` +
      `<span class="fiche_metro-dist">${esc(dist)}</span></span>` +
      '<span class="fiche_metro-ext" aria-hidden="true">↗</span></a>';
  }
  if (out) {
    box.innerHTML = `<div class="fiche_metro-grid">${out}</div>`;
    return true;
  }
  box.hidden = true;
  const note = box.previousElementSibling;
  if (note instanceof HTMLElement && note.classList.contains('fiche_note')) note.hidden = true;
  return false;
};

const startBuilding = (fr: boolean) => {
  const d = document;
  const main = d.querySelector('[data-ca-code][data-ca-name]');
  if (!main) return;
  const code = attr(main, 'data-ca-code');
  const name = attr(main, 'data-ca-name');

  if (code)
    d.querySelectorAll<HTMLAnchorElement>('a[data-ca-contact]').forEach((a) => {
      const visit = a.getAttribute('data-ca-contact') === 'visite' ? '&visite=1' : '';
      a.href = `${fr ? '' : '/en'}/contact?b=${encodeURIComponent(code)}${visit}`;
    });

  if (name) {
    const parking = d.querySelector('[data-ca-q-parking]');
    if (parking)
      parking.textContent = fr
        ? `Y a-t-il un stationnement à ${name} ?`
        : `Is there parking at ${name}?`;
    const collect = d.querySelector('[data-ca-collecte]');
    if (collect?.lastChild?.nodeType === Node.TEXT_NODE)
      collect.lastChild.textContent = fr ? ` pour le ${name}.` : ` for ${name}.`;
  }

  // Size ranges in the types table: one value when min = max (« ~906 pi² », not « ~ 906 – 906 »),
  // with the « ~ » set against the number, as the prototype. Runs after formatNumbers.
  d.querySelectorAll('[data-bb="smin"]').forEach((min) => {
    const max = min.parentElement?.querySelector('[data-bb="smax"]');
    if (max && min.textContent?.trim() === max.textContent?.trim()) {
      max.previousElementSibling?.remove();
      max.remove();
    }
    const tilde = min.previousElementSibling;
    if (tilde?.textContent?.trim() === '~') {
      tilde.remove();
      min.textContent = `~${min.textContent?.trim() ?? ''}`;
    }
  });

  // FAQ items whose CMS answer is empty.
  d.querySelectorAll('[data-ca-faq-a]').forEach((p) => {
    if (!p.textContent?.trim()) p.closest('details')?.remove();
  });

  const hasBus = buildBus();
  const hasMetro = buildMetro(fr);
  if (!hasMetro && !hasBus) {
    const px = d.querySelector<HTMLElement>('[data-ca-section="proximite"]');
    if (px) px.hidden = true;
  }

  // Included services leave the amenity grid and become pills.
  const svc = d.querySelector('[data-ca-services]');
  d.querySelectorAll('[data-ca-cat="Service"]').forEach((it) => {
    if (svc) {
      const s = d.createElement('span');
      s.className = 'fiche_svc-pill';
      s.textContent = it.textContent?.trim() ?? '';
      svc.appendChild(s);
    }
    (it.closest('.w-dyn-item') || it).remove();
  });
  if (svc) servicesNote(svc, fr);
  d.querySelectorAll('[data-ca-group="incluses"] .w-dyn-items').forEach((list) => {
    if (!list.children.length) {
      const g = list.closest<HTMLElement>('.fiche_group');
      if (g) g.hidden = true;
    }
  });

  // Building-care card: avatar initial, phone as a tel: link.
  const initial = d.querySelector('[data-ca-initial-src]')?.textContent?.trim() ?? '';
  if (initial)
    d.querySelectorAll('[data-ca-initial]').forEach((el) => {
      el.textContent = initial.charAt(0).toUpperCase();
    });
  d.querySelectorAll('[data-ca-tel]').forEach((el) => {
    const t = el.textContent?.trim();
    if (!t) return;
    const a = d.createElement('a');
    a.href = `tel:${t.replace(/[^0-9+]/g, '')}`;
    a.textContent = t;
    el.textContent = '';
    el.appendChild(a);
  });

  const gallery = d.querySelector('.fiche_gallery');
  if (gallery) galleryLightbox(gallery, fr);
  typeMedia(fr);

  // The derived FAQ items read the amenity visibility and the service pills built above, so
  // they wait for the page to finish loading.
  if (d.readyState === 'complete') addBuildingFaq(fr);
  else window.addEventListener('load', () => addBuildingFaq(fr));
};

// FAQ questions derived from the building's own data (laundry, inclusions, building care),
// as the prototype has them.
const addBuildingFaq = (fr: boolean) => {
  const d = document;
  const faq = d.querySelector('.fiche_faq');
  if (!faq) return;
  const addr = d.querySelector('h1')?.textContent?.trim() ?? '';

  const item = (q: string, html: string) => {
    const det = d.createElement('details');
    det.className = 'fiche_faq-item';
    det.innerHTML =
      `<summary class="fiche_faq-q"><span></span><span class="fiche_chev"></span></summary>` +
      `<div class="fiche_faq-a"><p class="fiche_faq-p"></p></div>`;
    (det.querySelector('summary span') as HTMLElement).textContent = q;
    (det.querySelector('.fiche_faq-p') as HTMLElement).innerHTML = html;
    return det;
  };
  const items = [...faq.querySelectorAll('.fiche_faq-item')];
  const find = (re: RegExp) => items.find((x) => re.test(x.textContent ?? '')) ?? null;
  const visit = faq.querySelector('[data-ca-contact="visite"]')?.closest('.fiche_faq-item');
  const before = find(/animaux|pets/i) ?? visit ?? faq.firstChild;

  const laundry = [...d.querySelectorAll<HTMLElement>('.fiche_am[data-ca-icon="laundry"]')].some(
    (e) => e.offsetParent !== null || e.closest('.w-dyn-item')
  );
  if (laundry)
    faq.insertBefore(
      fr
        ? item(
            'Y a-t-il une buanderie ?',
            'Oui, une buanderie commune est accessible aux résidents de l’immeuble.'
          )
        : item(
            'Is there a laundry room?',
            'Yes, a shared laundry room is available to building residents.'
          ),
      before
    );

  const svc = [...d.querySelectorAll('.fiche_svc-pill')]
    .map((e) => (e.textContent ?? '').toLowerCase())
    .join('|');
  if (svc) {
    const hot = /eau chaude|hot water/.test(svc);
    const el = /électricité|electricity/.test(svc);
    const fri = /réfrigérateur|refrigerator|fridge/.test(svc);
    const sto = /cuisinière|stove/.test(svc);
    const parts: string[] = [];
    if (fr) {
      if (hot && el) parts.push('Eau chaude et électricité incluses');
      else if (hot) parts.push('Eau chaude incluse');
      else if (el) parts.push('Électricité incluse');
      if (fri && sto) parts.push('réfrigérateur et cuisinière fournis');
      else if (fri) parts.push('réfrigérateur fourni');
      else if (sto) parts.push('cuisinière fournie');
    } else {
      if (hot && el) parts.push('Hot water and electricity included');
      else if (hot) parts.push('Hot water included');
      else if (el) parts.push('Electricity included');
      if (fri && sto) parts.push('refrigerator and stove provided');
      else if (fri) parts.push('refrigerator provided');
      else if (sto) parts.push('stove provided');
    }
    let line = parts.join(fr ? ' ; ' : '; ');
    if (line) {
      line = `${line.charAt(0).toUpperCase()}${line.slice(1)}.`;
      if (!el)
        line += fr
          ? ' L’électricité est au compte du locataire (Hydro-Québec).'
          : ' Electricity is the tenant’s responsibility (Hydro-Québec).';
      faq.insertBefore(
        fr
          ? item(
              'Qu’est-ce qui est inclus dans le loyer ?',
              `${line} Les inclusions exactes sont confirmées au bail.`
            )
          : item(
              'What’s included in the rent?',
              `${line} Exact inclusions are confirmed on the lease.`
            ),
        before
      );
    }
  }

  const care = d.querySelector('.fiche_concierge [data-ca-initial-src]')?.textContent?.trim();
  const phone = d.querySelector('.fiche_concierge [data-ca-tel] a');
  if (care && phone) {
    const collect = faq.querySelector('[data-ca-collecte]')?.closest('.fiche_faq-item') ?? null;
    const tel = `<a href="${phone.getAttribute('href')}">${phone.textContent?.trim()}</a>`;
    faq.insertBefore(
      fr
        ? item(
            'Qui est le concierge de cet immeuble ?',
            `${care} veille à l’entretien du ${addr}. Pour une urgence non vitale liée à l’immeuble, composez le ${tel}.`
          )
        : item(
            'Who is the superintendent for this building?',
            `${care} looks after ${addr}. For a non-life-threatening building emergency, call ${tel}.`
          ),
      collect
    );
  }
};

// -- Unit fiche ---------------------------------------------------------------------------

// The plan frame when the type has no floor plan: the building's first photo takes the
// placeholder's place (Danny 2026-10-19). Same 320 / 220 px height as the placeholder, so nothing
// moves; the rule is injected with the photo, which is itself built after first paint.
// `.unit_photo-more` is the « +N » on the last tile when more photos wait in the lightbox.
const PLAN_PHOTO_CSS =
  '.unit_plan-frame:has(>.unit_plan-photo){padding:0}' +
  '.unit_plan-frame .unit_plan-photo{height:320px;border-radius:0}' +
  '@media (max-width:767px){.unit_plan-frame .unit_plan-photo{height:220px}}';
const UNIT_PHOTO_CSS =
  '.unit_photo{position:relative}' +
  '.unit_photo-more{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(22,28,50,.55);color:#fff;font-family:var(--font--heading);font-size:var(--type--h4);pointer-events:none}' +
  '.unit_plan-img[role=button]{cursor:zoom-in}';

// Plan + two tiles on the page (the approved prototype's layout); every tile opens one lightbox
// over the plan and all the photos (Danny 2026-11-24, after Frédérique found 7 of 9 type photos
// unreachable). The photos are the unit type's own when it has some (`own`, Danny 2026-10-21),
// else the building's. With `ph` (the visible « Plan d’étage à venir » placeholder), the first
// photo replaces it and the pair skips that photo.
const unitPhotos = (
  box: Element,
  building: Element,
  fr: boolean,
  ph: Element | null,
  typeImgs: HTMLImageElement[]
) => {
  const d = document;
  const own = typeImgs.length > 0;
  const imgs = own
    ? typeImgs
    : [...building.querySelectorAll<HTMLImageElement>('[data-ca-bdata-galerie] img')];
  const hero = ph && imgs.length ? imgs[0] : null;
  const from = hero ? 1 : 0;
  // The building's first two photos already open its own page, so its pair starts at the third.
  const pick = !own && imgs.length > 3 ? imgs.slice(2, 4) : imgs.slice(from, from + 2);
  const what = own
    ? fr
      ? 'Logement type'
      : 'Typical unit'
    : fr
      ? 'Photo de l’immeuble'
      : 'Building photo';

  const planImg = ph
    ? null
    : d.querySelector<HTMLImageElement>('.unit_plan-frame img.unit_plan-img');
  const fallbackAlt = building.getAttribute('data-name') || '';
  const shots: Shot[] = [
    ...(planImg ? [{ ...shotOf(planImg), alt: planImg.alt || (fr ? 'Plan' : 'Floor plan') }] : []),
    ...imgs.map((i) => ({ ...shotOf(i), alt: i.alt || fallbackAlt })),
  ];
  if (!shots.length) return;
  ensureLbCss();
  d.head.append(Object.assign(d.createElement('style'), { textContent: UNIT_PHOTO_CSS }));
  const open = pagingLightbox(
    shots,
    fr,
    own ? (fr ? 'Plan et photos du logement type' : 'Typical unit plan and photos') : what
  );
  const at = (img: HTMLImageElement) => imgs.indexOf(img) + (planImg ? 1 : 0);

  if (planImg) opener(planImg, fr ? 'Agrandir le plan' : 'Enlarge floor plan', () => open(0));

  const photo = (src: HTMLImageElement, label: string, lazy: boolean) => {
    const b = d.createElement('button');
    b.type = 'button';
    b.className = 'unit_photo';
    b.setAttribute('aria-label', label);
    const i = d.createElement('img');
    i.src = src.currentSrc || src.src;
    i.alt = src.alt || fallbackAlt;
    if (src.hasAttribute(AI_ATTR)) i.setAttribute(AI_ATTR, '');
    if (lazy) i.loading = 'lazy';
    b.appendChild(i);
    b.addEventListener('click', () => open(at(src)));
    return b;
  };

  if (hero && ph) {
    d.head.append(Object.assign(d.createElement('style'), { textContent: PLAN_PHOTO_CSS }));
    const b = photo(
      hero,
      own
        ? fr
          ? 'Agrandir la photo du logement type'
          : 'Enlarge typical unit photo'
        : fr
          ? 'Agrandir la photo de l’immeuble'
          : 'Enlarge building photo',
      false
    );
    b.classList.add('unit_plan-photo');
    ph.replaceWith(b);
    const note = d.querySelector('.unit_plan .unit_cap-note');
    if (note) note.textContent = what;
  }

  // Photos on the page: the plan (or hero) and the pair; the rest wait behind « +N ».
  const shown = (planImg || hero ? 1 : 0) + pick.length;
  const more = shots.length - shown;
  pick.forEach((src, n) => {
    const isLast = n === pick.length - 1;
    const label =
      isLast && more > 0
        ? fr
          ? `Voir les ${shots.length} photos`
          : `See all ${shots.length} photos`
        : `${fr ? 'Agrandir la photo ' : 'Enlarge photo '}${n + 1}`;
    const b = photo(src, label, true);
    // A lone photo spans the pair's two columns rather than leaving one empty.
    if (pick.length === 1) b.style.gridColumn = '1 / -1';
    if (isLast && more > 0) {
      const tag = d.createElement('span');
      tag.className = 'unit_photo-more';
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = `+${more}`;
      b.appendChild(tag);
    }
    box.appendChild(b);
  });
};

const startUnit = (fr: boolean) => {
  const d = document;
  const main = d.querySelector('[data-ca-unit-page]');
  if (!main) return;
  const code = attr(main, 'data-ca-code');
  const num = attr(main, 'data-ca-numero');

  // The availability question names the unit, as the prototype (« Quand l’unité 115 est-elle disponible ? »).
  const when = d.querySelector('[data-ca-faq="quand"] summary > span');
  if (when && num)
    when.textContent = fr
      ? `Quand l’unité ${num} est-elle disponible ?`
      : `When is unit ${num} available?`;

  if (code)
    d.querySelectorAll<HTMLAnchorElement>('a[data-ca-contact="unit"]').forEach((a) => {
      a.href = `${fr ? '' : '/en'}/contact?b=${encodeURIComponent(code)}${num ? `&u=${encodeURIComponent(num)}` : ''}`;
    });

  // The unit's building, from the hidden building-data list.
  const building = [...d.querySelectorAll('[data-ca-bdata]')].find(
    (el) => attr(el, 'data-ca-bdata') === code
  );

  const promo = d.querySelector('[data-ca-unit-promo]');
  const promoText = building?.querySelector('[data-promo-text]')?.textContent?.trim();
  if (promo && promoText && building?.querySelector('[data-promo-on]')) {
    const slot = promo.querySelector('[data-ca-unit-promo-text]');
    if (slot) slot.textContent = promoText;
    promo.classList.add('is-on');
  }

  const names: string[] = [];
  building?.querySelectorAll('[data-ca-bdata-inclus] [data-cat="Service"]').forEach((s) => {
    const t = s.textContent?.trim();
    if (t) names.push(t);
  });
  const wrap = d.querySelector('[data-ca-unit-svc]');
  const box = d.querySelector('[data-ca-services]');
  if (wrap && box && names.length) {
    names.forEach((n) => {
      const s = d.createElement('span');
      s.className = 'fiche_svc-pill';
      s.textContent = n;
      box.appendChild(s);
    });
    servicesNote(box, fr);
    wrap.classList.add('is-on');
  }

  const inc = d.querySelector('[data-ca-unit-inclus]');
  if (inc) {
    const has = (re: RegExp) => names.some((n) => re.test(n));
    const hot = has(/eau chaude|hot water/i);
    const fri = has(/frig/i);
    const sto = has(/cuisini|stove/i);
    const el = has(/lectricit/i);
    let line = '';
    if (hot && fri && sto) {
      if (fr)
        line = el
          ? 'Eau chaude et électricité incluses ; réfrigérateur et cuisinière fournis.'
          : 'Eau chaude incluse ; réfrigérateur et cuisinière fournis. L’électricité est au compte du locataire (Hydro-Québec).';
      else
        line = el
          ? 'Hot water and electricity included; refrigerator and stove provided.'
          : 'Hot water included; refrigerator and stove provided. Electricity is the tenant’s responsibility (Hydro-Québec).';
    } else if (names.length) {
      const list = names.map((n) => {
        const s = fr ? n.replace(/\s+inclu(s|se|ses)$/i, '') : n.replace(/\s+included$/i, '');
        return s.charAt(0).toLowerCase() + s.slice(1);
      });
      line = `${fr ? 'Inclus : ' : 'Included: '}${list.join(', ')}.`;
    }
    if (line) inc.textContent = line;
    else inc.closest('details')?.remove();
  }

  const photos = d.querySelector('[data-ca-unit-photos]');
  // Webflow drops the placeholder from the page when the type has a plan; the class check covers
  // a conditionally hidden copy all the same.
  const ph = d.querySelector('.unit_plan-frame > .unit_plan-ph:not(.w-condition-invisible)');
  // The unit type's photos, from the hidden type-data list, matched on the type's slug.
  const typeKey = attr(main, 'data-ca-type');
  const typeEl = typeKey
    ? [...d.querySelectorAll('[data-ca-tdata]')].find((el) => attr(el, 'data-ca-tdata') === typeKey)
    : undefined;
  const typeImgs = typeEl
    ? [...typeEl.querySelectorAll<HTMLImageElement>('[data-ca-tdata-photos] img')].filter(
        (i) => i.getAttribute('src') && !i.classList.contains('w-dyn-bind-empty')
      )
    : [];
  if (photos && building) unitPhotos(photos, building, fr, ph, typeImgs);

  // « Quand est-il disponible ? » only while the badge says « libre maintenant ». The badge is
  // set by counts.ts, so this waits for the page to finish loading. A unit switched off has no
  // badge at all, and its page says « plus disponible »: the question goes too.
  const avail = () => {
    const badge = d.querySelector('.unit_badge[data-ca-avail]');
    const q = d.querySelector('[data-ca-faq="quand"]');
    if (q && !badge?.classList.contains('is-now')) q.remove();
  };
  if (d.readyState === 'complete') setTimeout(avail, 0);
  else window.addEventListener('load', () => setTimeout(avail, 0));
};

// -- Commercial fiche ---------------------------------------------------------------------

const startCommercial = (fr: boolean) => {
  const d = document;
  const main = d.querySelector('[data-cf-main]');
  if (!main) return;
  const code = attr(main, 'data-ca-code');

  d.querySelectorAll<HTMLAnchorElement>('a[data-cf-contact]').forEach((a) => {
    const notify = a.getAttribute('data-cf-contact') === 'notify' ? '&notify=1' : '';
    a.href = `${fr ? '' : '/en'}/contact?comm=1${notify}${code ? `&b=${encodeURIComponent(code)}` : ''}`;
  });

  const total = parseInt(d.querySelector('[data-cf="total"]')?.textContent ?? '', 10);
  const totalWord = d.querySelector('[data-cf="total-word"]');
  if (totalWord)
    totalWord.textContent = fr
      ? total < 2
        ? ' local'
        : ' locaux'
      : total === 1
        ? ' unit'
        : ' units';

  const fmt = (v: number) => v.toLocaleString(fr ? 'fr-CA' : 'en-CA', { maximumFractionDigits: 2 });
  const num = (el: Element) =>
    parseFloat(String(el.textContent).replace(/\s/g, '').replace(',', '.'));

  const rows = [...d.querySelectorAll('[data-cf-space]')];
  const rates: number[] = [];
  rows.forEach((r) => {
    r.querySelectorAll('[data-cf-rate],[data-cf-money]').forEach((el) => {
      const v = num(el);
      if (!Number.isFinite(v)) return;
      if (el.hasAttribute('data-cf-rate')) rates.push(v);
      el.textContent = fmt(v);
    });
    // A space with no civic number of its own: the floor label takes the address's place.
    const civic = r.querySelector('[data-cs="civic"]');
    if (civic && !civic.textContent?.trim() && civic.nextElementSibling) {
      civic.nextElementSibling.textContent = fr ? 'étage' : 'floor';
      civic.remove();
    }
    const desc = r.querySelector('[data-cs="desc"]');
    if (desc && !desc.textContent?.trim()) desc.remove();
  });

  const count = d.querySelector('[data-cf="count"]');
  if (count) count.textContent = String(rows.length);
  const from = d.querySelector('[data-cf="from"]');
  const fromNum = d.querySelector('[data-cf="from-num"]');
  if (from && fromNum && rates.length) {
    fromNum.textContent = fmt(Math.min(...rates));
    from.classList.add('is-on');
  }

  // The gallery is filled from the building's photos in the hidden building-data list.
  const gallery = d.querySelector('[data-cf-gallery]');
  if (!gallery) return;
  const source = code
    ? [...d.querySelectorAll('[data-cf-bdata]')].find((b) => attr(b, 'data-cf-bdata') === code)
    : undefined;
  const alt = d.querySelector('[data-cf="h1"]')?.textContent ?? '';
  source?.querySelectorAll('img').forEach((s) => {
    const u = s.getAttribute('src');
    if (!u) return;
    const it = d.createElement('div');
    it.className = 'w-dyn-item';
    const im = d.createElement('img');
    im.src = u;
    const ss = s.getAttribute('srcset');
    if (ss) {
      im.srcset = ss;
      im.sizes = '(max-width: 767px) 100vw, 50vw';
    }
    im.alt = s.getAttribute('alt') || alt;
    if (s.hasAttribute(AI_ATTR)) im.setAttribute(AI_ATTR, '');
    it.appendChild(im);
    gallery.appendChild(it);
  });
  // The site head reserves this space before the photos arrive; a building with none gives it back.
  gallery
    .closest('.fiche_gallery-wrap')
    ?.classList.toggle('is-empty', !gallery.querySelector('img'));
  galleryLightbox(gallery, fr);
};

// -- Start --------------------------------------------------------------------------------

export const startFiche = () => {
  const fr = isFrench();
  startBuilding(fr);
  startUnit(fr);
  startCommercial(fr);
};
