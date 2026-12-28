(function (root) {
  'use strict';

  var STORAGE_KEY = 'arcade_lang';
  var CJK_RE = /[\u4e00-\u9fff]/;
  var SUBSET_FONT_RE = /(GameFont|NotoSansSC[^,"']*)/i;
  var LATIN_FALLBACK = '"Plus Jakarta Sans", "Segoe UI", "Helvetica Neue", Arial, ';

  var registry = {};
  var listeners = [];
  var activeId = null;

  function detectLang() {
    try {
      var params = new URLSearchParams(root.location.search);
      var q = (params.get('lang') || '').toLowerCase();
      if (q === 'zh' || q === 'en') return q;
    } catch (_) {}
    try {
      var saved = root.localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (_) {}
    var nav = (root.navigator && (root.navigator.language || (root.navigator.languages && root.navigator.languages[0]))) || 'en';
    return /^zh\b/i.test(nav) ? 'zh' : 'en';
  }

  var lang = detectLang();
  root.__arcadeUntranslated = root.__arcadeUntranslated || new Set();

  function syncDocumentMeta() {
    if (!root.document) return;
    root.document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    var entry = activeId && registry[activeId];
    if (entry) {
      root.document.title = lang === 'zh' ? (entry.titleZh || root.document.title) : (entry.titleEn || root.document.title);
    }
  }

  function applyPatterns(text, entry) {
    var out = text;
    if (entry && entry.patterns) {
      for (var i = 0; i < entry.patterns.length; i++) {
        var rule = entry.patterns[i];
        out = out.replace(rule[0], rule[1]);
      }
    }
    return out;
  }

  function translateSingle(raw, entry) {
    if (!raw || !CJK_RE.test(raw)) return raw;
    var exact = entry && entry.exact;
    if (exact && Object.prototype.hasOwnProperty.call(exact, raw)) return exact[raw];
    var m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var lead = m ? m[1] : '';
    var core = m ? m[2] : raw;
    var trail = m ? m[3] : '';
    if (exact && Object.prototype.hasOwnProperty.call(exact, core)) {
      return lead + exact[core] + trail;
    }

    // Try pattern replacements on the full string first
    var res = applyPatterns(core, entry);
    if (!CJK_RE.test(res)) return lead + res + trail;

    // Try splitting composite HUD strings separated by '  ·  ', ' · ', '   ', ' | '
    var delims = ['  ·  ', ' · ', '·', '   ', '  ', ' | ', '|', ' / '];
    for (var d = 0; d < delims.length; d++) {
      var sep = delims[d];
      if (core.indexOf(sep) !== -1) {
        var parts = core.split(sep);
        if (parts.length > 1) {
          var mapped = parts.map(function (p) {
            if (!p || !CJK_RE.test(p)) return p;
            var pm = p.match(/^(\s*)([\s\S]*?)(\s*)$/);
            var pc = pm ? pm[2] : p;
            if (exact && Object.prototype.hasOwnProperty.call(exact, pc)) {
              return (pm ? pm[1] : '') + exact[pc] + (pm ? pm[3] : '');
            }
            var pr = applyPatterns(pc, entry);
            return (pm ? pm[1] : '') + pr + (pm ? pm[3] : '');
          });
          var joined = mapped.join(sep);
          if (!CJK_RE.test(joined)) return lead + joined + trail;
          res = joined;
        }
      }
    }

    // Fallback: apply ordered token substitutions (longest first in dictionary)
    if (entry && entry.tokens) {
      var tOut = res;
      for (var k = 0; k < entry.tokens.length; k++) {
        var pair = entry.tokens[k];
        if (tOut.indexOf(pair[0]) !== -1) {
          tOut = tOut.split(pair[0]).join(pair[1]);
        }
      }
      res = tOut;
    }

    // Final check for remaining punctuation/fullwidth fixes
    if (!CJK_RE.test(res)) {
      res = res
        .replace(/！/g, '!')
        .replace(/？/g, '?')
        .replace(/，/g, ', ')
        .replace(/。/g, '.')
        .replace(/：/g, ': ')
        .replace(/；/g, '; ')
        .replace(/（/g, ' (')
        .replace(/）/g, ')')
        .replace(/「/g, '"')
        .replace(/」/g, '"')
        .replace(/“/g, '"')
        .replace(/”/g, '"')
        .replace(/～/g, '–')
        .replace(/、/g, ', ');
    }

    if (CJK_RE.test(res)) {
      root.__arcadeUntranslated.add(raw);
    }
    return lead + res + trail;
  }

  function translate(text) {
    if (lang !== 'en' || text == null) return text;
    var s = String(text);
    if (!CJK_RE.test(s)) return s;
    var entry = activeId ? registry[activeId] : null;
    if (s.indexOf('\n') !== -1) {
      return s.split('\n').map(function (line) { return translateSingle(line, entry); }).join('\n');
    }
    return translateSingle(s, entry);
  }

  function patchFont(ctx, wasCJK) {
    var orig = ctx.font;
    if (lang === 'en' && (wasCJK || SUBSET_FONT_RE.test(orig))) {
      var next = orig.replace(SUBSET_FONT_RE, LATIN_FALLBACK + 'sans-serif');
      if (next === orig) {
        next = orig.replace(/(\d+(?:\.\d+)?px\s+)/i, '$1' + LATIN_FALLBACK);
      }
      if (next !== orig) {
        ctx.font = next;
        return orig;
      }
    }
    return null;
  }

  // Wrap CanvasRenderingContext2D methods once
  if (root.CanvasRenderingContext2D && !root.CanvasRenderingContext2D.prototype.__arcadeI18nPatched) {
    var proto = root.CanvasRenderingContext2D.prototype;
    var origFillText = proto.fillText;
    var origStrokeText = proto.strokeText;
    var origMeasureText = proto.measureText;
    proto.__arcadeI18nPatched = true;

    proto.measureText = function (text) {
      var s = text == null ? '' : String(text);
      if (lang === 'en' && CJK_RE.test(s)) {
        var tr = translate(s);
        var savedFont = patchFont(this, true);
        var m = origMeasureText.call(this, tr);
        if (savedFont !== null) this.font = savedFont;
        return m;
      }
      return origMeasureText.call(this, s);
    };

    function drawWrapped(origFn, ctx, text, x, y, maxWidth) {
      var s = text == null ? '' : String(text);
      if (lang === 'en' && CJK_RE.test(s)) {
        var tr = translate(s);
        var savedFont = patchFont(ctx, true);
        var mw = maxWidth;
        if (mw === undefined) {
          var zhW = origMeasureText.call(ctx, s).width;
          var enW = origMeasureText.call(ctx, tr).width;
          var cw = (ctx.canvas && ctx.canvas.width) || 360;
          var safeMax = Math.max(zhW * 1.18, 90);
          // Clamp nicely only for short buttons/labels that might otherwise spill past box edges
          if (s.length <= 14 && enW > safeMax && enW > cw * 0.28) {
            mw = Math.max(safeMax, Math.min(enW, cw * 0.44));
          }
        }
        var args = mw !== undefined ? [tr, x, y, mw] : [tr, x, y];
        var res = origFn.apply(ctx, args);
        if (savedFont !== null) ctx.font = savedFont;
        return res;
      }
      return maxWidth !== undefined ? origFn.call(ctx, s, x, y, maxWidth) : origFn.call(ctx, s, x, y);
    }

    proto.fillText = function (text, x, y, maxWidth) {
      return drawWrapped(origFillText, this, text, x, y, maxWidth);
    };

    proto.strokeText = function (text, x, y, maxWidth) {
      return drawWrapped(origStrokeText, this, text, x, y, maxWidth);
    };
  }

  function setLang(next) {
    var normalized = next === 'zh' ? 'zh' : 'en';
    lang = normalized;
    try { root.localStorage.setItem(STORAGE_KEY, normalized); } catch (_) {}
    if (root.__arcadeUntranslated) root.__arcadeUntranslated.clear();
    syncDocumentMeta();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](lang); } catch (e) { console.error('[ArcadeI18n]', e); }
    }
    try { root.dispatchEvent(new root.Event('resize')); } catch (_) {}
  }

  var api = {
    getLang: function () { return lang; },
    setLang: setLang,
    isEn: function () { return lang === 'en'; },
    translate: translate,
    register: function (gameId, entry) {
      registry[gameId] = entry || {};
      activeId = gameId;
      syncDocumentMeta();
    },
    onChange: function (cb) {
      if (typeof cb === 'function') listeners.push(cb);
    },
    getUntranslated: function () {
      return Array.from(root.__arcadeUntranslated || []);
    }
  };

  root.ArcadeI18n = api;
  syncDocumentMeta();

  root.addEventListener('message', function (e) {
    if (e && e.data && e.data.type === 'arcade:lang' && (e.data.lang === 'zh' || e.data.lang === 'en')) {
      setLang(e.data.lang);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
