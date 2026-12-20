(function () {
  'use strict';

  const DATA = window.RED_BADGE_DATA;
  if (!DATA || !Array.isArray(DATA.pages)) {
    document.body.textContent = '無法載入標註資料 (data/bundle.js)。';
    return;
  }

  const CHAPTER_SUMMARIES = {
    43: {
      chapter: 5,
      chain: 'Wait → 1st attack → H fights blindly (part of reg.) → Rebels retreat → Nature = calm ≠ war chaos',
      focus: 'T: Courage (instinct ≠ glory) | T: Nat (indifferent sky/sun)',
    },
    51: {
      chapter: 6,
      chain: 'Relief → 2nd wave ("red dragon") → Panic → H flees (self-pres.) → Reg. WINS w/o H → H = bitter',
      focus: 'T: Self-pres > Courage | Irony: victory ↑ H\'s guilt',
    },
    56: {
      chapter: 7,
      chain: 'H flees → woods → Squirrel runs (= justifies self) → "Chapel" trees → Corpse + ants → Flees in terror',
      focus: 'T: Nat ≠ sympathetic (indifferent/dangerous) | Realism: deflating',
    },
    62: {
      chapter: 8,
      chain: 'Battle roar → H drawn back ("war machine") → Joins wounded stream → Meets tattered soldier → Shamed (no wound)',
      focus: 'M: Red (blood + envy of wounds) | Realism: detail (verisimilitude)',
    },
    68: {
      chapter: 9,
      chain: 'H envies "red badge" → Finds dying Jim → Spectral march + fears wheels → Grotesque death dance → Sun = "wafer"',
      focus: 'M: Red (badge / wafer sun) | T: Nat (indifferent sky) | Realism: deflating',
    },
    73: {
      chapter: 10,
      chain: 'TM rambles ("Nary die") → Probes H\'s wound → H snaps + abandons delirious TM in field → Guilt ↑ ("crime" exposed)',
      focus: 'T: Self-pres > Empathy | Realism: complex char./guilt + vernacular',
    },
    80: {
      chapter: 11,
      chain: 'Column marches ("serpent") → H daydreams heroism ≠ hunger/no rifle → Wishes Union LOSES → Fears ridicule ("slang phrase")',
      focus: 'Realism: complex char./guilt (ego/rationalization) | T: Manliness',
    },
    87: {
      chapter: 12,
      chain: 'Union stampedes → H grabs runner → Rifle butt smashes H\'s head (= ironic "red badge") → Cheery soldier guides H to 304th',
      focus: 'Irony: coward\'s wound = "red badge" | M: Red (blood) | T: Courage (unearned)',
    },
  };

  const DEFAULT_COLORS = {
    pers_anthro: '#d97706',
    theme: '#2563eb',
    motif: '#059669',
    realism: '#db2777',
  };

  const STORAGE_KEYS = {
    done: 'rbc_done_pages_v1',
    colors: 'rbc_custom_colors_v1',
    theme: 'rbc_theme_pref_v1',
    page: 'rbc_last_page_v1',
    tier: 'rbc_tier_v1',
  };

  const state = {
    currentPage: loadInitialPage(),
    tier: localStorage.getItem(STORAGE_KEYS.tier) || 'all',
    activeCat: 'all',
    showVocab: true,
    donePages: loadJson(STORAGE_KEYS.done, []),
    colors: { ...DEFAULT_COLORS, ...loadJson(STORAGE_KEYS.colors, {}) },
    themePref: localStorage.getItem(STORAGE_KEYS.theme) || 'auto',
    highlightParaId: null,
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function parseHashPage() {
    const m = window.location.hash.match(/^#p=(\d+)$/);
    if (!m) return null;
    const num = Number(m[1]);
    return DATA.pages.some((p) => p.page === num) ? num : null;
  }

  function loadInitialPage() {
    const fromHash = parseHashPage();
    if (fromHash !== null) return fromHash;
    const saved = Number(localStorage.getItem(STORAGE_KEYS.page));
    if (DATA.pages.some((p) => p.page === saved)) return saved;
    return DATA.pages[0].page;
  }

  // Elements
  const pageStrip = document.getElementById('pageStrip');
  const spreadBody = document.getElementById('spreadBody');
  const leftHighlightsCol = document.getElementById('leftHighlightsCol');
  const centerProseCol = document.getElementById('centerProseCol');
  const rightPlotCol = document.getElementById('rightPlotCol');
  const chapterSummaryEl = document.getElementById('chapterSummary');
  const vocabFootnote = document.getElementById('vocabFootnote');

  const sheetChapterHeader = document.getElementById('sheetChapterHeader');
  const sheetTitle = document.getElementById('sheetTitle');
  const sheetEndAnchor = document.getElementById('sheetEndAnchor');
  const currentPageLabel = document.getElementById('currentPageLabel');
  const donePageBtn = document.getElementById('donePageBtn');
  const progressBadge = document.getElementById('progressBadge');
  const footerStats = document.getElementById('footerStats');

  const modeCoreBtn = document.getElementById('modeCoreBtn');
  const modeFullBtn = document.getElementById('modeFullBtn');
  const vocabToggleBtn = document.getElementById('vocabToggleBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const toastEl = document.getElementById('toast');

  const colorsDialog = document.getElementById('colorsDialog');
  const rubricDialog = document.getElementById('rubricDialog');
  const pickPers = document.getElementById('pickPers');
  const pickTheme = document.getElementById('pickTheme');
  const pickMotif = document.getElementById('pickMotif');
  const pickRealism = document.getElementById('pickRealism');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 1800);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(`已複製：${label}`)).catch(() => showToast(label));
    } else {
      showToast(label);
    }
  }

  function applyCustomColors() {
    const root = document.documentElement;
    root.style.setProperty('--cat-pers', state.colors.pers_anthro);
    root.style.setProperty('--cat-theme', state.colors.theme);
    root.style.setProperty('--cat-motif', state.colors.motif);
    root.style.setProperty('--cat-realism', state.colors.realism);
    pickPers.value = state.colors.pers_anthro;
    pickTheme.value = state.colors.theme;
    pickMotif.value = state.colors.motif;
    pickRealism.value = state.colors.realism;
  }

  function applyThemePref() {
    const root = document.documentElement;
    if (state.themePref === 'light') {
      root.setAttribute('data-theme', 'light');
      themeToggleBtn.textContent = '主題: 淺色';
    } else if (state.themePref === 'dark') {
      root.setAttribute('data-theme', 'dark');
      themeToggleBtn.textContent = '主題: 深色';
    } else {
      root.removeAttribute('data-theme');
      themeToggleBtn.textContent = '主題: 自動';
    }
  }

  // Fallback for browsers without <dialog closedby="any"> (e.g. Safari)
  function attachDialogLightDismissFallback(dialog) {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInside) dialog.close();
      });
    }
  }
  attachDialogLightDismissFallback(colorsDialog);
  attachDialogLightDismissFallback(rubricDialog);

  function getPageObj() {
    return DATA.pages.find((p) => p.page === state.currentPage) || DATA.pages[0];
  }

  function isMarkInTier(m) {
    return state.tier === 'all' || m.tier === 'core';
  }

  function renderPageStrip() {
    const cur = getPageObj();
    const chapPages = DATA.pages.filter((p) => p.chapter === cur.chapter);
    const frag = document.createDocumentFragment();
    for (const p of chapPages) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-pill';
      const isDone = state.donePages.includes(p.page);
      if (p.page === state.currentPage) btn.classList.add('is-current');
      if (isDone) btn.classList.add('is-done');
      btn.textContent = isDone ? `${p.page} ✓` : String(p.page);
      btn.title = `Chapter ${p.chapter}, Page ${p.page}`;
      btn.addEventListener('click', () => goToPage(p.page));
      frag.appendChild(btn);
    }
    pageStrip.replaceChildren(frag);
  }

  function updateToolbarMeta(pageObj) {
    currentPageLabel.textContent = `p. ${pageObj.page}`;
    const isDone = state.donePages.includes(pageObj.page);
    donePageBtn.setAttribute('aria-pressed', String(isDone));
    donePageBtn.textContent = isDone ? '本頁已抄完' : '標記已抄完';
    progressBadge.textContent = `${state.donePages.length} / ${DATA.pages.length}`;

    document.querySelectorAll('.chap-btn').forEach((btn) => {
      const active = Number(btn.dataset.chapter) === pageObj.chapter;
      btn.classList.toggle('is-active', active);
    });

    modeCoreBtn.classList.toggle('is-active', state.tier === 'core');
    modeCoreBtn.setAttribute('aria-pressed', String(state.tier === 'core'));
    modeFullBtn.classList.toggle('is-active', state.tier === 'all');
    modeFullBtn.setAttribute('aria-pressed', String(state.tier === 'all'));

    vocabToggleBtn.classList.toggle('is-active', state.showVocab);
    vocabToggleBtn.setAttribute('aria-pressed', String(state.showVocab));
    vocabToggleBtn.textContent = state.showVocab ? '生字註解: 開' : '生字註解: 關';

    const counts = { all: 0, pers_anthro: 0, theme: 0, motif: 0, realism: 0 };
    for (const p of pageObj.paragraphs) {
      for (const m of p.marks) {
        if (!isMarkInTier(m)) continue;
        counts.all++;
        counts[m.category]++;
      }
    }
    document.getElementById('countAll').textContent = String(counts.all);
    document.getElementById('countPers').textContent = String(counts.pers_anthro);
    document.getElementById('countTheme').textContent = String(counts.theme);
    document.getElementById('countMotif').textContent = String(counts.motif);
    document.getElementById('countRealism').textContent = String(counts.realism);

    document.querySelectorAll('.filter-pill').forEach((pill) => {
      const cat = pill.dataset.cat;
      const active = cat === state.activeCat;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', String(active));
    });
  }

  function setMarkHover(markNum, hovered) {
    spreadBody.querySelectorAll(`[data-mark-num="${markNum}"]`).forEach((el) => {
      el.classList.toggle('is-hovered', hovered);
    });
  }

  function setParaHover(paraId, hovered) {
    const pEl = document.getElementById(paraId);
    if (pEl) pEl.classList.toggle('is-para-hovered', hovered);
    rightPlotCol.querySelectorAll(`[data-para-id="${paraId}"]`).forEach((el) => {
      el.classList.toggle('is-hovered', hovered);
    });
  }

  function buildContinuousParagraph(p, isChapterFirst) {
    const pEl = document.createElement('p');
    pEl.className = 'book-para';
    pEl.id = p.id;
    if (p.isContinuation) pEl.classList.add('is-cont');
    if (isChapterFirst) pEl.classList.add('is-chapter-first');
    if (p.bracket) pEl.classList.add('is-bracketed');
    if (state.highlightParaId === p.id) pEl.classList.add('is-search-hit');

    const visibleMarks = p.marks.filter(isMarkInTier);
    const segments = visibleMarks.map((m) => ({
      type: 'mark',
      start: m.start,
      end: m.end,
      mark: m,
    }));

    // Add non-overlapping vocab underlines if enabled
    if (state.showVocab && p.vocab.length > 0) {
      for (const v of p.vocab) {
        if (v.start < 0) continue;
        const overlaps = segments.some((s) => Math.max(v.start, s.start) < Math.min(v.end, s.end));
        if (!overlaps) {
          segments.push({ type: 'vocab', start: v.start, end: v.end, vocab: v });
        }
      }
      segments.sort((a, b) => a.start - b.start);
    }

    let cursor = 0;
    const frag = document.createDocumentFragment();
    for (const seg of segments) {
      if (seg.start > cursor) {
        frag.append(p.text.slice(cursor, seg.start));
      }
      if (seg.type === 'mark') {
        const m = seg.mark;
        const markEl = document.createElement('mark');
        markEl.className = 'hl-mark';
        markEl.dataset.cat = m.category;
        markEl.dataset.markNum = String(m.num);
        if (state.activeCat !== 'all' && state.activeCat !== m.category) {
          markEl.classList.add('is-dimmed');
        }
        markEl.textContent = p.text.slice(m.start, m.end);

        const sup = document.createElement('sup');
        sup.className = 'hl-idx';
        sup.textContent = `[${m.num}]`;
        markEl.appendChild(sup);

        markEl.addEventListener('mouseenter', () => setMarkHover(m.num, true));
        markEl.addEventListener('mouseleave', () => setMarkHover(m.num, false));
        markEl.addEventListener('click', () => copyText(`${m.sublabel} — ${m.why}`, `[${m.num}] ${m.sublabel}`));
        frag.appendChild(markEl);
      } else {
        const v = seg.vocab;
        const span = document.createElement('span');
        span.className = 'vocab-inline';
        span.title = `${v.word}: ${v.def}`;
        span.textContent = p.text.slice(v.start, v.end);
        frag.appendChild(span);
      }
      cursor = seg.end;
    }
    if (cursor < p.text.length) {
      frag.append(p.text.slice(cursor));
    }

    pEl.appendChild(frag);
    pEl.addEventListener('mouseenter', () => setParaHover(p.id, true));
    pEl.addEventListener('mouseleave', () => setParaHover(p.id, false));
    return pEl;
  }

  function buildLeftHighlightNote(m) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hl-note';
    btn.dataset.cat = m.category;
    btn.dataset.markNum = String(m.num);
    if (state.activeCat !== 'all' && state.activeCat !== m.category) {
      btn.classList.add('is-dimmed');
    }

    const head = document.createElement('div');
    head.className = 'hl-note-head';

    const num = document.createElement('span');
    num.className = 'note-num';
    num.textContent = `[${m.num}]`;

    const lbl = document.createElement('span');
    lbl.className = 'note-label';
    if (m.sublabel === 'M: Red') {
      const redWord = document.createElement('strong');
      redWord.className = 'note-label-red';
      redWord.textContent = 'Red';
      lbl.append(document.createTextNode('M: '), redWord);
    } else {
      lbl.textContent = m.sublabel;
    }

    head.append(num, lbl);

    if (m.tier === 'core' && state.tier === 'all') {
      const tier = document.createElement('span');
      tier.className = 'note-tier';
      tier.textContent = 'Core';
      head.appendChild(tier);
    }

    const why = document.createElement('div');
    why.className = 'note-why';
    why.textContent = m.why;

    const q = document.createElement('div');
    q.className = 'note-quote';
    const shortQuote = m.quote.length > 34 ? m.quote.slice(0, 32) + '…' : m.quote;
    q.textContent = `"${shortQuote}"`;

    btn.append(head, why, q);
    btn.addEventListener('mouseenter', () => setMarkHover(m.num, true));
    btn.addEventListener('mouseleave', () => setMarkHover(m.num, false));
    btn.addEventListener('click', () => copyText(`${m.sublabel} — ${m.why}`, `[${m.num}] ${m.sublabel}`));
    return btn;
  }

  function buildRightPlotNote(p) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plot-note';
    btn.dataset.paraId = p.id;
    btn.title = '點擊複製右欄 Basic Annotation';

    const head = document.createElement('div');
    head.className = 'plot-head';

    const pNum = document.createElement('span');
    pNum.className = 'p-num';
    pNum.textContent = p.isContinuation ? `P${p.pIndex} 續` : `P${p.pIndex}`;
    head.appendChild(pNum);

    if (p.bracket) {
      const br = document.createElement('span');
      br.className = 'p-bracket';
      br.textContent = '[ ] 必括';
      head.appendChild(br);
    }

    const phrase = document.createElement('span');
    phrase.className = 'plot-phrase';
    phrase.textContent = p.plot;

    btn.append(head, phrase);
    btn.addEventListener('mouseenter', () => setParaHover(p.id, true));
    btn.addEventListener('mouseleave', () => setParaHover(p.id, false));
    btn.addEventListener('click', () => copyText(p.plot, `P${p.pIndex}: ${p.plot}`));
    return btn;
  }

  function layoutMarginalia() {
    const isDesktop = window.matchMedia('(min-width: 980px)').matches;
    const hlNotes = Array.from(leftHighlightsCol.querySelectorAll('.hl-note'));
    const plotNotes = Array.from(rightPlotCol.querySelectorAll('.plot-note'));

    if (!isDesktop) {
      spreadBody.classList.remove('is-positioned');
      spreadBody.style.minBlockSize = '';
      for (const el of hlNotes) el.style.top = '';
      for (const el of plotNotes) el.style.top = '';
      return;
    }

    spreadBody.classList.add('is-positioned');
    const baseTop = centerProseCol.getBoundingClientRect().top;

    let prevLeftBottom = 0;
    for (const noteEl of hlNotes) {
      const markNum = noteEl.dataset.markNum;
      const markEl = centerProseCol.querySelector(`mark[data-mark-num="${markNum}"]`);
      const anchorTop = markEl ? Math.max(0, Math.round(markEl.getBoundingClientRect().top - baseTop)) : prevLeftBottom;
      const top = Math.max(anchorTop, prevLeftBottom);
      noteEl.style.top = `${top}px`;
      prevLeftBottom = top + noteEl.offsetHeight + 6;
    }

    let prevRightBottom = 0;
    for (const plotEl of plotNotes) {
      const paraId = plotEl.dataset.paraId;
      const pEl = document.getElementById(paraId);
      const anchorTop = pEl ? Math.max(0, Math.round(pEl.getBoundingClientRect().top - baseTop)) : prevRightBottom;
      const top = Math.max(anchorTop, prevRightBottom);
      plotEl.style.top = `${top}px`;
      prevRightBottom = top + plotEl.offsetHeight + 6;
    }

    const totalH = Math.ceil(Math.max(centerProseCol.offsetHeight, prevLeftBottom, prevRightBottom));
    spreadBody.style.minBlockSize = `${totalH + 24}px`;
  }

  function renderCurrentPage() {
    const pageObj = getPageObj();
    renderPageStrip();
    updateToolbarMeta(pageObj);

    if (pageObj.chapterHeader) {
      sheetChapterHeader.textContent = pageObj.chapterHeader;
      sheetChapterHeader.hidden = false;
    } else {
      sheetChapterHeader.hidden = true;
    }
    sheetTitle.textContent = `Page ${pageObj.page}, Chapter ${pageObj.chapter}`;
    sheetEndAnchor.textContent = pageObj.endAnchor;

    const proseFrag = document.createDocumentFragment();
    const hlFrag = document.createDocumentFragment();
    const plotFrag = document.createDocumentFragment();
    const pageVocab = [];
    let shownMarksCount = 0;

    for (const p of pageObj.paragraphs) {
      const isChapterFirst = Boolean(pageObj.chapterHeader) && p.pIndex === 1;
      proseFrag.appendChild(buildContinuousParagraph(p, isChapterFirst));
      plotFrag.appendChild(buildRightPlotNote(p));

      const visibleMarks = p.marks.filter(isMarkInTier);
      for (const m of visibleMarks) {
        shownMarksCount++;
        hlFrag.appendChild(buildLeftHighlightNote(m));
      }
      for (const v of p.vocab) {
        pageVocab.push(v);
      }
    }

    if (shownMarksCount === 0) {
      const empty = document.createElement('span');
      empty.className = 'empty-notes';
      empty.textContent = '目前篩選無標記';
      hlFrag.appendChild(empty);
    }

    centerProseCol.replaceChildren(proseFrag);
    leftHighlightsCol.replaceChildren(hlFrag);
    rightPlotCol.replaceChildren(plotFrag);

    const chapSum = CHAPTER_SUMMARIES[pageObj.page];
    if (chapSum) {
      const head = document.createElement('div');
      head.className = 'chapter-summary-head';

      const title = document.createElement('span');
      title.className = 'chapter-summary-title';
      title.textContent = `Ch. ${chapSum.chapter} Summary (抄在頁底)`;

      const hint = document.createElement('span');
      hint.className = 'chapter-summary-hint';
      hint.textContent = '點擊複製';

      head.append(title, hint);

      const chain = document.createElement('p');
      chain.className = 'chapter-summary-chain';
      chain.textContent = chapSum.chain;

      const focus = document.createElement('p');
      focus.className = 'chapter-summary-focus';
      focus.textContent = chapSum.focus;

      chapterSummaryEl.replaceChildren(head, chain, focus);
      chapterSummaryEl.onclick = () => copyText(`${chapSum.chain}\n${chapSum.focus}`, `Ch. ${chapSum.chapter} Summary`);
      chapterSummaryEl.hidden = false;
    } else {
      chapterSummaryEl.replaceChildren();
      chapterSummaryEl.onclick = null;
      chapterSummaryEl.hidden = true;
    }

    if (state.showVocab && pageVocab.length > 0) {
      const vFrag = document.createDocumentFragment();
      const title = document.createElement('span');
      title.className = 'vocab-footnote-title';
      title.textContent = '本頁生字註解：';
      vFrag.appendChild(title);
      for (const v of pageVocab) {
        const item = document.createElement('span');
        item.className = 'vocab-item';
        const strong = document.createElement('strong');
        strong.textContent = v.word;
        item.append(strong, document.createTextNode(` — ${v.def}`));
        vFrag.appendChild(item);
      }
      vocabFootnote.replaceChildren(vFrag);
      vocabFootnote.hidden = false;
    } else {
      vocabFootnote.replaceChildren();
      vocabFootnote.hidden = true;
    }

    footerStats.textContent = `本頁 ${pageObj.paragraphs.length} 段 / 顯示 ${shownMarksCount} 處標記 (${state.tier === 'core' ? '核心模式' : '全細節模式'})`;

    layoutMarginalia();

    if (state.highlightParaId) {
      const target = document.getElementById(state.highlightParaId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      state.highlightParaId = null;
    }
  }

  function goToPage(pageNum, paraId = null) {
    const found = DATA.pages.find((p) => p.page === pageNum);
    if (!found) return;
    state.currentPage = found.page;
    state.highlightParaId = paraId;
    localStorage.setItem(STORAGE_KEYS.page, String(found.page));
    if (window.location.hash !== `#p=${found.page}`) {
      history.replaceState(null, '', `#p=${found.page}`);
    }
    renderCurrentPage();
    if (!paraId) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function stepPage(delta) {
    const idx = DATA.pages.findIndex((p) => p.page === state.currentPage);
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < DATA.pages.length) {
      goToPage(DATA.pages[nextIdx].page);
    }
  }

  // Event bindings
  document.getElementById('prevPageBtn').addEventListener('click', () => stepPage(-1));
  document.getElementById('nextPageBtn').addEventListener('click', () => stepPage(1));
  document.getElementById('footerPrevBtn').addEventListener('click', () => stepPage(-1));
  document.getElementById('footerNextBtn').addEventListener('click', () => stepPage(1));

  document.querySelectorAll('.chap-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = Number(btn.dataset.chapter);
      const firstPage = DATA.pages.find((p) => p.chapter === ch);
      if (firstPage) goToPage(firstPage.page);
    });
  });

  donePageBtn.addEventListener('click', () => {
    const p = state.currentPage;
    if (state.donePages.includes(p)) {
      state.donePages = state.donePages.filter((x) => x !== p);
    } else {
      state.donePages = [...state.donePages, p];
    }
    localStorage.setItem(STORAGE_KEYS.done, JSON.stringify(state.donePages));
    renderCurrentPage();
  });

  modeCoreBtn.addEventListener('click', () => {
    state.tier = 'core';
    localStorage.setItem(STORAGE_KEYS.tier, 'core');
    renderCurrentPage();
  });

  modeFullBtn.addEventListener('click', () => {
    state.tier = 'all';
    localStorage.setItem(STORAGE_KEYS.tier, 'all');
    renderCurrentPage();
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.activeCat = pill.dataset.cat;
      renderCurrentPage();
    });
  });

  vocabToggleBtn.addEventListener('click', () => {
    state.showVocab = !state.showVocab;
    renderCurrentPage();
  });

  themeToggleBtn.addEventListener('click', () => {
    const order = ['auto', 'light', 'dark'];
    state.themePref = order[(order.indexOf(state.themePref) + 1) % order.length];
    localStorage.setItem(STORAGE_KEYS.theme, state.themePref);
    applyThemePref();
  });

  document.getElementById('colorsBtn').addEventListener('click', () => colorsDialog.showModal());
  document.getElementById('rubricBtn').addEventListener('click', () => rubricDialog.showModal());
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeDialog);
      if (target) target.close();
    });
  });

  function onColorPick(cat, value) {
    state.colors[cat] = value;
    localStorage.setItem(STORAGE_KEYS.colors, JSON.stringify(state.colors));
    applyCustomColors();
  }
  pickPers.addEventListener('input', (e) => onColorPick('pers_anthro', e.target.value));
  pickTheme.addEventListener('input', (e) => onColorPick('theme', e.target.value));
  pickMotif.addEventListener('input', (e) => onColorPick('motif', e.target.value));
  pickRealism.addEventListener('input', (e) => onColorPick('realism', e.target.value));

  document.getElementById('resetColorsBtn').addEventListener('click', () => {
    state.colors = { ...DEFAULT_COLORS };
    localStorage.removeItem(STORAGE_KEYS.colors);
    applyCustomColors();
    showToast('已恢復預設四色');
  });

  // Search across all 51 pages
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (q.length < 2) {
      searchResults.hidden = true;
      searchResults.replaceChildren();
      return;
    }
    const hits = [];
    for (const pageObj of DATA.pages) {
      for (const p of pageObj.paragraphs) {
        const idx = p.text.toLowerCase().indexOf(q);
        if (idx >= 0) {
          const snippetStart = Math.max(0, idx - 25);
          const snippetEnd = Math.min(p.text.length, idx + q.length + 35);
          hits.push({
            page: pageObj.page,
            paraId: p.id,
            pIndex: p.pIndex,
            snippet: (snippetStart > 0 ? '…' : '') + p.text.slice(snippetStart, snippetEnd) + (snippetEnd < p.text.length ? '…' : ''),
          });
          if (hits.length >= 12) break;
        }
      }
      if (hits.length >= 12) break;
    }

    const frag = document.createDocumentFragment();
    if (hits.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'search-item';
      empty.textContent = '找不到相符句子（請試更短的英文關鍵字）';
      frag.appendChild(empty);
    } else {
      for (const h of hits) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item';
        const meta = document.createElement('span');
        meta.className = 'search-item-meta';
        meta.textContent = `p.${h.page} P${h.pIndex}`;
        btn.append(meta, document.createTextNode(h.snippet));
        btn.addEventListener('click', () => {
          searchResults.hidden = true;
          goToPage(h.page, h.paraId);
        });
        frag.appendChild(btn);
      }
    }
    searchResults.replaceChildren(frag);
    searchResults.hidden = false;
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      searchResults.hidden = true;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || colorsDialog.open || rubricDialog.open) return;
    if (e.key === 'ArrowLeft') stepPage(-1);
    if (e.key === 'ArrowRight') stepPage(1);
  });

  window.addEventListener('hashchange', () => {
    const hp = parseHashPage();
    if (hp !== null && hp !== state.currentPage) {
      goToPage(hp);
    }
  });

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => layoutMarginalia());
    ro.observe(centerProseCol);
  }
  window.addEventListener('resize', layoutMarginalia);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => layoutMarginalia());
  }

  applyCustomColors();
  applyThemePref();
  renderCurrentPage();
})();
