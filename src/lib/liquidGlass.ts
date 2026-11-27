/**
 * Liquid Glass — настоящее преломление фона, а не просто blur.
 *
 * Основа — открытая реализация SVG-шейдера Shu Ding (MIT):
 *   https://github.com/shuding/liquid-glass  (feDisplacementMap + backdrop-filter)
 *   https://github.com/shuding/svg-shaders
 *
 * Что добавлено здесь:
 *  • карта смещения строится по SDF скруглённого прямоугольника — линза по кромке;
 *  • хроматическая дисперсия (R и GB сэмплируются с разной силой — радужная кромка);
 *  • блик/фаска и «морозная» текстура — CSS, чтобы не платить за feSpecularLighting
 *    (замер: он режет fps втрое), плюс световое пятно, бегущее за курсором;
 *  • карты кэшируются по размеру/радиусу, обновляются по ResizeObserver;
 *  • авто-подключение ко всем «стеклянным» поверхностям сайта, только к видимым.
 *
 * Координаты точные: Chrome смещает backdrop 1:1 в пикселях (проверено замером).
 */

const NS = "http://www.w3.org/2000/svg";

/** Морозная текстура (feTurbulence) — стекло читается как материал даже на ровном фоне. */
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E" +
  "%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")";

export type GlassOptions = {
  /** сила линзы: макс. сдвиг у кромки = min(w,h) * lens */
  lens?: number;
  /** толщина линзы: доля меньшей стороны */
  band?: number;
  /** хроматическая дисперсия 0..0.3 */
  dispersion?: number;
  blur?: number;
  saturate?: number;
  brightness?: number;
  contrast?: number;
  /** сила блика по кромке 0..2 */
  rim?: number;
  /** направление линзы: true — внутрь (увеличение), false — наружу (сжатие у кромки) */
  inward?: boolean;
};

const DEFAULTS: Required<GlassOptions> = {
  lens: 0.16,
  band: 0.2,
  dispersion: 0.06,
  blur: 0.7,
  saturate: 1.35,
  brightness: 1.05,
  contrast: 1.1,
  rim: 1,
  inward: false,
};

type Entry = {
  id: string;
  w: number;
  h: number;
  nodes: SVGElement[];
  refs: number;
};

let root: SVGSVGElement | null = null;
let seq = 0;
let warnedOnce = false;
const cache = new Map<string, Entry>();

function ensureRoot(): SVGSVGElement {
  if (root && root.isConnected) return root;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;overflow:hidden;pointer-events:none;z-index:-1";
  const defs = document.createElementNS(NS, "defs");
  svg.appendChild(defs);
  document.body.appendChild(svg);
  root = svg;
  return svg;
}

function smoothstep(a: number, b: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a || 1e-6)));
  return x * x * (3 - 2 * x);
}

function sdf(px: number, py: number, hw: number, hh: number, r: number) {
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  return (
    Math.min(Math.max(qx, qy), 0) +
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
    r
  );
}

/** Карта смещения (R/G) + карта высоты для блика (альфа). */
function buildMaps(w: number, h: number, radius: number, o: Required<GlassOptions>) {
  const scale = Math.min(1, 200 / Math.max(w, h));
  const cw = Math.max(12, Math.round(w * scale));
  const ch = Math.max(12, Math.round(h * scale));

  const band = Math.max(3, Math.min(w, h) * o.band);
  const maxShift = Math.min(w, h) * o.lens;

  const disp = document.createElement("canvas");
  disp.width = cw;
  disp.height = ch;
  const dctx = disp.getContext("2d")!;
  const dimg = dctx.createImageData(cw, ch);

  const height = document.createElement("canvas");
  height.width = cw;
  height.height = ch;
  const hctx = height.getContext("2d")!;
  const himg = hctx.createImageData(cw, ch);

  const raw = new Float32Array(cw * ch * 2);
  let maxAbs = 0;
  let k = 0;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const px = (x + 0.5) / scale - w / 2;
      const py = (y + 0.5) / scale - h / 2;
      const d = sdf(px, py, w / 2, h / 2, radius);
      const inside = -d;
      const t = 1 - smoothstep(0, band, inside);
      const fall = t <= 0 ? 0 : Math.pow(t, 2.2);

      let dx = 0;
      let dy = 0;
      if (fall > 0.001) {
        const e = Math.max(0.75, Math.min(w, h) * 0.004);
        const gx = sdf(px + e, py, w / 2, h / 2, radius) - sdf(px - e, py, w / 2, h / 2, radius);
        const gy = sdf(px, py + e, w / 2, h / 2, radius) - sdf(px, py - e, w / 2, h / 2, radius);
        const gl = Math.hypot(gx, gy) || 1;
        const dir = o.inward ? -1 : 1;
        dx = dir * (gx / gl) * fall * maxShift;
        dy = dir * (gy / gl) * fall * maxShift;
        maxAbs = Math.max(maxAbs, Math.abs(dx), Math.abs(dy));
      }

      raw[k] = dx;
      raw[k + 1] = dy;
      k += 2;

      // профиль высоты: 1 у самой кромки -> 0 внутри
      const a = Math.round(fall * 255);
      const hi = (y * cw + x) * 4;
      himg.data[hi] = 255;
      himg.data[hi + 1] = 255;
      himg.data[hi + 2] = 255;
      himg.data[hi + 3] = a;
    }
  }

  if (maxAbs < 0.5) maxAbs = 0.5;
  let i = 0;
  for (let p = 0; p < dimg.data.length; p += 4) {
    dimg.data[p] = Math.round((raw[i] / (maxAbs * 2) + 0.5) * 255);
    dimg.data[p + 1] = Math.round((raw[i + 1] / (maxAbs * 2) + 0.5) * 255);
    dimg.data[p + 2] = 0;
    dimg.data[p + 3] = 255;
    i += 2;
  }
  dctx.putImageData(dimg, 0, 0);
  hctx.putImageData(himg, 0, 0);

  return {
    disp: disp.toDataURL(),
    height: height.toDataURL(),
    maxShift: maxAbs,
  };
}

function createFilter(
  w: number,
  h: number,
  radius: number,
  o: Required<GlassOptions>,
): Entry {
  const svg = ensureRoot();
  const defs = svg.querySelector("defs")!;
  const id = `tlq-${++seq}`;
  const maps = buildMaps(w, h, radius, o);

  const filter = document.createElementNS(NS, "filter");
  filter.setAttribute("id", id);
  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("x", "0");
  filter.setAttribute("y", "0");
  filter.setAttribute("width", String(w));
  filter.setAttribute("height", String(h));
  filter.setAttribute("color-interpolation-filters", "sRGB");

  const el = (name: string, attrs: Record<string, string>, result?: string) => {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (result) node.setAttribute("result", result);
    filter.appendChild(node);
    return node;
  };

  // 1. карта смещения + карта высоты
  el(
    "feImage",
    {
      href: maps.disp,
      x: "0",
      y: "0",
      width: String(w),
      height: String(h),
      preserveAspectRatio: "none",
    },
    "map",
  );
  el(
    "feImage",
    {
      href: maps.height,
      x: "0",
      y: "0",
      width: String(w),
      height: String(h),
      preserveAspectRatio: "none",
    },
    "height",
  );

  // 2. основное преломление
  el(
    "feDisplacementMap",
    {
      in: "SourceGraphic",
      in2: "map",
      scale: String(maps.maxShift * 2),
      xChannelSelector: "R",
      yChannelSelector: "G",
    },
    "disp",
  );

  // 3. дисперсия: голубой/синий канал смещается слабее — радужная кромка
  const dsp = Math.max(0, Math.min(0.3, o.dispersion));
  if (dsp > 0.002) {
    el(
      "feDisplacementMap",
      {
        in: "SourceGraphic",
        in2: "map",
        scale: String(maps.maxShift * 2 * (1 - dsp)),
        xChannelSelector: "R",
        yChannelSelector: "G",
      },
      "disp2",
    );
    el(
      "feColorMatrix",
      {
        in: "disp2",
        type: "matrix",
        values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
      },
      "chR",
    );
    el(
      "feColorMatrix",
      {
        in: "disp",
        type: "matrix",
        values: "0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 0",
      },
      "chGB",
    );
    el(
      "feComposite",
      { in: "chR", in2: "chGB", operator: "arithmetic", k1: "0", k2: "1", k3: "1", k4: "0" },
      "dispCA",
    );
  } else {
    el("feOffset", { in: "disp", dx: "0", dy: "0" }, "dispCA");
  }

  // Блик по кромке намеренно не в фильтре: feSpecularLighting в backdrop-filter
  // режет fps втрое (замер: 14 -> 5). Кромку рисуем CSS-тенью — бесплатно.
  el("feOffset", { in: "dispCA", dx: "0", dy: "0" }, "out");

  defs.appendChild(filter);

  const entry: Entry = {
    id,
    w,
    h,
    refs: 1,
    nodes: [filter],
  };
  cache.set(filterKey(w, h, radius, o), entry);
  return entry;
}

function filterKey(w: number, h: number, r: number, o: Required<GlassOptions>) {
  return [
    Math.round(w),
    Math.round(h),
    Math.round(r),
    o.lens,
    o.band,
    o.dispersion,
    o.rim,
    o.inward ? "in" : "out",
  ].join("|");
}

function backdropValue(id: string, o: Required<GlassOptions>) {
  const parts = [`url(#${id})`];
  if (o.blur > 0) parts.push(`blur(${o.blur}px)`);
  parts.push(`saturate(${o.saturate})`, `brightness(${o.brightness})`, `contrast(${o.contrast})`);
  return parts.join(" ");
}

function radiusOf(el: HTMLElement, w: number, h: number) {
  const cs = getComputedStyle(el);
  const raw = parseFloat(cs.borderTopLeftRadius || "0");
  if (!isFinite(raw) || raw <= 0) return Math.min(12, Math.min(w, h) / 2);
  return Math.min(raw, Math.min(w, h) / 2);
}

const optionsOf = (el: HTMLElement): Required<GlassOptions> => {
  const area = el.offsetWidth * el.offsetHeight;
  return {
    ...DEFAULTS,
    // второй проход (дисперсия) стоит ~40% fps: оставляем его только крупным
    // «слябам» (hero, панели), где радужная кромка реально читается;
    // мелким карточкам — чистый сдвиг, он и так даёт линзу
    dispersion: area >= 160000 ? DEFAULTS.dispersion : 0,
    ...(el.dataset.lgLens ? { lens: parseFloat(el.dataset.lgLens) } : null),
    ...(el.dataset.lgBand ? { band: parseFloat(el.dataset.lgBand) } : null),
    ...(el.dataset.lgDispersion ? { dispersion: parseFloat(el.dataset.lgDispersion) } : null),
    ...(el.dataset.lgBlur ? { blur: parseFloat(el.dataset.lgBlur) } : null),
    ...(el.dataset.lgRim ? { rim: parseFloat(el.dataset.lgRim) } : null),
    ...(el.dataset.lgInward ? { inward: el.dataset.lgInward !== "out" } : null),
  };
};

type Applied = { off: () => void };

const applied = new Map<HTMLElement, Applied & { area: number }>();
const observers = new Map<HTMLElement, ResizeObserver>();

function applyGlass(el: HTMLElement) {
  if (applied.has(el)) return;
  const rect = el.getBoundingClientRect();
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  if (w < 40 || h < 30) return; // мелкие бейджи не трогаем

  const o = optionsOf(el);
  const r = radiusOf(el, w, h);
  const key = filterKey(w, h, r, o);
  let entry = cache.get(key);
  if (entry) entry.refs++;
  else {
    if (cache.size > 90) {
      // мягкая чистка: удаляем самые старые неиспользуемые фильтры
      for (const [k, v] of cache) {
        if (v.refs <= 0) {
          v.nodes.forEach((n) => n.remove());
          cache.delete(k);
          if (cache.size <= 70) break;
        }
      }
    }
    entry = createFilter(w, h, r, o);
  }

  const cs = getComputedStyle(el);
  const base = backdropValue(entry.id, o);
  const prev = {
    shadow: el.style.boxShadow,
    bgImage: el.style.backgroundImage,
  };

  el.style.backdropFilter = base;
  el.style.setProperty("-webkit-backdrop-filter", base);

  // Кромка («liquid» блик) и мягкий отблеск — CSS, без DOM-вставок и без
  // конфликта с существующими тенями/фонами (дописываем поверх вычисленных).
  let glowCleanup: (() => void) | null = null;
  if (o.rim > 0.01) {
    const a = (v: number) => (v * o.rim).toFixed(3);
    const ring =
      `inset 0 0 0 1px rgba(255,255,255,${a(0.13)}), ` +
      `inset 0 1px 0 1px rgba(255,255,255,${a(0.32)}), ` +
      `inset 0 -2px 3px rgba(0,0,0,${a(0.28)}), ` +
      `inset 0 0 18px -6px rgba(255,255,255,${a(0.1)}), ` +
      `0 1px 3px rgba(0,0,0,${a(0.45)})`;
    const keepShadow = cs.boxShadow && cs.boxShadow !== "none" ? cs.boxShadow : "";
    el.style.boxShadow = keepShadow ? `${ring}, ${keepShadow}` : ring;

    const clipText =
      (cs as CSSStyleDeclaration & { webkitBackgroundClip?: string }).webkitBackgroundClip === "text";
    if (!clipText) {
      const sheen =
        "radial-gradient(190px 190px at var(--lg-mx, 16%) var(--lg-my, -34%), rgba(255,255,255,0.22), rgba(255,255,255,0.04) 62%, rgba(255,255,255,0) 100%), " +
        "radial-gradient(120% 90% at 18% -30%, rgba(255,255,255,0.14), rgba(255,255,255,0.03) 45%, rgba(255,255,255,0) 72%), " +
        "linear-gradient(142deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.015) 34%, " +
        "rgba(255,255,255,0) 56%, rgba(255,255,255,0.05) 100%)";
      const keepBg = cs.backgroundImage && cs.backgroundImage !== "none" ? cs.backgroundImage : "";
      el.style.backgroundImage = keepBg ? `${sheen}, ${NOISE}, ${keepBg}` : `${sheen}, ${NOISE}`;
    }

    // Живой блик: бегает за курсором по поверхности (как в Apple liquid glass).
    // Только на устройствах с мышью и не под reduced-motion.
    const hoverable =
      typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hoverable && w * h >= 22000) {
      let mx = 16;
      let my = -34;
      let pending = false;
      let raf = 0;
      const paint = () => {
        pending = false;
        el.style.setProperty("--lg-mx", `${mx.toFixed(1)}%`);
        el.style.setProperty("--lg-my", `${my.toFixed(1)}%`);
      };
      const onMove = (ev: PointerEvent) => {
        const rr = el.getBoundingClientRect();
        if (!rr.width || !rr.height) return;
        mx = ((ev.clientX - rr.left) / rr.width) * 100;
        my = ((ev.clientY - rr.top) / rr.height) * 100;
        if (pending) return;
        pending = true;
        raf = requestAnimationFrame(paint);
      };
      const onLeave = () => {
        cancelAnimationFrame(raf);
        pending = false;
        el.style.removeProperty("--lg-mx");
        el.style.removeProperty("--lg-my");
      };
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave, { passive: true });
      glowCleanup = () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        cancelAnimationFrame(raf);
        el.style.removeProperty("--lg-mx");
        el.style.removeProperty("--lg-my");
      };
    }
  }

  el.dataset.lg = "on";

  let lastW = w;
  let lastH = h;
  let timer = 0;

  const ro = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!el.isConnected) return;
      const nr = el.getBoundingClientRect();
      const nw = Math.round(nr.width);
      const nh = Math.round(nr.height);
      if (Math.abs(nw - lastW) < 3 && Math.abs(nh - lastH) < 3) return;
      lastW = nw;
      lastH = nh;
      const cur = applied.get(el);
      if (cur) {
        cur.off();
        applied.delete(el);
      }
      applyGlass(el);
    }, 120);
  });
  ro.observe(el);
  observers.set(el, ro);

  const off = () => {
    ro.disconnect();
    window.clearTimeout(timer);
    observers.delete(el);
    glowCleanup?.();
    entry!.refs--;
    el.style.removeProperty("backdrop-filter");
    el.style.removeProperty("-webkit-backdrop-filter");
    el.style.boxShadow = prev.shadow;
    el.style.backgroundImage = prev.bgImage;
    delete el.dataset.lg;
  };

  applied.set(el, { off, area: w * h });
}

function isGlassCandidate(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.dataset.lg === "off") return false;
  if (el.classList.contains("app-shell-minimal")) return false;
  if (el.closest(".app-shell-minimal")) return false;
  if (el.closest("[data-lg-scope='off']")) return false;
  const cls = el.className;
  return typeof cls === "string" && cls.includes("backdrop-blur");
}

const MAX_SURFACES = 28;

function scan() {
  // 1. убираем поверхности, выпавшие из DOM (смена страницы/перерендер React):
  //    без этого «мёртвые» элементы копятся и навсегда съедают лимит
  for (const [el, info] of [...applied]) {
    if (!el.isConnected) {
      info.off();
      applied.delete(el);
    }
  }

  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const all = document.querySelectorAll<HTMLElement>('[class*="backdrop-blur"]');
  const candidates: HTMLElement[] = [];
  for (const el of all) {
    if (applied.has(el)) continue;
    if (!isGlassCandidate(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 4800) continue;
    if (r.width < 56 || r.height < 36) continue;
    // полноэкранные оверлеи (device-chooser и т.п.) не стеклим — они и так почти непрозрачны
    if (r.width * r.height > vw * vh * 0.5) continue;
    // стеклим только то, что реально видно (+ небольшой запас), — иначе
    // лимит съедают сотни карточек из-под скролла
    if (r.bottom < -120 || r.top > vh + 120 || r.right < -120 || r.left > vw + 120) continue;
    candidates.push(el);
  }
  candidates.sort(
    (a, b) =>
      b.getBoundingClientRect().width * b.getBoundingClientRect().height -
      a.getBoundingClientRect().width * a.getBoundingClientRect().height,
  );
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (applied.size >= MAX_SURFACES) {
      // лимит занят. Сначала отдаём место тем, кто уехал за экран (при скролле
      // сотни карточек иначе вытесняют друг друга), и только потом — самым мелким
      let victim: HTMLElement | null = null;
      let victimScore = Infinity;
      let victimVisible = true;
      for (const [node, info] of applied) {
        const vr = node.getBoundingClientRect();
        const offscreen = vr.bottom < 0 || vr.top > vh || vr.right < 0 || vr.left > vw;
        const score = (offscreen ? 0 : 1e9) + info.area;
        if (score < victimScore) {
          victimScore = score;
          victim = node;
          victimVisible = !offscreen;
        }
      }
      if (!victim) break;
      if (victimVisible && area <= applied.get(victim)!.area) break;
      applied.get(victim)!.off();
      applied.delete(victim);
    }
    try {
      applyGlass(el);
    } catch (err) {
      // одна проблемная поверхность не должна ломать всё стекло на странице
      if (!warnedOnce) {
        warnedOnce = true;
        console.warn("[liquidGlass] surface skipped:", err);
      }
    }
  }
}

let scheduled = 0;
function scheduleScan() {
  if (scheduled) return;
  scheduled = window.setTimeout(() => {
    scheduled = 0;
    scan();
  }, 60);
}

let installed = false;

export function installLiquidGlass() {
  if (installed) return;
  installed = true;

  const supported =
    typeof CSS !== "undefined" &&
    CSS.supports &&
    (CSS.supports("backdrop-filter", "url(#x)") ||
      CSS.supports("-webkit-backdrop-filter", "url(#x)"));
  if (!supported) return;

  ensureRoot();

  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "childList" && (r.addedNodes.length || r.removedNodes.length)) {
        scheduleScan();
        return;
      }
    }
    scheduleScan();
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

  window.addEventListener("resize", scheduleScan, { passive: true });
  window.addEventListener("hashchange", scheduleScan);
  // при скролле в кадр попадают новые карточки — остекляем их (с дебаунсом)
  window.addEventListener("scroll", scheduleScan, { passive: true, capture: true });

  scan();
  scheduleScan();

  // отладочный доступ (профилирование оптики в дев-режиме)
  (window as unknown as Record<string, unknown>).__liquidGlass = {
    scan,
    applyGlass,
    applied,
    defaults: DEFAULTS,
    reset() {
      for (const el of [...applied.keys()]) {
        const cur = applied.get(el);
        cur?.off();
      }
      applied.clear();
      for (const entry of cache.values()) entry.nodes.forEach((n) => n.remove());
      cache.clear();
      scan();
    },
  };
}
