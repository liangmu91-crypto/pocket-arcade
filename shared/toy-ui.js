(function (root) {
  'use strict';

  var SVG_TROPHY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
  var SVG_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
  var SVG_REFRESH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var TEXT = {
    zh: {
      rankBtn: '排行',
      shareBtn: '分享',
      rankTitle: '排行榜',
      shareTitle: '战绩海报与分享',
      all: '总榜',
      week: '周榜',
      day: '日榜',
      loading: '加载中…',
      noSdk: '当前为网页预览模式，在 B站打开即可参与全服排行与分享',
      empty: '暂无上榜记录，快来拿下第一名！',
      rateLimited: '请求过于频繁，请稍后再试',
      loadFailed: '榜单暂时无法加载，请稍后重试',
      participants: function (n) { return '共 ' + n + ' 人参与'; },
      myRank: '我的排名',
      unranked: '暂未上榜',
      loginTip: '登录 B站账号后可参与排行',
      localBest: function (v) { return '本地最佳：' + v; },
      uploadBest: '上传最佳成绩',
      uploaded: '成绩已上传，榜单约 3 秒后刷新',
      uploadFail: '上传失败，请确认已登录 B站',
      uploadSkipped: '当前分数未超过已上传最高分',
      savePoster: '保存海报',
      sharePic: '分享图片',
      shareLink: '分享给好友',
      showQr: '查看二维码',
      showPoster: '返回海报',
      qrHint: '使用 B站 App 扫码继续玩',
      savedAlbum: '已保存到系统相册',
      savedDownload: '已下载海报图片',
      saveFail: '保存失败，请检查相册权限后重试',
      shareDone: '已拉起分享面板',
      shareFail: '分享暂时不可用',
      generating: '海报生成中…',
      posterFail: '海报生成失败，请稍后重试',
      rankLabel: function (r) { return '第 ' + r + ' 名'; },
      noScore: '暂无成绩',
      close: '关闭',
      refresh: '刷新'
    },
    en: {
      rankBtn: 'Ranks',
      shareBtn: 'Share',
      rankTitle: 'Leaderboard',
      shareTitle: 'Poster & Share',
      all: 'All-time',
      week: 'Weekly',
      day: 'Daily',
      loading: 'Loading…',
      noSdk: 'Web preview mode — open on Bilibili for live rankings & share.',
      empty: 'No entries yet. Claim #1!',
      rateLimited: 'Too many requests. Please try again shortly.',
      loadFailed: 'Could not load rankings. Please retry.',
      participants: function (n) { return n + ' players'; },
      myRank: 'My Rank',
      unranked: 'Unranked',
      loginTip: 'Sign in to Bilibili to rank',
      localBest: function (v) { return 'Local best: ' + v; },
      uploadBest: 'Submit Best',
      uploaded: 'Score submitted! Board refreshes in ~3s.',
      uploadFail: 'Submit failed — please sign in on Bilibili.',
      uploadSkipped: 'Score is not higher than your uploaded best.',
      savePoster: 'Save Poster',
      sharePic: 'Share Image',
      shareLink: 'Share Link',
      showQr: 'Show QR Code',
      showPoster: 'Show Poster',
      qrHint: 'Scan with Bilibili App to play',
      savedAlbum: 'Saved to Photos',
      savedDownload: 'Poster downloaded',
      saveFail: 'Save failed — check photo permissions.',
      shareDone: 'Share sheet opened',
      shareFail: 'Share unavailable',
      generating: 'Generating poster…',
      posterFail: 'Failed to generate poster',
      rankLabel: function (r) { return '#' + r; },
      noScore: 'No score yet',
      close: 'Close',
      refresh: 'Refresh'
    }
  };

  function isEn() {
    return !!(root.ArcadeI18n && typeof root.ArcadeI18n.isEn === 'function' && root.ArcadeI18n.isEn());
  }

  function tr() {
    return isEn() ? TEXT.en : TEXT.zh;
  }

  function el(tag, className, textContent) {
    var node = root.document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  }

  function stopEvents(node) {
    ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'touchstart', 'click'].forEach(function (ev) {
      node.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
  }

  var state = {
    mounted: false,
    config: null,
    rootEl: null,
    barEl: null,
    rankBtn: null,
    shareBtn: null,
    backdropEl: null,
    modalEl: null,
    toastEl: null,
    toastTimer: null,
    activeModal: null, // 'rank' | 'share' | null
    currentBoard: 1,
    currentPeriod: 'all',
    posterBase64: '',
    qrLargeBase64: '',
    showingQr: false,
    barVisible: true,
    placement: 'top-right'
  };

  function applyTheme(theme) {
    if (!state.rootEl || !theme) return;
    var map = {
      bg: '--toy-bg',
      surface: '--toy-surface',
      surface2: '--toy-surface-2',
      border: '--toy-border',
      accent: '--toy-accent',
      accentBg: '--toy-accent-bg',
      accentInk: '--toy-accent-ink',
      text: '--toy-text',
      muted: '--toy-muted'
    };
    Object.keys(map).forEach(function (k) {
      if (theme[k]) state.rootEl.style.setProperty(map[k], theme[k]);
    });
  }

  function toast(msg, durationMs) {
    if (!state.toastEl || !msg) return;
    state.toastEl.textContent = msg;
    state.toastEl.classList.add('is-visible');
    if (state.toastTimer) root.clearTimeout(state.toastTimer);
    state.toastTimer = root.setTimeout(function () {
      state.toastEl.classList.remove('is-visible');
    }, durationMs || 2400);
  }

  function isModalOpen() {
    return state.activeModal !== null;
  }

  function setBarPlacement(placement) {
    if (!state.barEl || !placement || state.placement === placement) return;
    state.barEl.classList.remove('toy-bar--' + state.placement);
    state.placement = placement;
    state.barEl.classList.add('toy-bar--' + state.placement);
  }

  function setBarVisible(visible) {
    state.barVisible = Boolean(visible);
    if (!state.barEl) return;
    state.barEl.classList.toggle('is-hidden', !state.barVisible);
    state.barEl.setAttribute('aria-hidden', String(!state.barVisible));
  }

  function syncBarLabels() {
    var t = tr();
    if (state.rankBtn) state.rankBtn.querySelector('span').textContent = t.rankBtn;
    if (state.shareBtn) state.shareBtn.querySelector('span').textContent = t.shareBtn;
  }

  function closeModal() {
    if (!state.activeModal) return;
    state.activeModal = null;
    state.showingQr = false;
    state.backdropEl.hidden = true;
    state.modalEl.innerHTML = '';
    if (state.config && typeof state.config.onModalToggle === 'function') {
      try { state.config.onModalToggle(false); } catch (_) {}
    }
  }

  function notifyOpen() {
    state.backdropEl.hidden = false;
    if (state.config && typeof state.config.onModalToggle === 'function') {
      try { state.config.onModalToggle(true); } catch (_) {}
    }
  }

  function getBoardDef(boardNum) {
    var boards = (state.config && state.config.boards) || [];
    for (var i = 0; i < boards.length; i++) {
      if (boards[i].board === boardNum) return boards[i];
    }
    return boards[0] || { board: 1, label: '总榜', labelEn: 'Board 1', formatScore: String };
  }

  function formatBoardScore(boardDef, score) {
    if (boardDef && typeof boardDef.formatScore === 'function') {
      return boardDef.formatScore(score);
    }
    return String(score);
  }

  function createAvatarNode(avatarUrl, nickname) {
    var wrap = el('div', 'toy-avatar');
    var initial = nickname ? Array.from(String(nickname))[0] : '?';
    if (avatarUrl) {
      var safeUrl = String(avatarUrl);
      if (safeUrl.startsWith('//')) safeUrl = 'https:' + safeUrl;
      if (/^https?:\/\//i.test(safeUrl) || safeUrl.startsWith('data:image/')) {
        var img = el('img');
        img.src = safeUrl;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('error', function () {
          wrap.textContent = initial;
        });
        wrap.appendChild(img);
        return wrap;
      }
    }
    wrap.textContent = initial;
    return wrap;
  }

  function renderLeaderboardShell(forceRefresh) {
    var t = tr();
    var boards = (state.config && state.config.boards) || [{ board: 1, label: '排行', labelEn: 'Ranks', formatScore: String }];
    var boardDef = getBoardDef(state.currentBoard);

    state.modalEl.innerHTML = '';

    var header = el('div', 'toy-modal-header');
    header.appendChild(el('h2', 'toy-modal-title', t.rankTitle));
    var headerActions = el('div', 'toy-modal-header-actions');

    var refreshBtn = el('button', 'toy-icon-btn');
    refreshBtn.type = 'button';
    refreshBtn.setAttribute('aria-label', t.refresh);
    refreshBtn.innerHTML = SVG_REFRESH;
    refreshBtn.addEventListener('click', function () { renderLeaderboardShell(true); });

    var closeBtn = el('button', 'toy-icon-btn');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t.close);
    closeBtn.innerHTML = SVG_CLOSE;
    closeBtn.addEventListener('click', closeModal);

    headerActions.appendChild(refreshBtn);
    headerActions.appendChild(closeBtn);
    header.appendChild(headerActions);
    state.modalEl.appendChild(header);

    if (boards.length > 1) {
      var boardTabs = el('div', 'toy-tabs');
      boards.forEach(function (b) {
        var btn = el('button', 'toy-tab' + (b.board === state.currentBoard ? ' is-active' : ''), isEn() ? (b.labelEn || b.label) : b.label);
        btn.type = 'button';
        btn.addEventListener('click', function () {
          if (state.currentBoard === b.board) return;
          state.currentBoard = b.board;
          renderLeaderboardShell(false);
        });
        boardTabs.appendChild(btn);
      });
      state.modalEl.appendChild(boardTabs);
    }

    var periodTabs = el('div', 'toy-tabs toy-tabs--period');
    ['all', 'week', 'day'].forEach(function (p) {
      var btn = el('button', 'toy-tab' + (state.currentPeriod === p ? ' is-active' : ''), t[p]);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        if (state.currentPeriod === p) return;
        state.currentPeriod = p;
        renderLeaderboardShell(false);
      });
      periodTabs.appendChild(btn);
    });
    state.modalEl.appendChild(periodTabs);

    var metaEl = el('div', 'toy-rank-meta');
    var metaLeft = el('span', '', isEn() ? (boardDef.labelEn || boardDef.label) : boardDef.label);
    var metaRight = el('span', '', '');
    metaEl.appendChild(metaLeft);
    metaEl.appendChild(metaRight);
    state.modalEl.appendChild(metaEl);

    var body = el('div', 'toy-modal-body');
    body.appendChild(el('div', 'toy-empty', t.loading));
    state.modalEl.appendChild(body);

    var footer = el('div', 'toy-modal-footer');
    var myWrap = el('div', 'toy-my-rank');
    myWrap.appendChild(el('div', 'toy-my-rank-label', t.myRank));
    var myVal = el('div', 'toy-my-rank-value', t.loading);
    myWrap.appendChild(myVal);
    footer.appendChild(myWrap);

    var candidate = state.config && typeof state.config.getSubmitCandidate === 'function'
      ? state.config.getSubmitCandidate(state.currentBoard)
      : null;

    var uploadBtn = null;
    if (root.ToyBridge && root.ToyBridge.hasSdk() && candidate && Number.isFinite(candidate.score) && candidate.score > 0) {
      uploadBtn = el('button', 'toy-btn toy-btn--primary', t.uploadBest);
      uploadBtn.type = 'button';
      uploadBtn.addEventListener('click', async function () {
        uploadBtn.disabled = true;
        var res = await root.ToyBridge.submitScore({
          board: state.currentBoard,
          score: candidate.score,
          scoreNote: candidate.scoreNote || '',
          force: true
        });
        uploadBtn.disabled = false;
        if (res.ok) {
          toast(t.uploaded);
          renderLeaderboardShell(true);
        } else if (res.rateLimited) {
          toast(t.rateLimited);
        } else if (res.reason === 'skipped_not_higher') {
          toast(t.uploadSkipped);
        } else {
          toast(t.uploadFail);
        }
      });
      footer.appendChild(uploadBtn);
    }

    state.modalEl.appendChild(footer);

    var reqBoard = state.currentBoard;
    var reqPeriod = state.currentPeriod;

    var localBest = state.config && typeof state.config.getLocalBest === 'function'
      ? state.config.getLocalBest(reqBoard)
      : null;

    if (!root.ToyBridge || !root.ToyBridge.hasSdk()) {
      body.innerHTML = '';
      body.appendChild(el('div', 'toy-empty', t.noSdk));
      myVal.textContent = localBest ? t.localBest(localBest) : t.noScore;
      return;
    }

    Promise.all([
      root.ToyBridge.getRankBoard({ board: reqBoard, period: reqPeriod, limit: 50, withScoreNote: true, forceRefresh: forceRefresh }),
      root.ToyBridge.getMyRank({ board: reqBoard, period: reqPeriod, withScoreNote: true })
    ]).then(function (results) {
      if (state.activeModal !== 'rank' || state.currentBoard !== reqBoard || state.currentPeriod !== reqPeriod) return;
      var boardRes = results[0];
      var myRes = results[1];

      body.innerHTML = '';
      if (boardRes.rateLimited) {
        toast(t.rateLimited);
      }

      if (boardRes.ok) {
        if (boardRes.total !== null) {
          metaRight.textContent = t.participants(boardRes.total);
        }
        if (!boardRes.list || boardRes.list.length === 0) {
          body.appendChild(el('div', 'toy-empty', t.empty));
        } else {
          var ul = el('ul', 'toy-rank-list');
          boardRes.list.forEach(function (item) {
            var li = el('li', 'toy-rank-row');
            var rNum = Number(item.rank) || 0;
            var rankCls = 'toy-rank-num' + (rNum >= 1 && rNum <= 3 ? ' toy-rank-num--' + rNum : '');
            li.appendChild(el('div', rankCls, String(rNum)));
            li.appendChild(createAvatarNode(item.avatar, item.nickname));

            var info = el('div', 'toy-rank-info');
            info.appendChild(el('div', 'toy-rank-name', item.nickname || 'Bilibili Player'));
            if (item.scoreNote) {
              info.appendChild(el('div', 'toy-rank-note', item.scoreNote));
            }
            li.appendChild(info);

            li.appendChild(el('div', 'toy-rank-score', formatBoardScore(boardDef, item.score)));
            ul.appendChild(li);
          });
          body.appendChild(ul);
        }
      } else {
        body.appendChild(el('div', 'toy-empty', boardRes.rateLimited ? t.rateLimited : t.loadFailed));
      }

      if (myRes.ok) {
        if (myRes.ranked) {
          myVal.textContent = t.rankLabel(myRes.rank) + ' · ' + formatBoardScore(boardDef, myRes.score);
        } else {
          myVal.textContent = localBest ? (t.unranked + ' · ' + t.localBest(localBest)) : t.unranked;
        }
      } else if (myRes.reason === 'not_logged_in') {
        myVal.textContent = t.loginTip;
      } else {
        myVal.textContent = localBest ? t.localBest(localBest) : t.unranked;
      }
    });
  }

  function openLeaderboard(defaultBoard) {
    if (!state.mounted) return;
    if (defaultBoard !== undefined) {
      var n = Number(defaultBoard);
      if (Number.isInteger(n) && n >= 1 && n <= 5) state.currentBoard = n;
    }
    state.activeModal = 'rank';
    notifyOpen();
    renderLeaderboardShell(false);
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  async function openShare() {
    if (!state.mounted) return;
    var t = tr();
    state.activeModal = 'share';
    state.showingQr = false;
    state.posterBase64 = '';
    state.qrLargeBase64 = '';
    notifyOpen();

    state.modalEl.innerHTML = '';
    var header = el('div', 'toy-modal-header');
    header.appendChild(el('h2', 'toy-modal-title', t.shareTitle));
    var closeBtn = el('button', 'toy-icon-btn');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t.close);
    closeBtn.innerHTML = SVG_CLOSE;
    closeBtn.addEventListener('click', closeModal);
    header.appendChild(closeBtn);
    state.modalEl.appendChild(header);

    var body = el('div', 'toy-modal-body');
    var wrap = el('div', 'toy-poster-preview-wrap');
    wrap.appendChild(el('div', 'toy-empty', t.generating));
    body.appendChild(wrap);
    state.modalEl.appendChild(body);

    var actions = el('div', 'toy-share-actions');
    state.modalEl.appendChild(actions);

    var bridge = root.ToyBridge;
    var flags = await Promise.all([
      bridge ? bridge.isSupport('sharePicture') : false,
      bridge ? bridge.isSupport('share') : false,
      bridge ? bridge.isSupport('getQrCode') : false
    ]);
    var canSharePic = flags[0];
    var canShareLink = flags[1];
    var canQr = flags[2];

    var qrSmallImg = null;
    if (canQr && bridge) {
      var qrRes = await bridge.getQrCode({ size: 220 });
      if (qrRes.ok && qrRes.base64) {
        qrSmallImg = await loadImage(qrRes.base64);
        state.qrLargeBase64 = qrRes.base64;
      }
    }

    if (state.activeModal !== 'share') return;

    var posterCanvas = null;
    if (state.config && typeof state.config.buildPoster === 'function') {
      try {
        posterCanvas = await state.config.buildPoster(qrSmallImg);
      } catch (err) {
        console.warn('[ToyUI] buildPoster failed', err);
      }
    }

    if (state.activeModal !== 'share') return;

    if (posterCanvas && bridge) {
      state.posterBase64 = bridge.ensureBase64Under2MB(posterCanvas, 'image/jpeg');
    }

    function renderSharePreview() {
      wrap.innerHTML = '';
      if (state.showingQr && state.qrLargeBase64) {
        var qrBox = el('div', 'toy-qr-box');
        var qimg = el('img');
        qimg.src = state.qrLargeBase64;
        qimg.alt = 'QR Code';
        qrBox.appendChild(qimg);
        wrap.appendChild(qrBox);
        wrap.appendChild(el('div', 'toy-qr-hint', t.qrHint));
      } else if (state.posterBase64) {
        var pimg = el('img', 'toy-poster-img');
        pimg.src = state.posterBase64;
        pimg.alt = t.shareTitle;
        wrap.appendChild(pimg);
      } else {
        wrap.appendChild(el('div', 'toy-empty', t.posterFail));
      }
    }

    renderSharePreview();
    actions.innerHTML = '';

    var saveBtn = el('button', 'toy-btn toy-btn--primary', t.savePoster);
    saveBtn.type = 'button';
    saveBtn.disabled = !state.posterBase64;
    saveBtn.addEventListener('click', async function () {
      if (!state.posterBase64 || !bridge) return;
      var fname = (state.config.gameId || 'toy') + '-poster.jpg';
      var res = await bridge.savePoster(state.posterBase64, fname);
      if (res.ok) toast(res.mode === 'album' ? t.savedAlbum : t.savedDownload);
      else toast(t.saveFail);
    });
    actions.appendChild(saveBtn);

    if (canSharePic) {
      var picBtn = el('button', 'toy-btn', t.sharePic);
      picBtn.type = 'button';
      picBtn.disabled = !state.posterBase64;
      picBtn.addEventListener('click', async function () {
        if (!state.posterBase64 || !bridge) return;
        var res = await bridge.sharePicture(state.posterBase64);
        toast(res.ok ? t.shareDone : t.shareFail);
      });
      actions.appendChild(picBtn);
    }

    if (canShareLink) {
      var linkBtn = el('button', 'toy-btn', t.shareLink);
      linkBtn.type = 'button';
      linkBtn.addEventListener('click', async function () {
        if (!bridge) return;
        var res = await bridge.share({ path: 'index.html' });
        toast(res.ok ? t.shareDone : t.shareFail);
      });
      actions.appendChild(linkBtn);
    }

    if (canQr) {
      var qrBtn = el('button', 'toy-btn', t.showQr);
      qrBtn.type = 'button';
      qrBtn.addEventListener('click', async function () {
        state.showingQr = !state.showingQr;
        qrBtn.textContent = state.showingQr ? t.showPoster : t.showQr;
        if (state.showingQr && bridge) {
          var large = await bridge.getQrCode({ size: 320 });
          if (large.ok && large.base64) state.qrLargeBase64 = large.base64;
        }
        renderSharePreview();
      });
      actions.appendChild(qrBtn);
    }
  }

  function mount(config) {
    state.config = config || {};
    if (state.mounted) {
      applyTheme(state.config.theme);
      if (state.config.placement) setBarPlacement(state.config.placement);
      syncBarLabels();
      return;
    }
    state.mounted = true;
    state.placement = state.config.placement || 'top-right';
    if (state.config.boards && state.config.boards[0]) {
      state.currentBoard = state.config.boards[0].board;
    }

    var rootEl = el('div', 'toy-ui-root');
    var barEl = el('div', 'toy-bar toy-bar--' + state.placement);
    stopEvents(barEl);

    var rankBtn = el('button', 'toy-bar-btn toy-bar-btn--accent');
    rankBtn.type = 'button';
    rankBtn.innerHTML = SVG_TROPHY + '<span></span>';
    rankBtn.addEventListener('click', function () { openLeaderboard(); });

    var shareBtn = el('button', 'toy-bar-btn');
    shareBtn.type = 'button';
    shareBtn.innerHTML = SVG_SHARE + '<span></span>';
    shareBtn.addEventListener('click', function () { openShare(); });

    barEl.appendChild(rankBtn);
    barEl.appendChild(shareBtn);

    var backdropEl = el('div', 'toy-modal-backdrop');
    backdropEl.hidden = true;
    stopEvents(backdropEl);
    backdropEl.addEventListener('click', function (e) {
      if (e.target === backdropEl) closeModal();
    });

    var modalEl = el('div', 'toy-modal');
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    backdropEl.appendChild(modalEl);

    var toastEl = el('div', 'toy-toast');
    toastEl.setAttribute('role', 'status');

    rootEl.appendChild(barEl);
    rootEl.appendChild(backdropEl);
    rootEl.appendChild(toastEl);
    root.document.body.appendChild(rootEl);

    state.rootEl = rootEl;
    state.barEl = barEl;
    state.rankBtn = rankBtn;
    state.shareBtn = shareBtn;
    state.backdropEl = backdropEl;
    state.modalEl = modalEl;
    state.toastEl = toastEl;

    applyTheme(state.config.theme);
    syncBarLabels();

    root.addEventListener('keydown', function (e) {
      if (isModalOpen()) {
        if (e.key === 'Escape') closeModal();
        e.stopPropagation();
      }
    }, true);

    if (root.ArcadeI18n && typeof root.ArcadeI18n.onChange === 'function') {
      root.ArcadeI18n.onChange(function () {
        syncBarLabels();
        if (state.activeModal === 'rank') renderLeaderboardShell(false);
      });
    }
  }

  root.ToyUI = {
    mount: mount,
    isModalOpen: isModalOpen,
    setBarVisible: setBarVisible,
    setBarPlacement: setBarPlacement,
    openLeaderboard: openLeaderboard,
    openShare: openShare,
    closeModal: closeModal,
    toast: toast
  };
})(typeof window !== 'undefined' ? window : globalThis);
