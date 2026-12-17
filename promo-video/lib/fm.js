/*
  Framer Motion -> HyperFrames bridge.

  Framer Motion (published today as the `motion` package, v12, vendored in lib/motion.js) plays
  animations on the wall clock. HyperFrames renders by seeking a paused timeline to each frame,
  so wall-clock playback would drift or freeze. This bridge keeps Framer Motion's motion model
  (spring physics, its named easings and cubic-bezier curves, interpolate/mix) and lets a paused
  GSAP timeline be the clock. Every frame is a pure function of time, so preview and render match.

  Usage inside a scene (Framer Motion-style options):
    FM.animate(tl, "#card", { scale: [0.6, 1], y: [40, 0] },
               { type: "spring", bounce: 0.35, visualDuration: 0.4, at: 1.5 });
    FM.animate(tl, "#word", { opacity: [0, 1] }, { duration: 0.2, ease: "easeOut", at: 1.5 });
    FM.count(tl, "#num", 0, 73, { at: 2.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] });
*/
(function () {
  const M = window.Motion;
  if (!M || !window.gsap) throw new Error("fm.js needs lib/motion.js and lib/gsap.min.js first");

  const NAMED = {
    linear: (p) => p,
    easeIn: M.easeIn,
    easeOut: M.easeOut,
    easeInOut: M.easeInOut,
    circIn: M.circIn,
    circOut: M.circOut,
    circInOut: M.circInOut,
    backIn: M.backIn,
    backOut: M.backOut,
    backInOut: M.backInOut,
    anticipate: M.anticipate,
  };

  // Framer Motion spring, sampled as a GSAP ease. Cached per option set.
  const springCache = new Map();
  function spring(opts) {
    const key = JSON.stringify(opts);
    if (springCache.has(key)) return springCache.get(key);
    const gen = M.spring({ keyframes: [0, 1], restDelta: 0.0005, restSpeed: 0.001, ...opts });
    const ms = Math.max(16, M.calcGeneratorDuration(gen));
    const out = { ease: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : gen.next(p * ms).value), duration: ms / 1000 };
    springCache.set(key, out);
    return out;
  }

  // Framer Motion `ease` option -> function: a name, a cubic-bezier array, or a function.
  function ease(e) {
    if (typeof e === "function") return e;
    if (Array.isArray(e)) return M.cubicBezier(e[0], e[1], e[2], e[3]);
    if (typeof e === "string" && NAMED[e]) return NAMED[e];
    return M.easeOut;
  }

  // Values that must never overshoot (opacity, colour, blur) even when the move uses a spring.
  const NO_BOUNCE = new Set(["opacity", "autoAlpha", "color", "backgroundColor", "borderColor", "filter"]);

  /*
    animate(tl, target, values, options)
    values: { prop: [from, to] } (two keyframes, Framer Motion array style).
    options: at (seconds on tl), type: "spring" + bounce/visualDuration/stiffness/damping/mass,
             or duration + ease. Properties in NO_BOUNCE get a matching non-bouncing curve.
  */
  function animate(tl, target, values, options = {}) {
    const at = options.at ?? 0;
    const from = {};
    const to = {};
    const flatFrom = {};
    const flatTo = {};
    for (const [k, v] of Object.entries(values)) {
      const [a, b] = Array.isArray(v) ? v : [undefined, v];
      if (options.type === "spring" && NO_BOUNCE.has(k)) {
        flatFrom[k] = a;
        flatTo[k] = b;
      } else {
        from[k] = a;
        to[k] = b;
      }
    }
    let duration;
    let e;
    if (options.type === "spring") {
      const s = spring({
        ...(options.visualDuration != null ? { visualDuration: options.visualDuration } : {}),
        ...(options.bounce != null ? { bounce: options.bounce } : {}),
        ...(options.stiffness != null ? { stiffness: options.stiffness } : {}),
        ...(options.damping != null ? { damping: options.damping } : {}),
        ...(options.mass != null ? { mass: options.mass } : {}),
      });
      duration = s.duration;
      e = s.ease;
    } else {
      duration = options.duration ?? 0.3;
      e = ease(options.ease);
    }
    // Initial states are set once at t=0, so later tweens must not render their "from" at build time.
    const extra = { immediateRender: false, ...(options.gsap || {}) };
    if (Object.keys(to).length) tl.fromTo(target, from, { ...to, duration, ease: e, ...extra }, at);
    if (Object.keys(flatTo).length) {
      const fd = Math.min(duration, options.visualDuration ?? duration * 0.5);
      tl.fromTo(target, flatFrom, { ...flatTo, duration: fd, ease: M.easeOut, ...extra }, at);
    }
    return { start: at, end: at + duration };
  }

  // Integer counter driven by Framer Motion's interpolate, written on the seeked timeline.
  function count(tl, target, fromN, toN, options = {}) {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    const map = M.interpolate([0, 1], [fromN, toN]);
    const proxy = { p: 0 };
    tl.fromTo(
      proxy,
      { p: 0 },
      {
        p: 1,
        duration: options.duration ?? 1,
        ease: ease(options.ease ?? "easeOut"),
        immediateRender: false,
        onUpdate: () => {
          el.textContent = String(Math.round(map(proxy.p)));
        },
      },
      options.at ?? 0,
    );
  }

  // Framer Motion stagger(): delay for item i of n, in seconds.
  function stagger(step, opts) {
    const f = M.stagger(step, opts);
    return (i, n) => f(i, n);
  }

  // Deterministic PRNG for jitter (no Math.random in a render).
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  window.FM = { animate, spring, ease, count, stagger, rng, interpolate: M.interpolate, mix: M.mix };
})();
