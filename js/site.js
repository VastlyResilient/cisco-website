// Cisco site motion, rebuilt from the Clearpath reference (framer33-clearpath recreation recipe + live measurements).
// Scroll-linked effects are declared once and run as native CSS scroll-driven animations where the browser supports them
// (they move in step with the browser's own scrolling, which matters on iPhone), with a rAF fallback that applies the
// same curves. Trigger-style effects (switch, odometer, nav theme, quote text) use class toggles.
// Reduce Motion: every animation still runs (owner rule).
(() => {
  const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const phone = () => innerWidth < 810;
  const SDA = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()') && !/[?&]nosda/.test(location.search);
  document.documentElement.classList.toggle('sda', !!SDA);
  const docTop = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

  // ---------- text splitting ----------
  $$('#h1, .pageH1').forEach(h => {
    if (h.dataset.split) return; h.dataset.split = 1;
    const words = h.innerHTML.split(/(<br\s*\/?>)|\s+/).filter(Boolean);
    let i = 0; h.innerHTML = words.map(w => /^<br/.test(w) ? w : `<span class="w" style="transition-delay:${(0.2 + (i++) * 0.035).toFixed(3)}s">${w}</span>`).join(' ');
  });
  $$('[data-reveal]').forEach(p => { p.innerHTML = p.textContent.replace(' — ', ' — ').split(' ').map(w => `<span class="rw">${w}</span>`).join(' '); });

  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('loaded')));
  setTimeout(() => { document.body.classList.add('navready'); $$('.nav .ap').forEach(e => e.style.transitionDelay = ''); }, 1100);

  // ---------- back to the exact spot: a service row remembers where you were; the opened page shows a Back pill ----------
  const RK = 'cisco_ret';
  const getRet = () => { try { const r = JSON.parse(sessionStorage.getItem(RK) || 'null'); return r && Date.now() - r.t < 3600e3 ? r : null; } catch (e) { return null; } };
  const np = u => (u.split('?')[0].replace(/\/+$/, '') || '/');  // GitHub Pages adds a trailing slash; compare without it
  const putRet = r => { try { sessionStorage.setItem(RK, JSON.stringify(r)); } catch (e) {} };
  $$('.card[href], [data-ret]').forEach(a => a.addEventListener('click', () => putRet({ from: location.pathname + location.search, to: np(a.pathname), y: Math.round(scrollY), t: Date.now() })));
  const ret = getRet(), here = np(location.pathname), bp = $('.backPill');
  if (ret && bp && here === ret.to) {
    bp.href = ret.from; bp.hidden = false; bp.setAttribute('aria-label', 'Back to where you were');
    bp.addEventListener('click', e => {
      e.preventDefault();
      let ref = ''; try { ref = new URL(document.referrer).pathname; } catch (er) {}
      putRet({ ...ret, restore: true, t: Date.now() });
      if (ref && np(ref) === np(ret.from) && history.length > 1) history.back(); else location.href = ret.from;
    });
  }
  // on the page you came from: put the scroll back exactly (covers browsers that don't keep the page in memory)
  const restoreTo = y => { try { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); } catch (e) {} scrollTo(0, y); };
  if (ret && ret.restore && here === np(ret.from)) {
    putRet({ ...ret, restore: false });
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    restoreTo(ret.y);
    addEventListener('load', () => { restoreTo(ret.y); requestAnimationFrame(() => restoreTo(ret.y)); setTimeout(() => restoreTo(ret.y), 250); }, { once: true });
  }
  addEventListener('pageshow', e => { if (!e.persisted) return; const r = getRet(); if (r && r.restore) { putRet({ ...r, restore: false }); if (Math.abs(scrollY - r.y) > 2) restoreTo(r.y); } });

  // ---------- homepage news variations: tabs (news-2) and entrance reveals (news-1, news-3) ----------
  const VC0 = k => document.documentElement.classList.contains(k);
  const jh = $('.jHome');
  if (jh) {
    const jc = $$('.jcard', jh);
    if (VC0('news-2')) $$('.jtabs button', jh).forEach(b => b.addEventListener('click', () => {
      $$('.jtabs button', jh).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      jc.forEach(c => c.classList.toggle('on', c.dataset.i === b.dataset.i)); }));
    if (VC0('news-1') || VC0('news-3')) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.transitionDelay = (VC0('news-3') ? 0.08 : 0.06) * (+e.target.dataset.i) + 's'; e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      jc.forEach(c => io.observe(c)); }
  }

  // ---------- home services alternatives (?sv=1|2|3) ----------
  $$('.svA .aRow button').forEach(b => b.addEventListener('click', () => { const r = b.parentElement, o = !r.classList.contains('open');
    $$('.svA .aRow.open').forEach(x => { if (x !== r) { x.classList.remove('open'); $('button', x) && x.querySelector('button').setAttribute('aria-expanded', 'false'); } });
    r.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));
  const ct = $('.svC .cTrack');
  if (ct) { const pv = $('.svC .cPrev'), nx = $('.svC .cNext'), step = () => { const c = ct.querySelector('.cCard'); return c ? c.offsetWidth + parseFloat(getComputedStyle(ct).columnGap || 16) : 300; };
    const upd = () => { pv.disabled = ct.scrollLeft < 4; nx.disabled = ct.scrollLeft > ct.scrollWidth - ct.clientWidth - 4; };
    pv.addEventListener('click', () => ct.scrollBy({ left: -step(), behavior: 'smooth' })); nx.addEventListener('click', () => ct.scrollBy({ left: step(), behavior: 'smooth' }));
    ct.addEventListener('scroll', upd, { passive: true }); upd(); }
  const rs = $$('.svA h2, .svA .aRow, .svB h2, .svB .bPhoto, .svB .bCard, .svC .cPanel, .sDetail h2, .sDetail .dRow, .sDetail .dSteps li');
  rs.forEach(e => e.classList.add('rise'));
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: 0.15 });
  rs.forEach(e => rio.observe(e));

  // ---------- instant page loads: fetch a page as soon as the visitor shows intent (hover, touch) ----------
  const pf = new Set([location.pathname]);
  const want = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.origin !== location.origin || pf.has(a.pathname)) return;
    pf.add(a.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; document.head.appendChild(l); };
  addEventListener('touchstart', want, { passive: true, capture: true }); addEventListener('mouseover', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; const tm = setTimeout(() => want(e), 65); a.addEventListener('mouseout', () => clearTimeout(tm), { once: true }); }, { passive: true });

  // ---------- smooth scroll (desktop pointer only, as the reference) ----------
  let lenis = null;
  const fine = matchMedia('(pointer: fine)').matches;
  const startLenis = () => { if (fine && window.Lenis && !lenis) { try { lenis = new Lenis(); } catch (e) {} } };
  if (window.Lenis) startLenis(); else addEventListener('load', startLenis);

  // ---------- hero film: 16:9 on wide screens, 9:16 on tall ones; paused when off screen ----------
  const vid = $('#heroVid');
  if (vid) {
    const pick = () => { const tall = innerHeight > innerWidth * 1.05; const src = tall ? vid.dataset.srcTall : vid.dataset.srcWide; if (src && vid.dataset.cur !== src) { vid.dataset.cur = src; vid.src = src; vid.load(); vid.play().catch(() => {}); } };
    vid.addEventListener('playing', () => vid.classList.add('is-playing'));
    pick(); addEventListener('resize', pick);
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); })).observe($('#intro'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); else if ($('#intro').getBoundingClientRect().bottom > 0) vid.play().catch(() => {}); });
  }

  // ---------- scroll-linked effects registry ----------
  // fx(el, stops, range) : stops = [[offset0..1, cssObject], ...]; range() -> [startScrollY, endScrollY]
  const VC = k => document.documentElement.classList.contains(k); const SV = /(^|\s)svc-/.test(document.documentElement.className);
  const FX = []; let kf = 0; const sheet = document.createElement('style'); document.head.appendChild(sheet);
  const fx = (el, stops, range) => { if (!el) return; const f = { el, stops, range, name: 'fx' + (kf++) }; FX.push(f); };
  const cssOf = o => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
  const lerpVal = (a, b, t) => { // interpolate numbers inside two css strings with identical structure
    const nb = String(b).match(/-?\d*\.?\d+/g) || []; let i = 0;
    return String(a).replace(/-?\d*\.?\d+/g, m => { const v = +m + ((+nb[i++] || 0) - +m) * t; return (Math.round(v * 1000) / 1000).toString(); });
  };
  const evalStops = (stops, p) => {
    if (p <= stops[0][0]) return stops[0][1]; const last = stops[stops.length - 1]; if (p >= last[0]) return last[1];
    for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) { const [o0, a] = stops[i - 1], [o1, b] = stops[i]; const t = (p - o0) / (o1 - o0); const r = {}; for (const k in a) r[k] = lerpVal(a[k], b[k], t); return r; }
  };
  const applyCSS = () => {
    if (!SDA) return;
    sheet.textContent = FX.map(f => `@keyframes ${f.name}{${f.stops.map(([o, c]) => `${(o * 100).toFixed(3)}%{${cssOf(c)}}`).join('')}}`).join('\n');
    FX.forEach(f => { const [a, b] = f.r; f.el.style.animation = `${f.name} linear both`; f.el.style.animationTimeline = 'scroll(root)'; f.el.style.animationRange = `${Math.round(a)}px ${Math.round(Math.max(b, a + 1))}px`; });
  };
  const applyJS = () => { if (SDA) return; const y = scrollY; FX.forEach(f => { const [a, b] = f.r; const c = evalStops(f.stops, clamp((y - a) / Math.max(1, b - a), 0, 1)); for (const k in c) f.el.style.setProperty(k, c[k]); }); };

  const vhNow = () => innerHeight;
  const setup = () => {
    FX.length = 0; kf = 0;
    const vh = vhNow();
    // 1. hero film dissolves into the warm field over the first viewport; the right column drifts at 0.3x
    const hm = $('#heroMedia'); if (hm) fx(hm, [[0, { opacity: 1 }], [1, { opacity: 0 }]], () => [0, 900]);
    // phones: that slower drift lets the Heat/Cool switch catch up with the Call/Book buttons, so the copy fades out (same timeline) just before they would meet
    const hr = $('#heroRight'), ha = hr && hr.querySelector('.acts'), tr = $('#tRow'), tg = $('#toggle');
    if (hr) { const L = vh * 1.5, T = s => `translateY(${(0.3 * s).toFixed(1)}px)`; let st = [[0, { transform: T(0) }], [1, { transform: T(L) }]];
      if (phone() && ha && tr && tg) { const trDoc = docTop(tg) + tr.offsetTop, g0 = trDoc - (docTop(ha) + ha.offsetHeight), stick = trDoc - parseFloat(getComputedStyle(tr.parentElement).paddingTop);
        let sB = Math.min((g0 - 16) / 0.3, stick, L - 1); const sA = Math.max(0, Math.min((g0 - 80) / 0.3, sB - 40)); sB = Math.max(sB, sA + 1);
        if (g0 - 0.3 * Math.min(stick, L) < 80) st = [[0, { transform: T(0), opacity: '1' }], [sA / L, { transform: T(sA), opacity: '1' }], [sB / L, { transform: T(sB), opacity: '0' }], [1, { transform: T(L), opacity: '0' }]]; }
      fx(hr, st, () => [0, L]); }
    // 2. service card photos rise -200 -> 0 as each card enters; phones: proximity clip (counterpart of the desktop pointer heights)
    if (!SV) $$('.card').forEach(c => {
      const im = c.querySelector('img'); const D = docTop(c), h = c.offsetHeight;
      fx(im, [[0, { transform: 'translateY(-200px)' }], [1, { transform: 'translateY(0px)' }]], () => [D - vh, D + h * 0.2]);
      if (phone()) fx(c, [[0, { 'clip-path': 'inset(40px 0px 40px 0px)' }], [0.5, { 'clip-path': 'inset(0px 0px 0px 0px)' }], [1, { 'clip-path': 'inset(40px 0px 40px 0px)' }]], () => [D - vh, D + h]);
    });
    // 3. word reveal .2 -> 1, fitted to the reference: first word at top = vh, last word at top = .247vh
    $$('[data-reveal]').forEach(p => { const ws = $$('.rw', p), N = ws.length, D = docTop(p), L = 0.753 * vh, y0 = D - vh;
      ws.forEach((w, i) => fx(w, [[0, { opacity: 0.2 }], [1, { opacity: 1 }]], () => [y0 + i / N * L, y0 + (i + 1) / N * L])); });
    // 4. story images drift (measured offsets)
    $$('[data-story]').forEach(st => { const D = docTop(st), i1 = $('.i1', st), i2 = $('.i2', st);
      fx(i1, [[0, { transform: 'translateY(0px)' }], [1, { transform: 'translateY(-16px)' }]], () => [D - vh - 50, D - vh - 50 + 1800]);
      fx(i2, [[0, { transform: 'translateY(0px)' }], [1, { transform: 'translateY(120px)' }]], () => [D - vh - 50, D - vh - 50 + 1800]);
      fx(i1.querySelector('img'), [[0, { transform: 'translateY(-300px)' }], [1, { transform: 'translateY(0px)' }]], () => [D - vh + 270, D - vh + 270 + 1480]);
      fx(i2.querySelector('img'), [[0, { transform: 'translateY(-100px)' }], [1, { transform: 'translateY(0px)' }]], () => [D - vh + 370, D - vh + 370 + 1500]); });
    // 5. waves behind How It Works: fade in, hold, fade out before the next section
    const how = $('#how'), waves = $('#waves');
    if (how && waves && !VC('steps-1') && !VC('steps-2')) { const a = docTop(how) - vh - 300, nx = how.nextElementSibling, b = nx ? docTop(nx) : a + 3000; const s0 = a, s3 = b + 200, T = s3 - s0;
      fx(waves, [[0, { opacity: 0 }], [900 / T, { opacity: 1 }], [Math.max(900 / T, (b - 500 - s0) / T), { opacity: 1 }], [1, { opacity: 0 }]], () => [s0, s3]); }
    // 6. quote dome flattens (rotateX 0 -> 90) while the photo and line drift
    $$('.quote').forEach(q => { const D = docTop(q), H = q.offsetHeight, sh = $('.shape', q), im = $('.qImg', q) || $('img', q), ln = $('.qLine', q);
      fx(sh, [[0, { transform: 'translateY(-50%) rotateX(0deg)' }], [1, { transform: 'translateY(-50%) rotateX(90deg)' }]], () => [D - vh - 41, D - 41]);
      const base = phone() ? -300 : -500;
      fx(im, [[0, { transform: `translateY(${base}px)` }], [1, { transform: `translateY(${base + 0.252 * (vh + H)}px)` }]], () => [D - vh, D + H]);
      fx(ln, [[0, { transform: 'translateY(-300px)' }], [1, { transform: `translateY(${-300 + 0.55 * (vh + H)}px)` }]], () => [D - vh, D + H]); });
    // 7. full-bleed chapter photos (services, about sky): same parallax as the quote photo
    $$('[data-chap]').forEach(c => { const D = docTop(c), H = c.offsetHeight, im = c.querySelector(':scope > picture > img, :scope > img');
      fx(im, [[0, { transform: 'translateY(0px)' }], [1, { transform: `translateY(${0.252 * (vh + H)}px)` }]], () => [D - vh, D + H]);
      const sw = c.querySelector('.chSwirl'); if (sw) fx(sw, [[0, { transform: 'translateY(-120px)' }], [1, { transform: `translateY(${0.2 * (vh + H)}px)` }]], () => [D - vh, D + H]); });
    // 8. story-page hero blurs as it scrolls away
    const bl = $('.spIntro .blurimg'); if (bl) fx(bl, [[0, { opacity: 0 }], [1, { opacity: 1 }]], () => [0, 600]);
    // 9. steps-1 (Brightedge timeline): the track runs dot to dot and its fill follows the screen's middle
    const tl = $('.stext .tl'), sts = $$('.step');
    if (VC('steps-1') && tl && sts.length) { const st = tl.parentElement, dot = e => e.offsetTop + (phone() ? 23 : 36);
      const y0 = dot(sts[0]), H = dot(sts[sts.length - 1]) - y0;
      tl.style.top = y0 + 'px'; tl.style.bottom = 'auto'; tl.style.height = H + 'px';
      const T0 = docTop(st) + y0;
      fx($('.tlFill', tl), [[0, { transform: 'scaleY(0)' }], [1, { transform: 'scaleY(1)' }]], () => [T0 - vh * 0.5, T0 + H - vh * 0.5]); }
    FX.forEach(f => f.r = f.range());
    applyCSS(); applyJS();
  };

  // ---------- triggers ----------
  const intro = $('#intro'), toggle = $('#toggle'), nav = $('#nav');
  let on = false, cur = 1; const CELL = () => phone() ? 140 : 513;
  const digs = $$('#dB .d');
  const setDigit = n => digs.forEach(d => { const k = +d.dataset.d; d.style.transform = `translateY(${(k - n) * CELL()}px)`; d.style.opacity = k === n ? 1 : 0; });
  setDigit(1);
  const tRow = $('#tRow');
  if (tRow) { const go = () => { const t = docTop(toggle) + 540 - (phone() ? 220 : 0); lenis ? lenis.scrollTo(on ? 0 : t) : scrollTo({ top: on ? 0 : t, behavior: 'smooth' }); };
    tRow.addEventListener('click', go); tRow.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); }
  const darkSel = '[data-chap], .quote, .foot, .spIntro';
  const fixedDark = nav && nav.hasAttribute('data-fixed-dark');
  const steps = $$('.step'), trigs = $$('.trig'), qTexts = $$('.qText'), pr = $('#pricing');
  const tick = () => {
    const vh = innerHeight;
    if (toggle) {
      const tTop = toggle.getBoundingClientRect().top;
      toggle.classList.toggle('ready', tTop < (phone() ? 240 : 200));
      const want = tTop <= -(phone() ? 470 : 496);
      if (want !== on) { on = want; toggle.classList.toggle('on', on); intro.classList.toggle('off', on); }
    }
    // hdr-3 (no bar): the logo turns white while something dark sits behind the header
    if (nav && innerWidth < 1200 && VC('hdr-3')) { let dk = !!(intro && !on && intro.getBoundingClientRect().bottom > 35);
      if (!dk) for (const el of $$(darkSel)) { const r = el.getBoundingClientRect(); if (r.top <= 35 && r.bottom > 35) { dk = true; break; } }
      nav.classList.toggle('onDark', dk); }
    if (nav && innerWidth >= 1200) {
      let overDark = !fixedDark && toggle ? toggle.getBoundingClientRect().top > -484 : false;
      if (!overDark) for (const el of $$(darkSel)) { const r = el.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { overDark = true; break; } }
      nav.classList.toggle('dark', VC('hdr-1') || !overDark);
    }
    if (VC('steps-1')) steps.forEach(s => { const r = s.getBoundingClientRect(); s.classList.toggle('vis', r.top + r.height * 0.5 < vh && r.bottom - r.height * 0.5 > 0); });
    else steps.forEach(s => { const t = s.getBoundingClientRect().top; s.classList.toggle('vis', phone() || (t < vh * 0.93 && t > -200)); });
    let n = 1; trigs.forEach(t => { if (t.getBoundingClientRect().top + t.offsetHeight / 2 < vh * 0.5) n = +t.dataset.to; });
    if (n !== cur) { cur = n; setDigit(n); }
    qTexts.forEach(q => { const r = q.closest('.quote').getBoundingClientRect(); q.classList.toggle('vis', r.top < vh * (phone() ? 0.45 : 0.3) && r.bottom > 0); });
    if (pr && pr.getBoundingClientRect().top < vh * 0.7) pr.classList.add('seen');
  };
  let raf = 0;
  const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; tick(); applyJS(); }); };
  addEventListener('scroll', onScroll, { passive: true });

  // ---------- desktop service cards: pointer-proximity heights with a critically damped spring ----------
  const cards = $$('.card');
  let mx = null, spring = 0, lastT = null; const ch = cards.map(() => ({ x: 560, v: 0 }));
  const cardsFrame = t => {
    const dt = lastT == null ? 0.016 : Math.min(0.05, (t - lastT) / 1000); lastT = t;
    if (phone()) { cards.forEach(c => c.style.height = ''); spring = 0; lastT = null; return; }
    const W = 11.1; let moving = false;
    cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const cx = r.left + r.width / 2; const sameRow = mx && Math.abs(mx.y - (r.top + r.height / 2)) < 320;
      const target = !mx || !sameRow ? 560 : clamp(560 - 0.1875 * Math.abs(mx.x - cx), 440, 560);
      const s = ch[i]; const a = W * W * (target - s.x) - 2 * W * s.v; s.v += a * dt; s.x += s.v * dt;
      if (Math.abs(target - s.x) < 0.05 && Math.abs(s.v) < 0.05) { s.x = target; s.v = 0; } else moving = true;
      c.style.height = s.x.toFixed(2) + 'px'; });
    if (moving) spring = requestAnimationFrame(cardsFrame); else { spring = 0; lastT = null; }
  };
  // svc-2 (Brightedge): a tilted photo follows the cursor over the service rows (it moves only while the mouse moves)
  const flt = $('.svcFloat');
  if (VC('svc-2') && flt && fine) { const fi = $('img', flt); let px = 0, py = 0, fr = 0;
    cards.forEach(c => {
      c.addEventListener('mouseenter', () => { const im = $('img', c); fi.srcset = im.getAttribute('srcset') || ''; fi.sizes = '236px'; fi.src = im.getAttribute('src'); flt.classList.add('on'); });
      c.addEventListener('mouseleave', () => flt.classList.toggle('on', false)); });
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!fr) fr = requestAnimationFrame(() => { fr = 0; flt.style.transform = `translate(${px + 24}px,${py - 88}px) rotate(10deg)`; }); }, { passive: true }); }
  // svc-3 (Agents): the row crossing the middle of the screen lights up and the sticky preview swaps to its photo
  if (VC('svc-3') && cards.length) { const pvs = $$('.svcPrev .pv');
    const io3 = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const i = e.target.dataset.i;
      cards.forEach(c => c.classList.toggle('on', c === e.target)); pvs.forEach(p => p.classList.toggle('on', p.dataset.i === i)); }), { rootMargin: '-50% 0px -50% 0px' });
    cards.forEach(c => io3.observe(c)); cards[0].classList.add('on'); }
  if (cards.length && !SV) {
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = { x: e.clientX, y: e.clientY }; if (!spring) spring = requestAnimationFrame(cardsFrame); }, { passive: true });
    addEventListener('scroll', () => { if (mx && !spring) spring = requestAnimationFrame(cardsFrame); }, { passive: true });
    document.addEventListener('mouseleave', () => { mx = null; if (!spring) spring = requestAnimationFrame(cardsFrame); });
  }

  // ---------- menu ----------
  const menu = $('#menu'), mb = $('.menu-btn');
  if (menu && mb) mb.addEventListener('click', () => { const o = !menu.classList.contains('open'); menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', !o); mb.setAttribute('aria-expanded', o); mb.querySelector('span').textContent = o ? 'Close' : 'Menu'; document.documentElement.style.overflow = o ? 'hidden' : ''; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu && menu.classList.contains('open')) mb.click(); });

  // ---------- FAQ ----------
  $$('.qa button').forEach(b => b.addEventListener('click', () => { const q = b.closest('.qa'); const o = !q.classList.contains('open'); q.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));

  // ---------- pricing Heating / Cooling ----------
  const pt = $('#ptog');
  if (pt) pt.querySelector('button').addEventListener('click', e => { const o = !pt.classList.contains('on'); pt.classList.toggle('on', o); e.currentTarget.setAttribute('aria-checked', o);
    $$('.pcard h3').forEach(h => h.textContent = o ? h.dataset.cool : h.dataset.heat); });

  // ---------- request form: compose a text (phones) or email (computers) ----------
  const f = $('#reqForm');
  if (f) f.addEventListener('submit', e => { e.preventDefault(); const d = new FormData(f), st = f.querySelector('.status');
    if (!d.get('name') || !d.get('phone')) { st.textContent = 'Please add your name and phone number.'; return; }
    const body = `Hi Cisco, this is ${d.get('name')} (${d.get('phone')})${d.get('town') ? ' in ' + d.get('town') : ''}. I need: ${d.getAll('need').join(', ') || 'help'}. ${d.get('msg') || ''}`.trim();
    const touch = matchMedia('(pointer: coarse)').matches;
    location.href = touch ? `sms:${f.dataset.sms}${/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(body)}` : `mailto:${f.dataset.to}?subject=${encodeURIComponent('Service request from ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
    st.textContent = touch ? 'Your text message is ready. Press send in your messages app.' : 'Your email is ready. Press send in your email app.'; });

  // ---------- measure ----------
  let rz = 0; const remeasure = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { setup(); tick(); }); };
  setup(); tick();
  addEventListener('resize', remeasure); addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  let lastH = document.documentElement.scrollHeight;
  new ResizeObserver(() => { const h = document.documentElement.scrollHeight; if (Math.abs(h - lastH) > 2) { lastH = h; remeasure(); } }).observe(document.body);
  // Lenis drives scroll on desktop; keep it ticking only while it moves
  const lr = t => { if (lenis) lenis.raf(t); requestAnimationFrame(lr); };
  addEventListener('load', () => { if (lenis) requestAnimationFrame(lr); });
})();
