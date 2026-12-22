/* ============================================================
   호치민가라오케이실장.com — interactions
   ============================================================ */
(function () {
  'use strict';

  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isFile = location.protocol === 'file:';

  /* ---------- year ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- toast ---------- */
  var toast = $('#toast');
  var toastTimer = null;
  function showToast(html) {
    if (!toast) return;
    toast.innerHTML = html;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-show'); }, 3600);
  }

  /* ---------- progress + header + to-top ---------- */
  var progress = $('#progress');
  var header = $('#header');
  var toTop = $('#toTop');

  /* 스크롤마다 scrollHeight를 다시 읽으면 강제 레이아웃이 걸리므로 값을 캐시한다.
     문서 높이 측정(scrollHeight)은 그 자체로 전체 레이아웃을 강제하므로,
     첫 화면 로딩 중에는 절대 읽지 않고 사용자가 실제로 스크롤한 뒤에만 잰다. */
  var scrollMax = 0;
  var measured = false;
  function measureScrollMax() {
    scrollMax = document.documentElement.scrollHeight - window.innerHeight;
    measured = true;
  }
  function onScroll() {
    if (!measured) measureScrollMax();
    var y = window.scrollY || document.documentElement.scrollTop;
    var h = scrollMax;
    if (progress) progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    if (header) header.classList.toggle('is-stuck', y > 12);
    if (toTop) toTop.classList.toggle('is-show', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { if (measured) measureScrollMax(); onScroll(); }, { passive: true });
  /* 스크롤을 시작한 뒤 늦게 로드된 이미지·폰트로 문서 높이가 바뀔 수 있어 몇 번 다시 잰다.
     스크롤 전에는 재지 않아 로딩 구간에 강제 레이아웃이 생기지 않는다. */
  window.addEventListener('load', function () {
    setTimeout(function () { if (measured) measureScrollMax(); }, 1500);
    setTimeout(function () { if (measured) measureScrollMax(); }, 4000);
  });

  /* ---------- hero room slideshow ---------- */
  (function () {
    var slides = $$('.hero-slide');
    if (slides.length < 2) return;

    var bar = $('#heroCar');
    var dotsWrap = $('#heroDots');
    if (dotsWrap && !dotsWrap.children.length) {
      slides.forEach(function (sl, k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hc-dot' + (k === 0 ? ' is-on' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', k === 0 ? 'true' : 'false');
        b.setAttribute('aria-label', (k + 1) + '번 사진 · ' + (sl.getAttribute('data-label') || ''));
        dotsWrap.appendChild(b);
      });
    }
    var labelNo = bar ? $('.hc-no', bar) : null;
    var labelTxt = bar ? $('.hc-txt', bar) : null;
    var prevBtn = $('#heroPrev');
    var nextBtn = $('#heroNext');
    var dots = dotsWrap ? $$('.hc-dot', dotsWrap) : [];
    var idx = 0;
    var timer = null;
    var booted = false;

    function show(n, userAction) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (sl, k) {
        var on = k === idx;
        sl.classList.toggle('is-active', on);
        if (on) {
          var img = sl.querySelector('img');
          if (img) {
            if (img.getAttribute('data-src')) {
              img.src = img.getAttribute('data-src');
              if (img.getAttribute('data-srcset')) img.srcset = img.getAttribute('data-srcset');
              img.removeAttribute('data-src');
              img.removeAttribute('data-srcset');
            }
            if (booted) { img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; }
          }
        }
      });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-on', k === idx);
        d.setAttribute('aria-selected', k === idx ? 'true' : 'false');
      });
      var cur = slides[idx];
      if (labelNo) labelNo.textContent = cur.getAttribute('data-no') || '';
      if (labelTxt) labelTxt.textContent = cur.getAttribute('data-label') || '';
      if (booted) warm(idx + 1);
      if (userAction) restart();
    }
    function next() { show(idx + 1, true); }
    function prev() { show(idx - 1, true); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      if (reduceMotion) return;
      stop();
      timer = setInterval(function () { show(idx + 1); }, 3200);
    }
    function restart() { stop(); start(); }

    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () { show(k, true); });
    });

    /* 첫 화면 이후 다음 슬라이드만 미리 받아 둔다 (나머지는 넘길 때 로드) */
    function warm(k) {
      var sl = slides[(k + slides.length) % slides.length];
      var im = sl && sl.querySelector('img');
      if (!im || !im.getAttribute('data-src')) return;
      var pre = new Image();
      if (im.getAttribute('data-srcset')) pre.srcset = im.getAttribute('data-srcset');
      pre.src = im.getAttribute('data-src');
    }
    window.addEventListener('load', function () {
      var warmNext = function () { setTimeout(function () { warm(1); }, 600); };
      if ('requestIdleCallback' in window) requestIdleCallback(warmNext, { timeout: 5000 });
      else setTimeout(warmNext, 4000);
    });

    var hero = $('.hero');
    if (hero) {
      hero.addEventListener('mouseenter', stop);
      hero.addEventListener('mouseleave', start);
      hero.addEventListener('focusin', stop);
      hero.addEventListener('focusout', start);
      hero.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      });
      var touchX = null;
      hero.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
      hero.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 45) { if (dx < 0) { next(); } else { prev(); } }
        touchX = null;
      }, { passive: true });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });

    show(0);

    /* 첫 화면 로딩이 끝난 뒤 유휴 시점에 캐러셀 시작 — 로딩 중 메인스레드 경합과
       다음 슬라이드(수백 KB) 선다운로드를 뒤로 미룬다. */
    function beginCarousel() {
      if (reduceMotion || document.hidden) return;
      booted = true;
      warm(idx + 1);
      start();
    }
    function startWhenIdle() {
      var go = function () { setTimeout(beginCarousel, 3000); };
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 6000 });
      else setTimeout(go, 3500);
    }
    if (document.readyState === 'complete') startWhenIdle();
    else window.addEventListener('load', startWhenIdle, { once: true });
  })();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- mobile nav ---------- */
  var navToggle = $('#navToggle');
  var mobileNav = $('#mobileNav');

  function setMenu(open) {
    if (!mobileNav || !navToggle) return;
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', open ? 'false' : 'true');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.classList.toggle('nav-open', open);
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(!mobileNav.classList.contains('is-open'));
    });
    $$('a', mobileNav).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------- reveal ---------- */
  var revealItems = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- nav highlight ---------- */
  var navLinks = $$('.nav a[href^="#"]');
  var navMap = navLinks.map(function (link) { return document.querySelector(link.getAttribute('href')); });
  if ('IntersectionObserver' in window && navLinks.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) { link.classList.remove('is-current'); });
        var i = navMap.indexOf(entry.target);
        if (i > -1) navLinks[i].classList.add('is-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navMap.forEach(function (sec) { if (sec) navObserver.observe(sec); });
  }

  /* ---------- copy ---------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  $$('[data-copy]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      var text = el.getAttribute('data-copy');
      if (!text) return;
      if (el.tagName === 'A') e.preventDefault();
      copyText(text).then(function (ok) {
        if (!ok) { showToast('복사가 되지 않았습니다. <b>' + text + '</b> 를 직접 입력해 주세요.'); return; }
        if (/[A-Za-z]/.test(text)) {
          showToast('카카오톡 ID <b>' + text + '</b> 복사 완료 — 카카오톡에서 검색해 주세요.');
        } else {
          showToast('<b>' + text + '</b> 복사 완료');
        }
      });
    });
  });

  /* ---------- kakao talk : copy ID → launch app → VIP guide ---------- */
  var kkModal = $('#kakaoModal');
  var kkLaunch = $('#kakaoLaunch');
  var kkLastFocus = null;
  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua);
  var isMobile = isAndroid || isIOS;
  var KAKAO_SCHEME = 'kakaotalk://launch';
  var KAKAO_INTENT = 'intent:#Intent;package=com.kakao.talk;action=android.intent.action.VIEW;end;';

  function kakaoHref() { return isAndroid ? KAKAO_INTENT : KAKAO_SCHEME; }

  function openKakaoModal() {
    if (!kkModal) return;
    kkLastFocus = document.activeElement;
    if (kkLaunch) kkLaunch.setAttribute('href', kakaoHref());
    kkModal.classList.add('is-open');
    kkModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nav-open');
    var x = $('#kakaoClose');
    if (x) x.focus({ preventScroll: true });
  }
  function closeKakaoModal() {
    if (!kkModal) return;
    kkModal.classList.remove('is-open');
    kkModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');
    if (kkLastFocus && kkLastFocus.focus) kkLastFocus.focus({ preventScroll: true });
  }
  function launchKakaoApp() {
    if (!isMobile) return;
    try { window.location.href = kakaoHref(); } catch (err) { /* app not installed */ }
  }
  /* 정적·동적(가이드 모달) 카톡 버튼을 한 번에 처리하는 위임 핸들러 */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-kakao]') : null;
    if (!el) return;
    e.preventDefault();
    copyText('KTVLEE').then(function (ok) {
      openKakaoModal();
      if (!ok) showToast('복사가 되지 않았습니다. <b>KTVLEE</b>를 직접 입력해 주세요.');
      if (isMobile) setTimeout(launchKakaoApp, 280);
    });
  });
  if (kkModal) {
    $$('[data-close-kakao]', kkModal).forEach(function (el) {
      el.addEventListener('click', closeKakaoModal);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && kkModal.classList.contains('is-open')) closeKakaoModal();
    });
  }

  /* ---------- guide tabs ---------- */
  var tabs = $$('.tab');
  var panels = $$('.panel');
  function selectTab(index, focus) {
    tabs.forEach(function (tab, i) {
      var on = i === index;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (panels[i]) {
        panels[i].classList.toggle('is-active', on);
        if (on) panels[i].removeAttribute('hidden');
        else panels[i].setAttribute('hidden', '');
      }
    });
    if (focus && tabs[index]) tabs[index].focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(i, false); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- archive filter / search / pagination ---------- */
  var grid = $('#archiveGrid');
  if (grid) {
    var cards = $$('.post-card', grid);
    var chips = $$('.chip');
    var searchInput = $('#archiveSearch');
    var countEl = $('#archiveCount');
    var moreBtn = $('#archiveMore');
    var moreCountEl = $('#archiveMoreCount');
    var emptyEl = $('#archiveEmpty');
    var PAGE = 12;
    var state = { cat: 'all', q: '', shown: PAGE };

    function normalize(s) {
      return (s || '').toLowerCase().replace(/\s+/g, '');
    }

    function render() {
      var q = normalize(state.q);
      var matched = cards.filter(function (card) {
        var catOk = state.cat === 'all' || card.getAttribute('data-cat') === state.cat;
        if (!catOk) return false;
        if (!q) return true;
        var hay = normalize(card.getAttribute('data-search') || card.textContent);
        return hay.indexOf(q) > -1;
      });

      cards.forEach(function (card) { card.hidden = true; });
      matched.slice(0, state.shown).forEach(function (card) { card.hidden = false; });

      var shownNow = Math.min(state.shown, matched.length);
      if (countEl) {
        if (!matched.length) countEl.textContent = '0편';
        else if (matched.length <= state.shown) countEl.textContent = matched.length + '편 전체 표시';
        else countEl.textContent = matched.length + '편 중 ' + shownNow + '편 표시';
      }
      if (emptyEl) emptyEl.hidden = matched.length !== 0;
      if (moreBtn) {
        var rest = matched.length - shownNow;
        moreBtn.hidden = rest <= 0;
        if (moreCountEl) moreCountEl.textContent = '(' + (rest > 0 ? rest : 0) + ')';
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        state.cat = chip.getAttribute('data-cat');
        state.shown = PAGE;
        render();
      });
    });

    if (searchInput) {
      var t = null;
      searchInput.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          state.q = searchInput.value.trim();
          state.shown = PAGE;
          render();
        }, 140);
      });
    }

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        state.shown += PAGE;
        render();
      });
    }

    /* 첫 렌더(카드 65개 hidden 토글)는 파싱이 끝난 직후가 아니라 유휴 시점으로 미룬다. */
    if ('requestIdleCallback' in window) requestIdleCallback(render, { timeout: 1500 });
    else setTimeout(render, 300);
  }

  /* ---------- lightbox ---------- */
  var lightbox = $('#lightbox');
  var lightboxImg = $('#lightboxImg');
  var lightboxCaption = $('#lightboxCaption');
  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    if (lightboxCaption) lightboxCaption.textContent = caption || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nav-open');
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');
    setTimeout(function () { if (lightboxImg) lightboxImg.src = ''; }, 300);
  }
  $$('[data-lightbox]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openLightbox(btn.getAttribute('data-lightbox'), btn.getAttribute('data-caption'));
    });
  });
  if (lightbox) {
    var lbClose = $('#lightboxClose');
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    $$('[data-close-lightbox]', lightbox).forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
  }

  /* ---------- video modal ---------- */
  var videoModal = $('#videoModal');
  var videoFrame = $('#videoFrame');
  var videoTitle = $('#videoModalTitle');
  var videoYt = $('#videoYoutubeLink');
  var lastFocused = null;

  function openVideo(id, title) {
    lastFocused = document.activeElement;
    if (videoTitle) videoTitle.textContent = title || '영상';
    if (videoYt) videoYt.href = 'https://www.youtube.com/watch?v=' + id;
    if (isFile) {
      window.open('https://www.youtube.com/watch?v=' + id, '_blank', 'noopener');
      showToast('로컬 미리보기에서는 유튜브 새 창으로 열립니다.');
      return;
    }
    if (videoFrame) {
      videoFrame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
        '?autoplay=1&rel=0&modestbranding=1" title="' + (title || '영상').replace(/"/g, '') +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>';
    }
    if (videoModal) {
      videoModal.classList.add('is-open');
      videoModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('nav-open');
    }
    var closeBtn = $('#videoClose');
    if (closeBtn) closeBtn.focus();
  }
  function closeVideo() {
    if (!videoModal) return;
    videoModal.classList.remove('is-open');
    videoModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');
    if (videoFrame) setTimeout(function () { videoFrame.innerHTML = ''; }, 250);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }
  $$('[data-video]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openVideo(btn.getAttribute('data-video'), btn.getAttribute('data-title'));
    });
  });
  if (videoModal) {
    var vClose = $('#videoClose');
    if (vClose) vClose.addEventListener('click', closeVideo);
    $$('[data-close-video]', videoModal).forEach(function (el) {
      el.addEventListener('click', closeVideo);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (lightbox && lightbox.classList.contains('is-open')) { closeLightbox(); return; }
    if (videoModal && videoModal.classList.contains('is-open')) { closeVideo(); }
  });

  /* ---------- smooth anchor for data-copy anchors (already prevented) ---------- */
  $$('a[href^="#"]').forEach(function (link) {
    if (link.hasAttribute('data-copy') || link.hasAttribute('data-kakao')) return;
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (id === '#' || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      var top = target.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });
})();

/* ============================================================
   호치민 토탈 가이드 9 — 카드 → 상세 모달
   ============================================================ */
(function () {
  var modal = document.getElementById('guideModal');
  if (!modal) return;
  var shell = modal.querySelector('.gd-shell');
  var scroll = document.getElementById('gdScroll');
  var img = document.getElementById('gdImg');
  var kicker = document.getElementById('gdKicker');
  var title = document.getElementById('gdTitle');
  var lead = document.getElementById('gdLead');
  var content = document.getElementById('gdContent');
  var closeBtn = document.getElementById('gdClose');
  var lastFocus = null;

  var CTA =
    '<div class="gd-cta">' +
      '<a class="btn btn-line" href="#contact" data-kakao data-gd-contact><svg class="ic"><use href="#i-kakao"></use></svg> 카카오톡 KTVLEE</a>' +
      '<a class="btn btn-line" href="https://t.me/KTVLEE" target="_blank" rel="noopener"><svg class="ic"><use href="#i-telegram"></use></svg> 텔레그램 KTVLEE</a>' +
      '<a class="btn btn-line" href="tel:+84931055185"><svg class="ic"><use href="#i-phone"></use></svg> 베트남 093 105 5185</a>' +
      '<a class="btn btn-line" href="tel:+821095161122"><svg class="ic"><use href="#i-phone"></use></svg> 한국 010-9516-1122</a>' +
    '</div>' +
    '<p class="gd-note">표기 가격과 운영시간은 2026년 12월 2일 확인 기준입니다. 현장 사정으로 바뀔 수 있으니 예약 전에 카카오톡 KTVLEE · 텔레그램 KTVLEE · 베트남 093 105 5185 · 한국 010-9516-1122로 그날 기준을 확인해 드립니다.</p>';

  function openGuide(key) {
    var doc = document.getElementById('doc-' + key);
    if (!doc) return;
    lastFocus = document.activeElement;
    img.src = doc.getAttribute('data-img') || '';
    img.alt = doc.getAttribute('data-alt') || '';
    kicker.textContent = doc.getAttribute('data-kicker') || '';
    title.textContent = doc.getAttribute('data-title') || '';
    lead.textContent = doc.getAttribute('data-lead') || '';
    content.innerHTML = doc.innerHTML + CTA;
    scroll.scrollTop = 0;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeGuide() {
    if (!modal.classList.contains('is-open')) return;
    closeLight();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---- 실사 갤러리 라이트박스 ---- */
  var light = document.getElementById('gdLight');
  var lightImg = document.getElementById('gdLightImg');
  var lightCap = document.getElementById('gdLightCap');
  var lightClose = document.getElementById('gdLightClose');
  var lightFocus = null;

  function openLight(fig) {
    if (!light || !lightImg) return;
    var src = fig.getAttribute('data-full');
    var img = fig.querySelector('img');
    if (!src) return;
    lightFocus = document.activeElement;
    lightImg.src = src;
    lightImg.alt = img ? img.alt : '';
    lightCap.textContent = fig.getAttribute('data-cap') || (img ? img.alt : '');
    light.classList.add('is-open');
    light.setAttribute('aria-hidden', 'false');
    if (lightClose) lightClose.focus({ preventScroll: true });
  }

  function closeLight() {
    if (!light || !light.classList.contains('is-open')) return;
    light.classList.remove('is-open');
    light.setAttribute('aria-hidden', 'true');
    lightImg.removeAttribute('src');
    if (lightFocus && lightFocus.focus) lightFocus.focus({ preventScroll: true });
  }

  if (lightClose) lightClose.addEventListener('click', closeLight);
  if (light) {
    light.addEventListener('click', function (e) {
      if (e.target === light || e.target.classList.contains('ic')) closeLight();
    });
  }

  document.querySelectorAll('[data-guide]').forEach(function (card) {
    card.addEventListener('click', function () {
      openGuide(card.getAttribute('data-guide'));
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeGuide);
  modal.querySelectorAll('[data-guide-close]').forEach(function (el) {
    el.addEventListener('click', closeGuide);
  });
  modal.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('[data-gd-contact]')) closeGuide();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (light && light.classList.contains('is-open')) { closeLight(); return; }
    if (modal.classList.contains('is-open')) closeGuide();
  });

  content.addEventListener('click', function (e) {
    var fig = e.target.closest && e.target.closest('.gg');
    if (fig) { e.preventDefault(); openLight(fig); }
  });
  content.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    var fig = e.target.closest && e.target.closest('.gg');
    if (fig) { e.preventDefault(); openLight(fig); }
  });
})();

/* ============================================================
   GA4 문의 버튼 클릭 계측 (contact_click) — 4개 페이지 공통
   ============================================================ */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var method = '';
    if (el.hasAttribute('data-kakao')) {
      method = 'kakao';
    } else if (el.id === 'kakaoLaunch' || /^kakaotalk:/i.test(href)) {
      method = 'kakao_app';
    } else if (/^https?:\/\/(?:t\.me|telegram\.me)\//i.test(href)) {
      method = 'telegram';
    } else if (/^tel:/i.test(href)) {
      var num = href.replace(/[^0-9+]/g, '');
      if (num.indexOf('+84') === 0) method = 'phone_vn';
      else if (num.indexOf('+82') === 0) method = 'phone_kr';
      else method = 'phone';
    } else if (el.hasAttribute('data-copy')) {
      method = 'copy';
    }
    if (!method) return;
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'contact_click', {
        method: method,
        link_url: href || (method === 'kakao' ? 'kakao:KTVLEE' : location.href),
        page_path: location.pathname
      });
    }
  });
})();
