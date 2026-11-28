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

  /* SNS アイコン — config.js の URL が空のものは表示しない */
  const ICON = {
    line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 3.9 3.5 7.2 8.3 7.9.3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.5s5.9-3.5 8-5.9c1.4-1.6 2-3.2 2-4.9C22 6.6 17.5 3 12 3zM8.3 13.6H6.4a.5.5 0 0 1-.5-.5V9.3a.5.5 0 0 1 1 0v3.3h1.4a.5.5 0 0 1 0 1zm2-.5a.5.5 0 0 1-1 0V9.3a.5.5 0 0 1 1 0v3.8zm4.6 0a.5.5 0 0 1-.9.3l-1.9-2.6v2.3a.5.5 0 0 1-1 0V9.3a.5.5 0 0 1 .9-.3l1.9 2.6V9.3a.5.5 0 0 1 1 0v3.8zm3.1-2.4a.5.5 0 0 1 0 1h-1.4v.9h1.4a.5.5 0 0 1 0 1h-1.9a.5.5 0 0 1-.5-.5V9.3c0-.3.2-.5.5-.5h1.9a.5.5 0 0 1 0 1h-1.4v.9H18z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3-5.8 3z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v2.9h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
  };
  const SNS = [
    { k: 'line', label: 'LINE', url: SITE.lineUrl },
    { k: 'youtube', label: 'YouTube', url: SITE.youtubeUrl },
    { k: 'facebook', label: 'Facebook', url: SITE.facebookUrl },
    { k: 'instagram', label: 'Instagram', url: SITE.instagramUrl },
  ].filter((x) => x.url);
  const snsHtml = (cls = '') => (SNS.length ? `<ul class="c-sns ${cls}">${SNS.map((x) =>
    `<li><a ${ext(x.url)} class="c-sns__link c-sns__link--${x.k}" aria-label="${x.label}（新しいタブで開きます）">${ICON[x.k]}<span>${x.label}</span></a></li>`).join('')}</ul>` : '');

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
        <a href="tel:${SITE.tel}" class="c-btn c-btn--outline c-btn--block">📞 ${SITE.tel}</a>
        ${snsHtml('c-sns--drawer')}</div>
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
        ${snsHtml('c-sns--footer')}
        <p class="l-footer__copy">© ${SITE.nameEn}. All Rights Reserved.</p>
      </div>
    </footer>
    <button type="button" class="c-fs-open js-fontsize" aria-label="文字の大きさを変える（標準・大・特大）">
      <span class="c-fs-open__icon" aria-hidden="true">あ<b>あ</b></span>文字サイズ<span class="c-fs-open__val js-fontsize-label">標準</span>
    </button>
    <a href="#" class="c-totop js-totop" aria-label="ページ上部へ戻る">↑</a>`);

  // ページ内の <div class="js-sns"></div> に SNS ボタンを表示
  $$('.js-sns').forEach((el) => { el.innerHTML = snsHtml('c-sns--block'); });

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
  const wantContent = !!document.querySelector('[class*="js-fs-"], .js-events, .js-offering, .js-sermon-latest, .js-sermon-list, .js-morning-list');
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

  // 예배 시간표
  //   <div class="js-schedule" data-only="sunday"></div> … 日曜の礼拝だけ（トップページ用）
  //   <div class="js-schedule" data-grouped></div>      … 日曜・平日・早朝に分けてすべて表示（礼拝・集会ページ用）
  const GROUPS = [{ type: 'sunday', label: '💒 毎週 日曜日' }, { type: 'weekday', label: '🙏 平日の祈祷会' }, { type: 'morning', label: '🌅 早朝祈祷会' }];
  const scheduleList = (list, dropSunday) => `<ul class="c-schedule">${list.map((s) => `
      <li class="c-schedule__row">
        <span class="c-schedule__name"><span class="c-tag c-tag--${s.type}">${s.tag}</span>${dropSunday ? s.name.replace(/（日曜）$/, '') : s.name}</span>
        <span class="c-schedule__time">${s.time}〜</span>
      </li>`).join('')}</ul>`;
  $$('.js-schedule').forEach((el) => {
    if (el.dataset.only) {
      el.innerHTML = scheduleList(SCHEDULE.filter((s) => s.type === el.dataset.only), el.dataset.only === 'sunday');
    } else if ('grouped' in el.dataset) {
      el.innerHTML = GROUPS.map((g) => {
        const list = SCHEDULE.filter((s) => s.type === g.type);
        return list.length ? `<h3 class="c-schedule__group">${g.label}</h3>${scheduleList(list, g.type === 'sunday')}` : '';
      }).join('');
    } else {
      el.innerHTML = scheduleList(SCHEDULE);
    }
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

  // 行事予定 <div class="js-events"></div> — 今日以降の予定を近い順に（最大6件）
  R.events = (list) => $$('.js-events').forEach((el) => {
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 日本時間
    const items = (list || []).filter((e) => e.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 6);
    const box = el.closest('.js-events-wrap') || el;
    box.hidden = !items.length;
    el.innerHTML = `<ul class="c-events">${items.map((e) => `
      <li class="c-events__row">
        <span class="c-events__date">${fmtDate(e.date, false)}</span>
        <span class="c-events__body"><b>${esc(e.title)}</b>${e.note ? `<small>${esc(e.note)}</small>` : ''}</span>
      </li>`).join('')}</ul>`;
  });
  R.events(typeof EVENTS !== 'undefined' ? EVENTS : []);
  R.sermons(typeof SERMONS !== 'undefined' ? SERMONS : []);
  R.morning(typeof MORNING_PRAYERS !== 'undefined' ? MORNING_PRAYERS : []);
})();
