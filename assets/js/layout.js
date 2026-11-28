/* ==========================================================================
   layout.js — 공통 레이아웃 렌더링 + 페이지 위젯
   <body data-root="../" data-page="about-staff"> 처럼 지정하면
   헤더·드로어·서브탭·푸터·하단 바가 자동으로 그려집니다. (수정 불필요)
   ========================================================================== */
(() => {
  const body = document.body;
  const ROOT = body.dataset.root || './';
  const PAGE = body.dataset.page || '';
  const IS_FILE = location.protocol === 'file:';
  const VER = (document.querySelector('script[src*="layout.js"]')?.src.match(/v=(\d+)/) || [])[1] || '';

  /* ---------- 앱 내 브라우저 → 기기 기본 브라우저로 열기 ----------
     LINE: URL에 openExternalBrowser=1 을 붙이면 LINE이 Safari/Chrome으로 넘겨 줌
     KakaoTalk: 전용 스킴으로 외부 브라우저 열기 */
  const UA = navigator.userAgent;
  if (/\bLine\//i.test(UA) && !/openExternalBrowser=1/.test(location.search)) {
    const u = new URL(location.href);
    u.searchParams.set('openExternalBrowser', '1');
    location.replace(u.href);
  } else if (/KAKAOTALK/i.test(UA) && !(() => { try { return sessionStorage.getItem('ext-tried'); } catch (e) { return 1; } })()) {
    try { sessionStorage.setItem('ext-tried', '1'); } catch (e) {}
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
  }

  /* ---------- 文字サイズ（ご高齢の方向け）----------
     標準 → 大 → 特大 の3段階。選んだサイズはこの端末に保存され、次回も同じ大きさで表示 */
  const FS = [{ k: '', label: '標準' }, { k: 'l', label: '大' }, { k: 'xl', label: '特大' }];
  const fsGet = () => { try { return localStorage.getItem('font-size') || ''; } catch (e) { return ''; } };
  const fsApply = (k) => {
    if (k) document.documentElement.dataset.fs = k; else delete document.documentElement.dataset.fs;
    try { k ? localStorage.setItem('font-size', k) : localStorage.removeItem('font-size'); } catch (e) {}
    const cur = FS.find((f) => f.k === k) || FS[0];
    document.querySelectorAll('.js-fontsize-label').forEach((el) => { el.textContent = cur.label; });
    document.querySelectorAll('[data-fs-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fsSet === k)));
  };
  if (fsGet()) document.documentElement.dataset.fs = fsGet();

  /* ---------- helpers ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  // 로컬(file://) 미리보기에서는 폴더 링크에 index.html을 붙여 줌
  const url = (path) => ROOT + path + (IS_FILE && path.endsWith('/') ? 'index.html' : '');
  // 外部リンク：http(s) 以外（javascript: など）は無視する
  const ext = (href) => (/^https?:\/\//i.test(href || '') ? `href="${esc(href)}" target="_blank" rel="noopener"` : '');
  const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  const fmtDate = (iso, withYear = true) => {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    const md = `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`;
    return withYear ? `${d.getFullYear()}年${md}` : md;
  };

  const section = NAV.find((n) => n.id === PAGE || (n.children || []).some((c) => c.id === PAGE));
  const isCurrent = (item) => item.id === PAGE || item === section;

  /* ---------- Header / Drawer ---------- */
  const navHtml = NAV.map((item) => {
    const sub = item.children
      ? `<ul class="l-gnav__sub">${item.children
          .map((c) => `<li><a href="${url(c.path)}" class="l-gnav__sublink${c.id === PAGE ? ' is-current' : ''}">${c.label}</a></li>`)
          .join('')}</ul>`
      : '';
    return `<li class="l-gnav__item${item.children ? ' has-sub' : ''}">
      <a href="${url(item.path)}" class="l-gnav__link${isCurrent(item) ? ' is-current' : ''}">${item.label}</a>${sub}</li>`;
  }).join('');

  const drawerHtml = NAV.map((item) => {
    const kids = (item.children || []).slice(1)
      .map((c) => `<li><a href="${url(c.path)}" class="l-drawer__link l-drawer__link--child${c.id === PAGE ? ' is-current' : ''}">${c.label}</a></li>`)
      .join('');
    const self = item.children ? item.children[0].id === PAGE : item.id === PAGE;
    return `<li><a href="${url(item.path)}" class="l-drawer__link${self ? ' is-current' : ''}">${item.label}</a></li>${kids}`;
  }).join('');

  const lineBtn = (cls, label) => (SITE.lineUrl ? `<a ${ext(SITE.lineUrl)} class="c-btn c-btn--line ${cls}">${label}</a>` : '');

  body.insertAdjacentHTML('afterbegin', `
    <a href="#main" class="u-skip">本文へスキップ</a>
    <header class="l-header">
      <div class="l-header__inner">
        <a href="${url('')}${IS_FILE ? 'index.html' : ''}" class="l-header__logo">
          <img src="${ROOT}assets/img/common/logo-header.webp" alt="${SITE.fullName}" width="234" height="44">
        </a>
        <nav class="l-gnav" aria-label="グローバルメニュー"><ul class="l-gnav__list">${navHtml}</ul></nav>
        <button class="l-header__toggle js-drawer-toggle" aria-label="メニューを開く" aria-expanded="false" aria-controls="drawer">
          <span></span><span></span><span></span>
        </button>
      </div>
    </header>
    <div class="l-drawer-overlay js-drawer-close"></div>
    <aside class="l-drawer" id="drawer" aria-label="モバイルメニュー">
      <div class="l-drawer__head">${SITE.name}</div>
      <div class="l-drawer__fs" role="group" aria-label="文字の大きさ"><span>文字の大きさ</span>
        ${FS.map((f) => `<button type="button" data-fs-set="${f.k}" class="l-drawer__fs-btn l-drawer__fs-btn--${f.k || 'm'}">${f.label}</button>`).join('')}</div>
      <ul class="l-drawer__list">${drawerHtml}</ul>
      <div class="l-drawer__foot">${lineBtn('c-btn--block', 'LINE友だち追加・相談')}
        <a href="tel:${SITE.tel}" class="c-btn c-btn--outline c-btn--block">📞 ${SITE.tel}</a></div>
    </aside>`);

  /* ---------- Sub navigation (하위 페이지 탭) ---------- */
  const hero = $('.p-hero');
  if (section && section.children && hero) {
    hero.insertAdjacentHTML('afterend', `
      <nav class="l-subnav" aria-label="${section.label}"><ul class="l-subnav__list">${section.children
        .map((c) => `<li><a href="${url(c.path)}" class="l-subnav__link${c.id === PAGE ? ' is-current' : ''}"${c.id === PAGE ? ' aria-current="page"' : ''}>${c.label}</a></li>`)
        .join('')}</ul></nav>`);
  }

  /* ---------- Footer / Floating bar / Top button ---------- */
  body.insertAdjacentHTML('beforeend', `
    <footer class="l-footer">
      <div class="l-footer__inner">
        <ul class="l-footer__nav">${NAV.map((n) => `<li><a href="${url(n.path)}">${n.label}</a></li>`).join('')}</ul>
        <p class="l-footer__name">${SITE.fullName}</p>
        <p><span class="u-nowrap">${SITE.zip}</span> ${esc(SITE.address).replace(/([^\s区市町村]*\d[\d-]*)$/, '<span class="u-nowrap">$1</span>')}｜<span class="u-nowrap">TEL <a href="tel:${SITE.tel}">${SITE.tel}</a></span></p>
        <p class="l-footer__copy">© ${SITE.nameEn}. All Rights Reserved.</p>
      </div>
    </footer>
    <button type="button" class="c-fs-open js-fontsize" aria-label="文字の大きさを変える（標準・大・特大）">
      <span class="c-fs-open__icon" aria-hidden="true">あ<b>あ</b></span>文字サイズ<span class="c-fs-open__val js-fontsize-label">標準</span>
    </button>
    <nav class="l-floatbar" aria-label="クイックメニュー">
      <a href="${url('access/')}" class="l-floatbar__btn l-floatbar__btn--map"><span>📍</span>アクセス</a>
      ${SITE.lineUrl ? `<a ${ext(SITE.lineUrl)} class="l-floatbar__btn l-floatbar__btn--line"><span>💬</span>LINE相談</a>`
        : `<a href="tel:${SITE.tel}" class="l-floatbar__btn l-floatbar__btn--tel"><span>📞</span>電話</a>`}
      <a ${ext(SITE.youtubeUrl)} class="l-floatbar__btn l-floatbar__btn--yt"><span>▶</span>礼拝中継</a>
    </nav>
    <a href="#" class="c-totop js-totop" aria-label="ページ上部へ戻る">↑</a>`);

  /* ---------- 공통 정보 바인딩 ----------
     <span data-site="tel"></span>        → 텍스트 삽입
     <a data-site-href="tel">             → 링크 삽입 (tel/line/youtube/map)
     LINE URL이 비어 있으면 data-site-href="line" 요소는 숨김 */
  $$('[data-site]').forEach((el) => { el.textContent = SITE[el.dataset.site] ?? ''; });
  // 住所・電話番号が「3-33-/1」「092-/562」のように途中で改行されないように
  $$('[data-site="address"]').forEach((el) => { el.innerHTML = esc(SITE.address).replace(/([^\s区市町村]*\d[\d-]*)$/, '<span class="u-nowrap">$1</span>'); });
  $$('[data-site="tel"], [data-site="telPastor"], [data-site="zip"]').forEach((el) => el.classList.add('u-nowrap'));
  const HREF = { tel: `tel:${SITE.tel}`, telPastor: `tel:${SITE.telPastor}`, line: SITE.lineUrl, youtube: SITE.youtubeUrl, map: SITE.mapUrl };
  $$('[data-site-href]').forEach((el) => {
    const href = HREF[el.dataset.siteHref];
    if (!href) { el.hidden = true; return; }
    el.href = href;
    if (!href.startsWith('tel:')) { el.target = '_blank'; el.rel = 'noopener'; }
  });
  $$('[data-site-src="mapEmbed"]').forEach((el) => { el.src = SITE.mapEmbed; });
  if (IS_FILE) $$('a[href$="/"]:not([href^="http"])').forEach((a) => { a.href = a.getAttribute('href') + 'index.html'; });

  /* ---------- 이미지 대체 (사진 미등록 시 기본 실루엣) ---------- */
  $$('img[data-fallback]').forEach((img) => {
    const swap = () => { img.onerror = null; img.src = ROOT + 'assets/img/common/placeholder-person.webp'; };
    img.onerror = swap;
    if (img.complete && img.naturalWidth === 0) swap();
  });

  /* ---------- Drawer / Top 버튼 동작 ---------- */
  const toggle = $('.js-drawer-toggle');
  const setDrawer = (open) => {
    body.classList.toggle('is-drawer-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  };
  toggle.addEventListener('click', () => setDrawer(!body.classList.contains('is-drawer-open')));
  $$('.js-drawer-close, .l-drawer a').forEach((el) => el.addEventListener('click', () => setDrawer(false)));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && setDrawer(false));

  // 文字サイズ：ヘッダーのボタンは押すたびに 標準→大→特大→標準、メニュー内は直接選択
  $$('.js-fontsize').forEach((b) => b.addEventListener('click', () => {
    const i = FS.findIndex((f) => f.k === fsGet());
    fsApply(FS[(i + 1) % FS.length].k);
  }));
  $$('[data-fs-set]').forEach((b) => b.addEventListener('click', () => fsApply(b.dataset.fsSet)));
  fsApply(fsGet());

  const totop = $('.js-totop');
  window.addEventListener('scroll', () => totop.classList.toggle('is-show', scrollY > 400), { passive: true });

  /* ---------- Firebase 연동 (의견 위젯 · 관리 화면에서 올린 콘텐츠) ----------
     - FEEDBACK.enabled        → 의견 버튼 (feedback.js)
     - .js-fs-* / 설교 / 헌금 컨테이너가 있음 → 관리 화면 데이터로 갱신 (content.js) */
  const load = (src) => new Promise((ok) => {
    const s = document.createElement('script');
    s.src = ROOT + src + '?v=' + VER; s.onload = ok; s.onerror = ok;
    document.body.append(s);
  });
  const wantFeedback = typeof FEEDBACK !== 'undefined' && FEEDBACK.enabled;
  const wantContent = !!document.querySelector('[class*="js-fs-"], .js-offering, .js-sermon-latest, .js-sermon-list, .js-morning-list');
  if (wantFeedback || wantContent) {
    if (wantFeedback) document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${ROOT}assets/css/feedback.css?v=${VER}">`);
    load('assets/js/firebase.js').then(() => {
      if (wantContent) load('assets/js/content.js');
      if (wantFeedback) load('assets/js/feedback.js');
    });
  }

  /* ==========================================================================
     페이지 위젯 — 해당 컨테이너가 있는 페이지에서만 실행
     ========================================================================== */

  // 예배 시간표 <div class="js-schedule"></div>
  $$('.js-schedule').forEach((el) => {
    el.innerHTML = `<ul class="c-schedule">${SCHEDULE.map((s) => `
      <li class="c-schedule__row">
        <span class="c-schedule__name"><span class="c-tag c-tag--${s.type}">${s.tag}</span>${s.name}</span>
        <span class="c-schedule__time">${s.time}〜</span>
      </li>`).join('')}</ul>`;
  });

  /* 아래 위젯은 먼저 config.js / weekly.js 값으로 그리고,
     관리 화면에서 등록한 데이터가 있으면 content.js 가 같은 함수로 다시 그립니다. */
  const R = window.SITE_RENDER = {};

  // 헌금 계좌 안내 <div class="js-offering"></div>
  R.offering = (o) => $$('.js-offering').forEach((el) => {
    if (!o || !o.accounts || !o.accounts.length) { el.hidden = true; return; }
    el.hidden = false;
    // 準備中（draft）の間は口座番号を出さない — 仮の番号への誤送金を防ぐため
    if (o.draft) {
      el.innerHTML = `<p class="c-account__pending">口座のご案内は準備中です。お振込みをご希望の方は、教会受付または LINE でお問い合わせください。</p>`;
      return;
    }
    el.innerHTML = `
      <div class="c-grid">${o.accounts.map((a) => `
        <dl class="c-account">
          <dt class="c-account__label">${esc(a.label)}</dt>
          <dd><span>金融機関</span>${esc(a.bank)}</dd>
          <dd><span>支店</span>${esc(a.branch)}</dd>
          <dd><span>${esc(a.type)}</span><b class="c-account__num">${esc(a.number)}</b>
            <button type="button" class="c-account__copy" data-copy="${esc(a.number)}">コピー</button></dd>
          <dd><span>口座名義</span>${esc(a.holder)}</dd>
        </dl>`).join('')}</div>
      ${o.note ? `<p class="c-account__note">${esc(o.note)}</p>` : ''}`;
    el.onclick = async (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'コピーしました'; }
      catch (err) { b.textContent = '長押しでコピー'; }
      setTimeout(() => { b.textContent = 'コピー'; }, 2000);
    };
  });

  // 자료 버튼 묶음
  const chips = (s, compact) => `<div class="c-chips">
      <a ${ext(s.youtube || SITE.youtubeUrl)} class="c-chip c-chip--yt">▶ ${compact ? '視聴' : 'YouTube 視聴'}</a>
      ${s.slides ? `<a ${ext(s.slides)} class="c-chip c-chip--slides">📊 ${compact ? 'PPT' : 'スライド (PPT)'}</a>` : ''}
      ${s.bulletin ? `<a ${ext(s.bulletin)} class="c-chip c-chip--pdf">📄 ${compact ? '週報' : '週報 (PDF)'}</a>` : ''}
    </div>`;

  // 설교 <div class="js-sermon-latest"></div> <div class="js-sermon-list" data-limit="10"></div>
  R.sermons = (list = []) => {
    const latest = list[0];
    $$('.js-sermon-latest').forEach((el) => {
      if (!latest) return;
      el.innerHTML = `<article class="c-sermon-latest">
        <p class="c-sermon-latest__label">✨ 最新の礼拝メッセージ</p>
        <div class="c-sermon-latest__body">
          <p class="c-sermon__meta">${fmtDate(latest.date)}｜${esc(latest.speaker)}</p>
          <h3 class="c-sermon-latest__title">『${esc(latest.title)}』</h3>
          <p class="c-sermon__bible">📖 ${esc(latest.bible)}</p>
          ${chips(latest)}
        </div></article>`;
    });
    $$('.js-sermon-list').forEach((el) => {
      const rest = list.slice(1, 1 + Number(el.dataset.limit || 99));
      el.innerHTML = rest.length ? `<ul class="c-sermon-list">${rest.map((s) => `
        <li class="c-sermon">
          <div class="c-sermon__head">
            <div><p class="c-sermon__meta">${fmtDate(s.date)}｜📖 ${esc(s.bible)}</p>
            <h4 class="c-sermon__title">『${esc(s.title)}』</h4></div>
            <span class="c-sermon__speaker">${esc(s.speaker)}</span>
          </div>${chips(s, true)}
        </li>`).join('')}</ul>` : '';
    });
  };

  // 새벽기도회 <ul class="js-morning-list"></ul>
  R.morning = (list = []) => $$('.js-morning-list').forEach((el) => {
    el.innerHTML = list.map((m) => `
      <li class="c-linklist__item"><span class="c-linklist__date">${fmtDate(m.date, false)}</span><span>${esc(m.bible)}</span></li>`).join('');
  });

  R.offering(typeof OFFERING !== 'undefined' ? OFFERING : null);
  R.sermons(typeof SERMONS !== 'undefined' ? SERMONS : []);
  R.morning(typeof MORNING_PRAYERS !== 'undefined' ? MORNING_PRAYERS : []);
})();
