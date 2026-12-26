/* OKHSL Green Tone Adjuster — shared across all 21 themes */
(function () {
  var STORAGE_KEY = 'dvj-green-tone';

  var THEME_TONES = {
    green: { h: 128, s: 100, l: 65 },
    modern: { h: 128, s: 100, l: 65 },
    brutalist: { h: 128, s: 100, l: 65 },
    avantgarde: { h: 128, s: 100, l: 65 },
    elegant: { h: 128, s: 100, l: 65 },
    retro: { h: 128, s: 100, l: 65 },
    glass: { h: 128, s: 100, l: 65 },
    pastel: { h: 128, s: 100, l: 65 },
    sakura: { h: 5, s: 79, l: 60 },
    bauhaus: { h: 128, s: 100, l: 65 },
    terminal: { h: 128, s: 100, l: 65 },
    neon: { h: 128, s: 100, l: 65 },
    'high-contrast': { h: 128, s: 100, l: 65 },
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function linearToSrgb(c) {
    c = clamp(c, 0, 1);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  function oklabToLinearSrgb(L, a, b) {
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_;
    var m = m_ * m_ * m_;
    var s = s_ * s_ * s_;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ];
  }

  function computeMaxSaturation(a, b) {
    var k0, k1, k2, k3, k4, wl, wm, ws;
    if (-1.88170328 * a - 0.80936493 * b > 1) {
      k0 = 1.19086277; k1 = 1.76576728; k2 = 0.59662641; k3 = 0.75515197; k4 = 0.56771245;
      wl = 4.0767416621; wm = -3.3077115913; ws = 0.2309699292;
    } else if (1.81444104 * a - 1.19445276 * b > 1) {
      k0 = 0.73956515; k1 = -0.45954404; k2 = 0.08285427; k3 = 0.12541070; k4 = 0.14503204;
      wl = -1.2684380046; wm = 2.6097574011; ws = -0.3413193965;
    } else {
      k0 = 1.35733652; k1 = -0.00915799; k2 = -1.15130210; k3 = -0.50559606; k4 = 0.00692167;
      wl = -0.0041960863; wm = -0.7034186147; ws = 1.7076147010;
    }
    var S = k0 + k1 * a + k2 * b + k3 * a * a + k4 * a * b;
    var k_l = 0.3963377774 * a + 0.2158037573 * b;
    var k_m = -0.1055613458 * a - 0.0638541728 * b;
    var k_s = -0.0894841775 * a - 1.2914855480 * b;
    var l_ = 1 + S * k_l, m_ = 1 + S * k_m, s_ = 1 + S * k_s;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    var l_dS = 3 * k_l * l_ * l_, m_dS = 3 * k_m * m_ * m_, s_dS = 3 * k_s * s_ * s_;
    var l_dS2 = 6 * k_l * k_l * l_, m_dS2 = 6 * k_m * k_m * m_, s_dS2 = 6 * k_s * k_s * s_;
    var f = wl * l + wm * m + ws * s;
    var f1 = wl * l_dS + wm * m_dS + ws * s_dS;
    var f2 = wl * l_dS2 + wm * m_dS2 + ws * s_dS2;
    return S - (f * f1) / (f1 * f1 - 0.5 * f * f2);
  }

  function findCusp(a, b) {
    var S = computeMaxSaturation(a, b);
    var rgb = oklabToLinearSrgb(1, S * a, S * b);
    var L_cusp = Math.cbrt(1 / Math.max(rgb[0], rgb[1], rgb[2]));
    return [L_cusp, L_cusp * S];
  }

  function findGamutIntersection(a, b, L1, C1, L0) {
    var cusp = findCusp(a, b);
    var t;
    if ((L1 - L0) * cusp[1] - (cusp[0] - L0) * C1 <= 0) {
      t = (cusp[1] * L0) / (C1 * cusp[0] + cusp[1] * (L0 - L1));
    } else {
      t = (cusp[1] * (L0 - 1)) / (C1 * (cusp[0] - 1) + cusp[1] * (L0 - L1));
      var dL = L1 - L0, dC = C1;
      var k_l = 0.3963377774 * a + 0.2158037573 * b;
      var k_m = -0.1055613458 * a - 0.0638541728 * b;
      var k_s = -0.0894841775 * a - 1.2914855480 * b;
      var l_dt = dL + dC * k_l, m_dt = dL + dC * k_m, s_dt = dL + dC * k_s;
      var L = L0 * (1 - t) + t * L1, C = t * C1;
      var l_ = L + C * k_l, m_ = L + C * k_m, s_ = L + C * k_s;
      var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
      var ldt = 3 * l_dt * l_ * l_, mdt = 3 * m_dt * m_ * m_, sdt = 3 * s_dt * s_ * s_;
      var ldt2 = 6 * l_dt * l_dt * l_, mdt2 = 6 * m_dt * m_dt * m_, sdt2 = 6 * s_dt * s_dt * s_;
      var r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s - 1;
      var r1 = 4.0767416621 * ldt - 3.3077115913 * mdt + 0.2309699292 * sdt;
      var r2 = 4.0767416621 * ldt2 - 3.3077115913 * mdt2 + 0.2309699292 * sdt2;
      var u_r = r1 / (r1 * r1 - 0.5 * r * r2);
      var t_r = u_r >= 0 ? -r * u_r : 1e6;
      var g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s - 1;
      var g1 = -1.2684380046 * ldt + 2.6097574011 * mdt - 0.3413193965 * sdt;
      var g2 = -1.2684380046 * ldt2 + 2.6097574011 * mdt2 - 0.3413193965 * sdt2;
      var u_g = g1 / (g1 * g1 - 0.5 * g * g2);
      var t_g = u_g >= 0 ? -g * u_g : 1e6;
      var bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s - 1;
      var bl1 = -0.0041960863 * ldt - 0.7034186147 * mdt + 1.7076147010 * sdt;
      var bl2 = -0.0041960863 * ldt2 - 0.7034186147 * mdt2 + 1.7076147010 * sdt2;
      var u_b = bl1 / (bl1 * bl1 - 0.5 * bl * bl2);
      var t_b = u_b >= 0 ? -bl * u_b : 1e6;
      t += Math.min(t_r, t_g, t_b);
    }
    return t;
  }

  function getCs(L, a_, b_) {
    var cusp = findCusp(a_, b_);
    var C_max = findGamutIntersection(a_, b_, L, 1, L);
    var st0 = cusp[1] / cusp[0];
    var st1 = cusp[1] / (1 - cusp[0]);
    var k = C_max / Math.min(L * st0, (1 - L) * st1);
    var S_mid = 0.11516993 + 1 / (7.44778970 + 4.15901240 * b_ + a_ * (-2.19557347 + 1.75198401 * b_ + a_ * (-2.13704948 - 10.02301043 * b_ + a_ * (-4.24894561 + 5.38770819 * b_ + 4.69891013 * a_))));
    var T_mid = 0.11239642 + 1 / (1.61320320 - 0.68124379 * b_ + a_ * (0.40370612 + 0.90148123 * b_ + a_ * (-0.27087943 + 0.61223990 * b_ + a_ * (0.00299215 - 0.45399568 * b_ - 0.14661872 * a_))));
    var C_a = L * S_mid, C_b = (1 - L) * T_mid;
    var C_mid = 0.9 * k * Math.sqrt(Math.sqrt(1 / (1 / (C_a * C_a * C_a * C_a) + 1 / (C_b * C_b * C_b * C_b))));
    var C_a0 = L * 0.4, C_b0 = (1 - L) * 0.8;
    var C_0 = Math.sqrt(1 / (1 / (C_a0 * C_a0) + 1 / (C_b0 * C_b0)));
    return [C_0, C_mid, C_max];
  }

  function toeInv(x) {
    var k_1 = 0.206, k_2 = 0.03, k_3 = (1 + k_1) / (1 + k_2);
    return (x * x + k_1 * x) / (k_3 * (x + k_2));
  }

  function okhslToRgb(hDeg, sPct, lPct) {
    var h = ((hDeg % 360) + 360) % 360;
    var s = clamp(sPct / 100, 0, 1);
    var l = clamp(lPct / 100, 0, 1);
    if (l >= 1) return [255, 255, 255];
    if (l <= 0) return [0, 0, 0];
    var a_ = Math.cos((h * Math.PI) / 180);
    var b_ = Math.sin((h * Math.PI) / 180);
    var L = toeInv(l);
    var C = 0;
    if (s > 0) {
      var cs = getCs(L, a_, b_);
      var C_0 = cs[0], C_mid = cs[1], C_max = cs[2];
      if (s < 0.8) {
        var t = 1.25 * s;
        var k_1 = 0.8 * C_0;
        var k_2 = 1 - k_1 / C_mid;
        C = (t * k_1) / (1 - k_2 * t);
      } else {
        var t2 = 5 * (s - 0.8);
        var k_0 = C_mid;
        var k_1b = (0.2 * C_mid * C_mid * 1.25 * 1.25) / C_0;
        var k_2b = 1 - k_1b / (C_max - C_mid);
        C = k_0 + (t2 * k_1b) / (1 - k_2b * t2);
      }
    }
    var lin = oklabToLinearSrgb(L, C * a_, C * b_);
    return lin.map(function (c) {
      return Math.round(linearToSrgb(c) * 255);
    });
  }

  function rgbToHex(rgb) {
    return (
      '#' +
      rgb
        .map(function (v) {
          return v.toString(16).padStart(2, '0');
        })
        .join('')
    );
  }

  function srgbToLinear(c) {
    c = clamp(c, 0, 1);
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function linearSrgbToOklab(r, g, b) {
    var l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    var m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    var s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    var l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
    return [
      0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
      1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
      0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    ];
  }

  function toe(x) {
    var k_1 = 0.206, k_2 = 0.03, k_3 = (1 + k_1) / (1 + k_2);
    return 0.5 * (k_3 * x - k_1 + Math.sqrt((k_3 * x - k_1) * (k_3 * x - k_1) + 4 * k_2 * k_3 * x));
  }

  function rgbToOkhsl(r255, g255, b255) {
    var r = srgbToLinear(r255 / 255);
    var g = srgbToLinear(g255 / 255);
    var b = srgbToLinear(b255 / 255);
    var lab = linearSrgbToOklab(r, g, b);
    var L = lab[0], a = lab[1], b_ = lab[2];
    var C = Math.sqrt(a * a + b_ * b_);
    var h = (Math.atan2(b_, a) * 180 / Math.PI + 360) % 360;
    var s = 0;
    if (C > 1e-5) {
      var cs = getCs(L, a / C, b_ / C);
      var C_0 = cs[0], C_mid = cs[1], C_max = cs[2];
      if (C < C_mid) {
        var k_1 = 0.8 * C_0;
        var k_2 = 1 - k_1 / C_mid;
        s = (C / (k_1 + k_2 * C)) * 0.8;
      } else {
        var k_0 = C_mid;
        var k_1b = (0.2 * C_mid * C_mid * 1.25 * 1.25) / C_0;
        var k_2b = 1 - k_1b / (C_max - C_mid);
        var t = (C - k_0) / (k_1b + k_2b * (C - k_0));
        s = 0.8 + 0.2 * t;
      }
    }
    var l = toe(L);
    return {
      h: Math.round(h) % 360,
      s: clamp(Math.round(s * 100), 0, 100),
      l: clamp(Math.round(l * 100), 10, 90),
    };
  }

  function parseColorToRgb(input) {
    if (typeof input !== 'string') return null;
    var str = input.trim();
    if (!str) return null;

    // #rgb or #rrggbb
    var hexMatch = str.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
      var h = hexMatch[1];
      if (h.length === 3) {
        h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      }
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    // rgb(r, g, b), rgba(r, g, b, a), rgb(r g b), "r, g, b", "r g b"
    var rgbMatch = str.match(
      /^(?:rgba?\(\s*)?(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,\/]\s*[\d.]+%?)?\s*\)?$/i
    );
    if (!rgbMatch) return null;
    var r = Number(rgbMatch[1]);
    var g = Number(rgbMatch[2]);
    var b = Number(rgbMatch[3]);
    if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) return null;
    return [r, g, b];
  }

  function okhslToHex(h, s, l) {
    return rgbToHex(okhslToRgb(h, s, l));
  }

  function relativeLuminance(rgb) {
    var lin = rgb.map(function (v) {
      var c = v / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function getSavedTone() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (
        typeof parsed.h === 'number' &&
        typeof parsed.s === 'number' &&
        typeof parsed.l === 'number'
      ) {
        return {
          h: clamp(Math.round(parsed.h), 0, 360),
          s: clamp(Math.round(parsed.s), 0, 100),
          l: clamp(Math.round(parsed.l), 10, 90),
        };
      }
    } catch (e) {}
    return null;
  }

  function getCurrentThemeId() {
    var link = document.getElementById('theme-stylesheet');
    if (!link) return 'modern';
    var href = link.getAttribute('href') || '';
    var m = href.match(/\/themes\/([^.]+)\.css/);
    return m ? m[1] : 'modern';
  }

  function getProposedTone(themeId) {
    return THEME_TONES[themeId] || THEME_TONES.modern;
  }

  // Themes whose main page backdrop is intentionally green (others keep their own non-green background)
  var GREEN_BODY_THEMES = {
    green: true,
    glass: true,
    pastel: true,
    sakura: true,
  };

  function contrastRatio(lum1, lum2) {
    var lighter = Math.max(lum1, lum2);
    var darker = Math.min(lum1, lum2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function pickInkColor(rgb) {
    var lum = relativeLuminance(rgb);
    var darkLum = relativeLuminance([10, 18, 12]); // #0a120c
    var whiteLum = 1;
    return contrastRatio(lum, darkLum) >= contrastRatio(lum, whiteLum)
      ? '#0a120c'
      : '#ffffff';
  }

  function buildOverrideCss(tone, themeId) {
    var baseRgb = okhslToRgb(tone.h, tone.s, tone.l);
    var base = rgbToHex(baseRgb);
    var bright = okhslToHex(tone.h, clamp(tone.s, 0, 100), clamp(tone.l + 10, 12, 92));
    var rich = okhslToHex(tone.h, clamp(tone.s, 0, 100), clamp(tone.l - 10, 8, 85));
    var deep = okhslToHex(tone.h, clamp(tone.s * 0.96, 0, 100), clamp(tone.l - 22, 6, 75));
    var dark = okhslToHex(tone.h, clamp(tone.s * 0.9, 0, 100), clamp(tone.l - 34, 5, 65));
    var inkOnBase = pickInkColor(baseRgb);
    var isLightInk = inkOnBase === '#ffffff';
    var innerBg = isLightInk ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.16)';
    var innerBorder = isLightInk ? 'rgba(255, 255, 255, 0.38)' : 'rgba(10, 18, 12, 0.35)';
    var pillBg = isLightInk ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.82)';

    var rules = [
      'html[data-custom-tone="true"] {',
      '  --flyer-base: ' + base + ' !important;',
      '  --flyer-rich: ' + rich + ' !important;',
      '  --flyer-deep: ' + deep + ' !important;',
      '  --flyer-dark: ' + dark + ' !important;',
      '}',
    ];

    if (GREEN_BODY_THEMES[themeId]) {
      rules.push(
        'html[data-custom-tone="true"] body {',
        '  background: linear-gradient(155deg, ' + bright + ' 0%, ' + base + ' 52%, ' + deep + ' 100%) !important;',
        '}',
        'html[data-custom-tone="true"][data-color-mode="dark"] body {',
        '  background: linear-gradient(155deg, ' + deep + ' 0%, ' + dark + ' 60%, #050a07 100%) !important;',
        '}'
      );
    }

    rules.push(
      'html[data-custom-tone="true"] header,',
      'html[data-custom-tone="true"] footer {',
      '  border-color: ' + base + ' !important;',
      '}',
      'html[data-custom-tone="true"] header .rounded-sm {',
      '  background: ' + base + ' !important;',
      '  border-color: ' + deep + ' !important;',
      '}',
      'html[data-custom-tone="true"] header .rounded-sm svg {',
      '  stroke: ' + inkOnBase + ' !important;',
      '}',
      'html[data-custom-tone="true"] header a[aria-current="true"] {',
      '  background: ' + base + ' !important;',
      '  color: #ffffff !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child {',
      '  background: linear-gradient(135deg, ' + bright + ' 0%, ' + base + ' 58%, ' + rich + ' 100%) !important;',
      '  color: ' + inkOnBase + ' !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child > div {',
      '  background: ' + innerBg + ' !important;',
      '  border-color: ' + innerBorder + ' !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child h1,',
      'html[data-custom-tone="true"] article > div:first-child p {',
      '  color: ' + inkOnBase + ' !important;',
      '  text-shadow: none !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child .h-0\\.5 {',
      '  background: ' + inkOnBase + ' !important;',
      '  box-shadow: none !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child p.rounded-full,',
      'html[data-custom-tone="true"] article > div:first-child .h-12.w-12 {',
      '  background: ' + pillBg + ' !important;',
      '  border-color: ' + inkOnBase + ' !important;',
      '  color: ' + inkOnBase + ' !important;',
      '  box-shadow: none !important;',
      '}',
      'html[data-custom-tone="true"] article > div:first-child .h-12.w-12 svg {',
      '  stroke: ' + inkOnBase + ' !important;',
      '}',
      'html[data-custom-tone="true"] article blockquote {',
      '  border-left-color: ' + base + ' !important;',
      '}',
      'html[data-custom-tone="true"] article a[target="_blank"].inline-flex:not([href*="apps.apple.com"]):not([href*="play.google.com"]) {',
      '  background: ' + base + ' !important;',
      '  color: #ffffff !important;',
      '  border-color: ' + dark + ' !important;',
      '}',
      'html[data-custom-tone="true"] article a[target="_blank"].inline-flex:not([href*="apps.apple.com"]):not([href*="play.google.com"]):hover {',
      '  background: ' + rich + ' !important;',
      '}',
      'html[data-custom-tone="true"] article section span.rounded {',
      '  border-color: ' + base + ' !important;',
      '}'
    );

    return rules.join('\n');
  }

  function applyCustomTone(tone, themeId) {
    var activeTheme = themeId || getCurrentThemeId();
    var styleEl = document.getElementById('custom-tone-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'custom-tone-style';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildOverrideCss(tone, activeTheme);
    document.documentElement.setAttribute('data-custom-tone', 'true');
  }

  function clearCustomTone() {
    var styleEl = document.getElementById('custom-tone-style');
    if (styleEl) styleEl.textContent = '';
    document.documentElement.removeAttribute('data-custom-tone');
  }

  // Expose minimal API for <head> and interactive UI
  window.dvjOkhsl = {
    STORAGE_KEY: STORAGE_KEY,
    THEME_TONES: THEME_TONES,
    okhslToRgb: okhslToRgb,
    okhslToHex: okhslToHex,
    rgbToOkhsl: rgbToOkhsl,
    parseColorToRgb: parseColorToRgb,
    getSavedTone: getSavedTone,
    getCurrentThemeId: getCurrentThemeId,
    getProposedTone: getProposedTone,
    applyCustomTone: applyCustomTone,
    clearCustomTone: clearCustomTone,
  };

  // Immediately restore custom tone before paint if saved
  var saved = getSavedTone();
  if (saved) applyCustomTone(saved);
})();
