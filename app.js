(function () {
  'use strict';

  var STORAGE_KEY = 'arcade_lang';

  var UI = {
    zh: {
      pageTitle: '微光游乐厅 · 迷你互动游戏合集',
      title: '微光游乐厅',
      lead: '五款原创迷你互动游戏，点击海报即刻开玩。',
      play: '开始游玩',
      back: '返回',
      restart: '重开',
      fullscreen: '全屏',
      exitFullscreen: '退出全屏',
      footer: '支持触屏与键鼠操作，默认跟随浏览器语言，可随时切换中英。'
    },
    en: {
      pageTitle: 'Lantern Pocket Arcade',
      title: 'Lantern Pocket Arcade',
      lead: 'Five original bite-sized games. Click any poster to play immediately.',
      play: 'Play now',
      back: 'Back',
      restart: 'Restart',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit full',
      footer: 'Touch and keyboard ready. Defaults to your browser language.'
    }
  };

  // Data-driven game registry — adding another finished game is a single entry here.
  var GAMES = [
    {
      id: 'apple',
      src: './games/apple/index.html',
      cover: './covers/apple.webp',
      title: { zh: '疯狂的苹果', en: 'Mad Apple' },
      genre: { zh: '刀阵闪避', en: 'Blade dodge' },
      hook: {
        zh: '一颗红苹果直面双刀武士，一指左右躲过七刃剑气，保住最后一瓣反杀下巴。',
        en: 'One apple vs. a dual-blade samurai. Dodge seven glowing blades and save a sliver to strike back.'
      },
      controls: { zh: '滑动 / ← →', en: 'Drag / ← →' }
    },
    {
      id: 'storm',
      src: './games/storm/index.html',
      cover: './covers/storm.webp',
      title: { zh: '神罗天征', en: 'Shinra Tensei' },
      genre: { zh: '弹飞生存', en: 'Deflect arena' },
      hook: {
        zh: '拖动天道走位，掐准时机震飞火球与忍术，解锁离谱扛米姿势图鉴。',
        en: 'Weave through ninja volleys, blast fireballs back with Almighty Push, and unlock absurd pose frames.'
      },
      controls: { zh: '拖动 + 技能', en: 'Drag + Skill' }
    },
    {
      id: 'village',
      src: './games/village/index.html',
      cover: './covers/village.webp',
      title: { zh: '吴家村40秒探险', en: 'Wu Village: 40s Chaos' },
      genre: { zh: '魔性连玩', en: 'Comedy mini-pack' },
      hook: {
        zh: '泥塘钓航母、一枪穿钢板、铁桶砸飞偷蔗贼，五个离谱景点一口气玩遍。',
        en: 'Fish up a carrier, pierce 50m steel, fling buckets at thieves, and serve dragons at a village feast.'
      },
      controls: { zh: '点按 / 滑动', en: 'Tap / Drag' }
    },
    {
      id: 'nightshift',
      src: './games/nightshift/index.html',
      cover: './covers/nightshift.webp',
      title: { zh: '村口夜班', en: 'Village Night Shift' },
      genre: { zh: '规则怪谈', en: 'Anomaly mystery' },
      hook: {
        zh: '凌晨两点的岗亭里，查影子、验胸牌、测体温，在七夜档案里分辨真假村民。',
        en: 'It is 2 AM at the gate. Check shadows, badges, and temps across seven rainy nights to catch impostors.'
      },
      controls: { zh: '点击查验', en: 'Tap to inspect' }
    },
    {
      id: 'cat',
      src: './games/cat/index.html',
      cover: './covers/cat.webp',
      wideCard: true,
      wideStage: true,
      title: { zh: '偏不让你摸', en: 'No Pets!' },
      genre: { zh: '3D 撸猫互动', en: '3D Cat Tease' },
      hook: {
        zh: '四只脾气各异的 3D 小猫，躲手、抢毛线球、换猫对峙，还能触发脊背龙形态。',
        en: 'Four stubborn 3D cats that dodge your hand, steal yarn balls, face off, and puff up into Spinosaurus mode.'
      },
      controls: { zh: '滑动 / 1–4 / 空格', en: 'Hover / 1–4 / Space' }
    }
  ];

  function detectLang() {
    try {
      var q = (new URLSearchParams(window.location.search).get('lang') || '').toLowerCase();
      if (q === 'zh' || q === 'en') return q;
    } catch (_) {}
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (_) {}
    var nav = navigator.language || (navigator.languages && navigator.languages[0]) || 'en';
    return /^zh\b/i.test(nav) ? 'zh' : 'en';
  }

  var lang = detectLang();
  var activeGame = null;

  var elGrid = document.getElementById('gameGrid');
  var elStage = document.getElementById('stage');
  var elStageBackdrop = document.getElementById('stageBackdrop');
  var elStageTitle = document.getElementById('stageTitle');
  var elFrame = document.getElementById('gameFrame');
  var elCabinet = document.getElementById('cabinet');

  function renderGrid() {
    var t = UI[lang];
    elGrid.innerHTML = '';
    GAMES.forEach(function (g) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'poster-card' + (g.wideCard ? ' poster-card--wide' : '');
      card.dataset.gameId = g.id;
      card.setAttribute('aria-label', g.title[lang] + ' - ' + t.play);

      card.innerHTML =
        '<img class="poster-img" src="' + g.cover + '" alt="' + g.title[lang] + '" loading="eager">' +
        '<div class="poster-scrim" aria-hidden="true"></div>' +
        '<div class="poster-body">' +
          '<div class="poster-row">' +
            '<h2 class="poster-title">' + g.title[lang] + '</h2>' +
            '<span class="poster-genre">' + g.genre[lang] + '</span>' +
          '</div>' +
          '<p class="poster-hook">' + g.hook[lang] + '</p>' +
          '<div class="poster-foot">' +
            '<span class="play-cta">' +
              '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4 2.8v10.4L13 8 4 2.8z"/></svg>' +
              '<span>' + t.play + '</span>' +
            '</span>' +
            '<span class="poster-controls">' + g.controls[lang] + '</span>' +
          '</div>' +
        '</div>';

      card.addEventListener('click', function () {
        openGame(g.id, true);
      });
      elGrid.appendChild(card);
    });
  }

  function syncText() {
    var t = UI[lang];
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = activeGame ? activeGame.title[lang] + ' · ' + t.title : t.pageTitle;
    document.getElementById('siteTitle').textContent = t.title;
    document.getElementById('siteLead').textContent = t.lead;
    document.getElementById('siteFooter').textContent = t.footer;
    document.getElementById('labelBack').textContent = t.back;
    document.getElementById('labelRestart').textContent = t.restart;
    document.getElementById('labelFullscreen').textContent = document.fullscreenElement ? t.exitFullscreen : t.fullscreen;
    if (activeGame) {
      elStageTitle.textContent = activeGame.title[lang];
    }
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var isOn = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
    });
    renderGrid();
  }

  function setLang(next) {
    if (next !== 'zh' && next !== 'en') return;
    lang = next;
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    syncText();
    if (activeGame && elFrame.contentWindow) {
      try {
        elFrame.contentWindow.postMessage({ type: 'arcade:lang', lang: next }, '*');
      } catch (_) {}
    }
  }

  function gameUrl(game) {
    return game.src + '?lang=' + encodeURIComponent(lang);
  }

  function openGame(id, updateHash) {
    var g = GAMES.find(function (item) { return item.id === id; });
    if (!g) return;
    activeGame = g;
    elCabinet.classList.toggle('cabinet--wide', Boolean(g.wideStage));
    elStageBackdrop.style.backgroundImage = 'url("' + g.cover + '")';
    elStageTitle.textContent = g.title[lang];
    elStage.hidden = false;
    elStage.setAttribute('aria-hidden', 'false');
    document.body.classList.add('stage-open');
    document.title = g.title[lang] + ' · ' + UI[lang].title;
    elFrame.src = gameUrl(g);
    elFrame.focus();
    if (updateHash) {
      try { history.replaceState(null, '', '#play=' + encodeURIComponent(g.id)); } catch (_) {}
    }
  }

  function closeGame() {
    if (!activeGame) return;
    if (document.fullscreenElement) {
      try { document.exitFullscreen(); } catch (_) {}
    }
    activeGame = null;
    elCabinet.classList.remove('cabinet--wide');
    elStage.hidden = true;
    elStage.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('stage-open');
    elFrame.src = 'about:blank';
    document.title = UI[lang].pageTitle;
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
  }

  function restartGame() {
    if (!activeGame) return;
    elFrame.src = 'about:blank';
    setTimeout(function () {
      if (activeGame) elFrame.src = gameUrl(activeGame);
    }, 30);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    } else {
      (elCabinet.requestFullscreen || elStage.requestFullscreen || function () {}).call(elStage);
    }
  }

  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
  document.getElementById('btnBack').addEventListener('click', closeGame);
  document.getElementById('btnRestart').addEventListener('click', restartGame);
  document.getElementById('btnFullscreen').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', function () {
    var t = UI[lang];
    document.getElementById('labelFullscreen').textContent = document.fullscreenElement ? t.exitFullscreen : t.fullscreen;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeGame && !document.fullscreenElement) closeGame();
  });
  elFrame.addEventListener('load', function () {
    if (activeGame && elFrame.contentWindow) {
      try { elFrame.contentWindow.postMessage({ type: 'arcade:lang', lang: lang }, '*'); } catch (_) {}
    }
  });

  syncText();

  // Support deep linking via #play=<id>
  var m = (window.location.hash || '').match(/^#play=([a-z0-9_-]+)/i);
  if (m) openGame(m[1], false);
})();
