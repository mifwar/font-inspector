(() => {
  if (window.__fontInspectorOff) return window.__fontInspectorOff(); // second click = toggle off

  const WEIGHTS = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

  // Any CSS colour (rgb, oklch, color(display-p3 ...), named) -> sRGB #RRGGBB[AA] via a 1px canvas.
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const toHex = (c) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return '#' + [r, g, b, ...(a < 255 ? [a] : [])].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const inside = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  const px = (v) => parseFloat(v);

  // text-decoration is not inherited in computed style but still paints on descendants, so walk up.
  const decorationOf = (el) => {
    for (; el && el.nodeType === 1; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.textDecorationLine !== 'none') {
        const css = [s.textDecorationLine, s.textDecorationStyle !== 'solid' && s.textDecorationStyle,
          s.textDecorationThickness !== 'auto' && s.textDecorationThickness, toHex(s.textDecorationColor)].filter(Boolean).join(' ');
        const offset = s.textDecorationLine.includes('underline') && s.textUnderlineOffset !== 'auto' ? s.textUnderlineOffset : null;
        return { css, offset };
      }
    }
    return null;
  };

  // Find the text node whose painted line boxes actually contain the cursor. e.target alone
  // lies when a neighbour's box (padding, big line-height, overlay) covers the text.
  // ponytail: light-DOM text only; shadow roots and <input>/<textarea> are skipped.
  const range = document.createRange();
  const textAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        range.selectNodeContents(n);
        const rects = [...range.getClientRects()];
        if (rects.some((r) => inside(r, x, y))) return { el, rects };
      }
    }
    return null;
  };

  // Top layer (popover) ignores page transforms/filters/z-index that break position:fixed.
  const host = document.createElement('div');
  host.popover = 'manual';
  host.style.cssText = 'all:initial;position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;overflow:visible;background:none;border:0;margin:0;padding:0';
  const pageZoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  if (pageZoom !== 1) host.style.zoom = 1 / pageZoom;
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>
    .box{position:fixed;display:none;max-width:440px;padding:14px 18px;border-radius:14px;background:#2b2b2dee;color:#fff;
      font:13px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px #0006;backdrop-filter:blur(6px)}
    .box.pinned{pointer-events:auto;outline:2px solid #ffd479}
    .name{font-size:16px;font-weight:600;margin-bottom:6px}
    .stack{opacity:.55;font-size:11px;margin-bottom:8px;word-break:break-word}
    .row{display:flex;flex-wrap:wrap;gap:4px 16px}
    .sw{display:inline-block;width:10px;height:10px;border-radius:50%;border:1px solid #fff8;margin-right:4px;vertical-align:-1px}
    .deco{margin-top:6px;color:#ffd479}
    .foot{display:none;margin-top:10px;align-items:center;gap:10px;font-size:11px;opacity:.9}
    .pinned .foot{display:flex}
    .pinned [data-copy]{cursor:copy;border-radius:4px}
    .pinned [data-copy]:hover{background:#fff2}
    button{all:unset;cursor:pointer;padding:4px 10px;border-radius:6px;background:#ffd479;color:#2b2b2d;font-weight:600}
    .line{position:fixed;border:1px dashed #3b9eff;background:#3b9eff14;border-radius:2px}
    .line::after{content:'';position:absolute;left:0;right:0;bottom:-3px;height:2px;background:#ffd479;border-radius:1px}
    .pill{position:fixed;right:12px;bottom:12px;padding:6px 12px;border-radius:999px;background:#2b2b2dee;color:#fff;
      font:12px/1.2 system-ui,sans-serif;box-shadow:0 4px 16px #0005}
    .pill b{color:#ffd479}
  </style><div class="lines"></div><div class="box"></div>
    ${window === top ? '<div class="pill"><b>●</b> Font Inspector · click to pin · Esc to exit</div>' : ''}`;
  const box = root.querySelector('.box');
  const lines = root.querySelector('.lines');
  document.documentElement.append(host);
  host.showPopover();

  // Crosshair + "Aa" tag cursor while active (hotspot at the crosshair centre).
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
    <path d="M8 1v14M1 8h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <path d="M8 1v14M1 8h14" stroke="#2b2b2d" stroke-width="2" stroke-linecap="round"/>
    <rect x="13" y="15" width="18" height="13" rx="3" fill="#2b2b2d" stroke="#fff"/>
    <text x="22" y="25" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="10" fill="#ffd479">Aa</text></svg>`;
  const cursor = document.createElement('style');
  cursor.textContent = `*,*::before,*::after{cursor:url("data:image/svg+xml,${encodeURIComponent(svg)}") 8 8,crosshair!important}`;
  document.documentElement.append(cursor);
  const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});
  if (window === top) send({ fontInspector: true });

  let lastEl = null;
  let pinned = false;
  const hide = () => { box.style.display = 'none'; box.classList.remove('pinned'); lines.innerHTML = ''; lastEl = null; pinned = false; };

  const cssFor = (s, hex, deco) =>
    [
      `font-family: ${s.fontFamily};`,
      `font-size: ${s.fontSize};`,
      `font-weight: ${s.fontWeight};`,
      s.fontStyle !== 'normal' && `font-style: ${s.fontStyle};`,
      `line-height: ${s.lineHeight};`,
      s.letterSpacing !== 'normal' && `letter-spacing: ${s.letterSpacing};`,
      `color: ${hex};`,
      s.textTransform !== 'none' && `text-transform: ${s.textTransform};`,
      deco && `text-decoration: ${deco.css};`,
      deco?.offset && `text-underline-offset: ${deco.offset};`,
    ].filter(Boolean).join('\n');

  const render = (el) => {
    const s = getComputedStyle(el);
    const family = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const weight = `${WEIGHTS[s.fontWeight] || ''} (${s.fontWeight})`.trim();
    const style = [weight, s.fontStyle !== 'normal' && 'Italic'].filter(Boolean).join(' ');
    const lh = s.lineHeight === 'normal' ? 'normal' : `${s.lineHeight} (${+(px(s.lineHeight) / px(s.fontSize)).toFixed(2)})`;
    const hex = toHex(s.color);
    const deco = decorationOf(el);
    box.innerHTML = `
      <div class="name"><span data-copy="${esc(family)}">${esc(family)}</span> – ${esc(style)}</div>
      <div class="stack">${esc(s.fontFamily)}</div>
      <div class="row">
        <span>Size ${s.fontSize}</span>
        <span>Line ${lh}</span>
        <span>Tracking ${s.letterSpacing}</span>
        <span data-copy="${hex}"><i class="sw" style="background:${esc(s.color)}"></i>${hex}</span>
        ${s.textTransform !== 'none' ? `<span>Transform ${s.textTransform}</span>` : ''}
      </div>
      ${deco ? `<div class="deco">Decoration: ${esc(deco.css)}${deco.offset ? ` · offset ${deco.offset}` : ''}</div>` : ''}
      <div class="foot"><button data-copy="${esc(cssFor(s, hex, deco))}">Copy CSS</button><span class="msg">Click outside or Esc to unpin</span></div>`;
  };

  const onMove = (e) => {
    if (pinned) return;
    const { clientX: x, clientY: y } = e;
    const hit = textAt(x, y);
    if (!hit) return hide();

    if (hit.el !== lastEl) {
      lastEl = hit.el;
      render(hit.el);
      lines.innerHTML = hit.rects
        .map((r) => `<div class="line" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"></div>`)
        .join('');
    }

    box.style.display = 'block';
    const { offsetWidth: w, offsetHeight: h } = box;
    box.style.left = Math.max(8, Math.min(x + 16, innerWidth - w - 8)) + 'px';
    box.style.top = (y + 20 + h > innerHeight ? y - h - 12 : y + 20) + 'px';
  };

  // Swallow page clicks so links/buttons don't fire; clicks inside our own UI pass through.
  const ours = (e) => e.composedPath().includes(host);
  const block = (e) => {
    if (ours(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    if (pinned) return hide(); // click outside = unpin
    if (lastEl) { pinned = true; box.classList.add('pinned'); }
  };
  const BLOCKED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick'];

  box.addEventListener('click', (e) => {
    const t = e.target.closest('[data-copy]');
    if (!t || !pinned) return;
    const msg = box.querySelector('.msg');
    // ponytail: Clipboard API only, so copying fails on plain-http pages.
    navigator.clipboard.writeText(t.dataset.copy).then(
      () => (msg.textContent = `Copied ${t.tagName === 'BUTTON' ? 'CSS' : t.dataset.copy}`),
      () => (msg.textContent = 'Copy failed (page blocks clipboard)'),
    );
  });

  // Esc: unpin first; otherwise ask background to switch off every frame (keeps badge in sync).
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (pinned) return hide();
    send({ fontInspectorExit: true });
    off(); // in case messaging is unavailable
  };
  const off = () => {
    removeEventListener('mousemove', onMove, true);
    removeEventListener('scroll', hide, true);
    removeEventListener('keydown', onKey, true);
    BLOCKED.forEach((t) => removeEventListener(t, block, true));
    host.remove();
    cursor.remove();
    if (window === top) send({ fontInspector: false });
    delete window.__fontInspectorOff;
  };
  addEventListener('mousemove', onMove, true);
  addEventListener('scroll', hide, true); // line boxes go stale on scroll; next mousemove redraws
  addEventListener('keydown', onKey, true);
  BLOCKED.forEach((t) => addEventListener(t, block, true));
  window.__fontInspectorOff = off;
})();
