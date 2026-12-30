(function (root) {
  'use strict';

  var MIN_SCORE = -16777216;
  var MAX_SCORE = 16777215;
  var MAX_NOTE_CODEPOINTS = 200;
  var RANK_CACHE_MS = 3000;
  var MAX_IMAGE_BASE64_LEN = 2000000;
  var TARGET_IMAGE_BASE64_LEN = 1800000;

  var supportCache = Object.create(null);
  var rankCache = Object.create(null);
  var qrCache = Object.create(null);
  var submittedMax = Object.create(null);
  var safeListeners = new Set();

  var state = {
    gameId: 'default',
    initialized: false,
    safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
    viewport: { width: Math.max(1, root.innerWidth || 390), height: Math.max(1, root.innerHeight || 844) },
    orientation: null,
    immersive: false,
    deviceType: 'unknown',
    rateLimitUntil: 0,
    rateLimitBackoffMs: 4000,
    cleanupFns: []
  };

  function hasSdk() {
    return !!(root.toy && typeof root.toy.isSupport === 'function');
  }

  function isSupport(ability) {
    if (!hasSdk() || !ability) return Promise.resolve(false);
    var key = String(ability);
    if (!supportCache[key]) {
      supportCache[key] = Promise.resolve()
        .then(function () { return root.toy.isSupport(key); })
        .then(function (ok) { return ok === true; })
        .catch(function () { return false; });
    }
    return supportCache[key];
  }

  function sanitizeInset(value) {
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  }

  function writeSafeVars(sa) {
    if (!root.document || !root.document.documentElement) return;
    var style = root.document.documentElement.style;
    style.setProperty('--safe-top', sa.top + 'px');
    style.setProperty('--safe-right', sa.right + 'px');
    style.setProperty('--safe-bottom', sa.bottom + 'px');
    style.setProperty('--safe-left', sa.left + 'px');
  }

  function emitSafeArea() {
    var snapshot = getSafeArea();
    safeListeners.forEach(function (fn) {
      try { fn(snapshot); } catch (err) { console.error('[ToyBridge] safeArea listener failed', err); }
    });
  }

  function applyContainerState(containerState) {
    if (!containerState || typeof containerState !== 'object') return;
    if (containerState.safeArea && typeof containerState.safeArea === 'object') {
      state.safeArea = {
        top: sanitizeInset(containerState.safeArea.top),
        right: sanitizeInset(containerState.safeArea.right),
        bottom: sanitizeInset(containerState.safeArea.bottom),
        left: sanitizeInset(containerState.safeArea.left)
      };
      writeSafeVars(state.safeArea);
    }
    if (containerState.viewport && typeof containerState.viewport === 'object') {
      var vw = containerState.viewport.width;
      var vh = containerState.viewport.height;
      if (Number.isFinite(vw) && vw > 0 && Number.isFinite(vh) && vh > 0) {
        state.viewport = { width: vw, height: vh };
      }
    }
    if (typeof containerState.orientation === 'string') {
      state.orientation = containerState.orientation;
    }
    if (typeof containerState.immersive === 'boolean') {
      state.immersive = containerState.immersive;
    }
    if (typeof containerState.deviceType === 'string') {
      state.deviceType = containerState.deviceType;
    }
    emitSafeArea();
  }

  function getSafeArea() {
    return {
      top: state.safeArea.top,
      right: state.safeArea.right,
      bottom: state.safeArea.bottom,
      left: state.safeArea.left
    };
  }

  function onSafeAreaChange(listener) {
    if (typeof listener !== 'function') return function () {};
    safeListeners.add(listener);
    return function () { safeListeners.delete(listener); };
  }

  function getStorageKey(board) {
    return 'toy_submitted_' + state.gameId + '_b' + board;
  }

  function readSubmittedMax(board) {
    if (Object.prototype.hasOwnProperty.call(submittedMax, board)) return submittedMax[board];
    try {
      var raw = root.localStorage ? root.localStorage.getItem(getStorageKey(board)) : null;
      if (raw !== null && raw !== '') {
        var parsed = Number(raw);
        if (Number.isSafeInteger(parsed)) {
          submittedMax[board] = parsed;
          return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function writeSubmittedMax(board, score) {
    submittedMax[board] = score;
    try {
      if (root.localStorage) root.localStorage.setItem(getStorageKey(board), String(score));
    } catch (_) {}
  }

  function isRateLimitedError(error) {
    return !!(error && error.type === 'http_error' && Number(error.code) === 307044);
  }

  function recordRateLimit() {
    var now = Date.now();
    state.rateLimitUntil = now + state.rateLimitBackoffMs;
    state.rateLimitBackoffMs = Math.min(60000, state.rateLimitBackoffMs * 2);
  }

  function resetRateLimitBackoff() {
    state.rateLimitUntil = 0;
    state.rateLimitBackoffMs = 4000;
  }

  function normalizeBoard(board) {
    var n = Number(board);
    if (!Number.isInteger(n) || n < 1 || n > 5) return 1;
    return n;
  }

  function normalizePeriod(period) {
    return (period === 'all' || period === 'month' || period === 'week' || period === 'day') ? period : 'all';
  }

  function clampScore(score) {
    var n = Math.round(Number(score));
    if (!Number.isFinite(n)) return null;
    if (n < MIN_SCORE) return MIN_SCORE;
    if (n > MAX_SCORE) return MAX_SCORE;
    return n;
  }

  function truncateNote(note) {
    if (note == null || note === '') return '';
    return Array.from(String(note)).slice(0, MAX_NOTE_CODEPOINTS).join('');
  }

  function isSafeRelativePath(path) {
    if (path === undefined || path === null || path === '') return true;
    var s = String(path);
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) return false;
    if (s.startsWith('//') || s.startsWith('/')) return false;
    if (/(^|[\\/])\.\.([\\/]|$)/.test(s)) return false;
    return true;
  }

  function cleanup() {
    while (state.cleanupFns.length) {
      var fn = state.cleanupFns.pop();
      try { fn(); } catch (_) {}
    }
  }

  function init(options) {
    options = options || {};
    if (options.gameId) state.gameId = String(options.gameId);
    writeSafeVars(state.safeArea);
    if (state.initialized) return Promise.resolve();
    state.initialized = true;

    root.addEventListener('pagehide', cleanup);

    if (!hasSdk()) return Promise.resolve();

    return (async function () {
      try {
        if (await isSupport('onContainerChange')) {
          var offContainer = root.toy.onContainerChange(function (next) {
            applyContainerState(next);
          });
          if (typeof offContainer === 'function') state.cleanupFns.push(offContainer);
        }
      } catch (err) {
        console.warn('[ToyBridge] onContainerChange failed', err);
      }

      try {
        if (await isSupport('getContainerState')) {
          var current = await root.toy.getContainerState();
          applyContainerState(current);
        }
      } catch (err) {
        console.warn('[ToyBridge] getContainerState failed', err);
      }

      try {
        if ((options.orientation || options.immersive !== undefined) && await isSupport('setContainerMode')) {
          var req = {};
          if (options.orientation) req.orientation = options.orientation;
          if (options.immersive !== undefined) req.immersive = !!options.immersive;
          // Promise<void> only confirms dispatch; actual state arrives via onContainerChange.
          root.toy.setContainerMode(req).catch(function () {});
        }
      } catch (err) {
        console.warn('[ToyBridge] setContainerMode failed', err);
      }

      if (typeof options.onPageClose === 'function') {
        try {
          if (await isSupport('onPageClose')) {
            var offClose = root.toy.onPageClose(function () {
              try { options.onPageClose(); } catch (_) {}
            });
            if (typeof offClose === 'function') state.cleanupFns.push(offClose);
          }
        } catch (err) {
          console.warn('[ToyBridge] onPageClose failed', err);
        }
      }
    })();
  }

  async function submitScore(req) {
    req = req || {};
    var board = normalizeBoard(req.board);
    var score = clampScore(req.score);
    var scoreNote = truncateNote(req.scoreNote);
    if (score === null) return { ok: false, reason: 'invalid_param' };

    var prev = readSubmittedMax(board);
    if (!req.force && prev !== null && score <= prev) {
      return { ok: false, reason: 'skipped_not_higher', score: prev };
    }

    if (!hasSdk() || !(await isSupport('submitScore'))) {
      return { ok: false, reason: 'unsupported' };
    }

    if (Date.now() < state.rateLimitUntil) {
      return { ok: false, reason: 'rate_limited', rateLimited: true };
    }

    try {
      var payload = { board: board, score: score };
      if (scoreNote) payload.scoreNote = scoreNote;
      var res = await root.toy.submitScore(payload);
      resetRateLimitBackoff();
      var accepted = (res && Number.isSafeInteger(res.score)) ? res.score : score;
      writeSubmittedMax(board, Math.max(prev === null ? accepted : prev, accepted, score));
      return { ok: true, score: accepted };
    } catch (error) {
      if (isRateLimitedError(error)) {
        recordRateLimit();
        return { ok: false, reason: 'rate_limited', rateLimited: true, error: error };
      }
      return { ok: false, reason: (error && error.type) || 'error', error: error };
    }
  }

  async function getRankBoard(req) {
    req = req || {};
    var board = normalizeBoard(req.board);
    var period = normalizePeriod(req.period);
    var limit = Number.isInteger(req.limit) && req.limit > 0 ? Math.min(100, req.limit) : 50;
    var withScoreNote = req.withScoreNote !== false;
    var key = board + ':' + period;
    var cached = rankCache[key];
    var now = Date.now();

    if (cached && now - cached.ts < RANK_CACHE_MS) {
      return cached.data;
    }

    if (!hasSdk()) {
      return { ok: false, reason: 'no_sdk', total: null, list: [] };
    }

    if (now < state.rateLimitUntil) {
      if (cached) return Object.assign({}, cached.data, { rateLimited: true });
      return { ok: false, reason: 'rate_limited', rateLimited: true, total: null, list: [] };
    }

    var params = { board: board, period: period, limit: limit, withScoreNote: withScoreNote };

    try {
      if (await isSupport('getRankInfo')) {
        try {
          var info = await root.toy.getRankInfo(params);
          resetRateLimitBackoff();
          var infoData = {
            ok: true,
            total: Number.isFinite(info && info.total) ? info.total : null,
            list: Array.isArray(info && info.list) ? info.list : []
          };
          rankCache[key] = { ts: Date.now(), data: infoData };
          return infoData;
        } catch (err) {
          if (!err || err.type !== 'unsupported') {
            throw err;
          }
          // Host page too old for getRankInfo: fall back to getRankList below.
        }
      }

      if (await isSupport('getRankList')) {
        var list = await root.toy.getRankList(params);
        resetRateLimitBackoff();
        var listData = {
          ok: true,
          total: null,
          list: Array.isArray(list) ? list : []
        };
        rankCache[key] = { ts: Date.now(), data: listData };
        return listData;
      }

      return { ok: false, reason: 'unsupported', total: null, list: [] };
    } catch (error) {
      if (isRateLimitedError(error)) {
        recordRateLimit();
        if (cached) return Object.assign({}, cached.data, { rateLimited: true });
        return { ok: false, reason: 'rate_limited', rateLimited: true, total: null, list: [] };
      }
      if (cached) return Object.assign({}, cached.data, { stale: true, error: error });
      return { ok: false, reason: (error && error.type) || 'error', total: null, list: [], error: error };
    }
  }

  async function getMyRank(req) {
    req = req || {};
    var board = normalizeBoard(req.board);
    var period = normalizePeriod(req.period);
    var withScoreNote = req.withScoreNote !== false;

    if (!hasSdk() || !(await isSupport('getMyRank'))) {
      return { ok: false, reason: hasSdk() ? 'unsupported' : 'no_sdk', ranked: false, rank: 0, score: 0, scoreNote: '' };
    }

    if (Date.now() < state.rateLimitUntil) {
      return { ok: false, reason: 'rate_limited', rateLimited: true, ranked: false, rank: 0, score: 0, scoreNote: '' };
    }

    try {
      var res = await root.toy.getMyRank({ board: board, period: period, withScoreNote: withScoreNote });
      resetRateLimitBackoff();
      return {
        ok: true,
        ranked: Boolean(res && res.ranked),
        rank: Number(res && res.rank) || 0,
        score: Number(res && res.score) || 0,
        scoreNote: (res && res.scoreNote) ? String(res.scoreNote) : ''
      };
    } catch (error) {
      if (isRateLimitedError(error)) {
        recordRateLimit();
        return { ok: false, reason: 'rate_limited', rateLimited: true, ranked: false, rank: 0, score: 0, scoreNote: '', error: error };
      }
      return {
        ok: false,
        reason: (error && error.type) || 'error',
        ranked: false,
        rank: 0,
        score: 0,
        scoreNote: '',
        error: error
      };
    }
  }

  function ensureBase64Under2MB(canvas, preferredMime) {
    if (!canvas || typeof canvas.toDataURL !== 'function') return '';
    var mime = preferredMime === 'image/png' ? 'image/jpeg' : (preferredMime || 'image/jpeg');
    var data = canvas.toDataURL(mime, 0.88);
    if (data.length <= TARGET_IMAGE_BASE64_LEN) return data;

    data = canvas.toDataURL('image/jpeg', 0.76);
    if (data.length <= TARGET_IMAGE_BASE64_LEN) return data;

    var scaled = root.document.createElement('canvas');
    scaled.width = Math.max(1, Math.round(canvas.width * 0.75));
    scaled.height = Math.max(1, Math.round(canvas.height * 0.75));
    var sctx = scaled.getContext('2d');
    if (sctx) sctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    data = scaled.toDataURL('image/jpeg', 0.74);
    if (data.length <= MAX_IMAGE_BASE64_LEN) return data;

    return scaled.toDataURL('image/jpeg', 0.58);
  }

  async function getQrCode(req) {
    req = req || {};
    var path = req.path ? String(req.path) : '';
    var size = req.size === undefined ? 240 : Number(req.size);
    if (!Number.isInteger(size) || size < 80 || size > 1024) {
      return { ok: false, reason: 'invalid_param' };
    }
    if (!isSafeRelativePath(path)) {
      return { ok: false, reason: 'invalid_param' };
    }
    var key = path + ':' + size;
    if (qrCache[key]) return qrCache[key];

    if (!hasSdk() || !(await isSupport('getQrCode'))) {
      return { ok: false, reason: hasSdk() ? 'unsupported' : 'no_sdk' };
    }

    try {
      var args = { size: size };
      if (path) args.path = path;
      var res = await root.toy.getQrCode(args);
      if (res && res.base64) {
        var entry = { ok: true, base64: res.base64, url: res.url || '' };
        qrCache[key] = entry;
        return entry;
      }
      return { ok: false, reason: 'empty' };
    } catch (error) {
      return { ok: false, reason: (error && error.type) || 'error', error: error };
    }
  }

  async function share(req) {
    req = req || {};
    var path = req.path ? String(req.path) : 'index.html';
    if (!isSafeRelativePath(path)) return { ok: false, reason: 'invalid_param' };
    if (!hasSdk() || !(await isSupport('share'))) {
      return { ok: false, reason: hasSdk() ? 'unsupported' : 'no_sdk' };
    }
    try {
      await root.toy.share({ path: path });
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: (error && error.type) || 'error', error: error };
    }
  }

  async function sharePicture(base64Data) {
    if (!base64Data || typeof base64Data !== 'string') return { ok: false, reason: 'invalid_param' };
    if (base64Data.length > MAX_IMAGE_BASE64_LEN) return { ok: false, reason: 'too_large' };
    if (!hasSdk() || !(await isSupport('sharePicture'))) {
      return { ok: false, reason: hasSdk() ? 'unsupported' : 'no_sdk' };
    }
    try {
      await root.toy.sharePicture({ base64Data: base64Data });
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: (error && error.type) || 'error', error: error };
    }
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mimeMatch = (parts[0] || '').match(/data:([^;]+);base64/);
    var mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    var binary = atob(parts[1] || '');
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  async function savePoster(base64Data, filename, hintMsg) {
    if (!base64Data || typeof base64Data !== 'string') return { ok: false, reason: 'invalid_param' };
    if (await isSupport('saveImageToAlbum')) {
      try {
        var res = await root.toy.saveImageToAlbum({
          base64Data: base64Data,
          hintMsg: hintMsg || '需要相册权限来保存战绩海报'
        });
        return { ok: true, mode: 'album', localPath: res && res.localPath };
      } catch (error) {
        return { ok: false, reason: (error && error.type) || 'error', error: error };
      }
    }

    try {
      var blob = dataUrlToBlob(base64Data);
      var url = URL.createObjectURL(blob);
      var a = root.document.createElement('a');
      a.href = url;
      a.download = filename || 'poster.jpg';
      a.style.display = 'none';
      root.document.body.appendChild(a);
      a.click();
      root.setTimeout(function () {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1500);
      return { ok: true, mode: 'download' };
    } catch (error) {
      return { ok: false, reason: 'download_failed', error: error };
    }
  }

  root.ToyBridge = {
    hasSdk: hasSdk,
    isSupport: isSupport,
    init: init,
    getSafeArea: getSafeArea,
    onSafeAreaChange: onSafeAreaChange,
    submitScore: submitScore,
    getRankBoard: getRankBoard,
    getMyRank: getMyRank,
    ensureBase64Under2MB: ensureBase64Under2MB,
    getQrCode: getQrCode,
    share: share,
    sharePicture: sharePicture,
    savePoster: savePoster
  };
})(typeof window !== 'undefined' ? window : globalThis);
