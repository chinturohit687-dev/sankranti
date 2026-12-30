/*
 * Temple mantra layer for "Sankranti on the Godavari".
 *
 * While the visitor walks through the temple, a 25 second loop of the
 * "Aum Namah Shivaya" chant plays ON TOP of the existing village ambience:
 * the original scene audio keeps running unchanged, so both sounds are heard
 * together in the background.
 *
 * The chant is decoded into the SAME AudioContext the village engine uses
 * (window.__sndCtx / window.__snd.ctx), so it:
 *   - needs no separate autoplay permission (it starts with the engine's own
 *     first-interaction audio unlock),
 *   - follows the site's sound toggle (it fades out when the engine's sound
 *     is switched off, and the shared context is suspended while muted).
 *
 * Its chain is BufferSource -> fade gain -> limiter -> ctx.destination.
 * It deliberately bypasses the engine's master compressor so the original
 * village ambience (which goes through that compressor) is left completely
 * untouched and keeps playing exactly as before, while the chant is lifted
 * clearly above it instead of being squashed into it.
 *
 * Trigger: window.__templeU, the temple-walk parameter the engine publishes
 * each frame (>= 0 while walking the temple path, -1 elsewhere). The chant
 * fades in as the camera crosses the temple threshold and fades out once the
 * visitor is back at the entrance. The 25 s asset loops while inside and
 * restarts from 0:00 on the next visit.
 */
(function () {
  "use strict";

  var TRACK = "/temple-mantra.mp3?v=2"; // exact 0:00 - 0:25 cut of the chant
  var LEVEL = 2.0; // chant gain (raw chant RMS ~0.11 -> ~0.21, above the ~0.14 ambience)
  var FADE = 0.22; // fade time-constant in seconds (~0.6 s to settle)
  var IN_START = 46; // temple walk units: gates where the chant starts fading in
  var IN_FULL = 84; // ...fully in
  var OUT_START = 545; // ...starts fading out while walking back to the entrance
  var OUT_END = 588; // ...fully out

  var state = {
    ctx: null,
    master: null,
    buffer: null,
    src: null,
    gain: null,
    inside: 0,
    decoded: false,
    failed: false,
    fallbackEl: null,
    fallbackLevel: 0,
    lastInsideAt: -1,
  };

  // Exposed for diagnostics / automated checks.
  window.__templeMantra = state;

  var raw = null;
  var rawReady = fetch(TRACK)
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    })
    .then(function (b) {
      raw = b;
    })
    .catch(function (err) {
      console.warn("[temple-mantra] could not load chant:", err && err.message);
      state.failed = true;
    });

  function smooth(a, b, x) {
    var t = (x - a) / (b - a);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t * t * (3 - 2 * t);
  }

  // 0..1: how far "inside the temple" the camera is.
  function templeInside() {
    var u = window.__templeU;
    if (typeof u !== "number" || u < 0) return 0;
    return smooth(IN_START, IN_FULL, u) * (1 - smooth(OUT_START, OUT_END, u));
  }

  function soundOn() {
    var snd = window.__snd;
    return !!(snd && snd.on);
  }

  function getAudioNodes() {
    var snd = window.__snd;
    var ctx = window.__sndCtx || (snd && snd.ctx) || null;
    if (!ctx) return false;
    if (state.ctx !== ctx) {
      // (re)attached to a fresh audio context
      state.ctx = ctx;
      state.master = ctx.destination; // where the chant chain ends
      state.gain = null;
      state.src = null;
      state.decoded = false;
      state.buffer = null;
    }
    return true;
  }

  function decodeChant() {
    if (state.decoded || !raw || !state.ctx) return;
    state.decoded = true; // decodeAudioData detaches the buffer, so only ever call it once
    var copy = raw.slice(0);
    raw = null;
    try {
      state.ctx.decodeAudioData(
        copy,
        function (buf) {
          state.buffer = buf;
        },
        function (err) {
          console.warn("[temple-mantra] decode failed:", err && (err.message || err));
          state.failed = true;
        }
      );
    } catch (e) {
      console.warn("[temple-mantra] decode threw:", e);
      state.failed = true;
    }
  }

  function dropNodes() {
    if (state.src) {
      try {
        state.src.stop();
      } catch (e) {}
      try {
        state.src.disconnect();
      } catch (e) {}
      state.src = null;
    }
    if (state.gain) {
      try {
        state.gain.disconnect();
      } catch (e) {}
      state.gain = null;
    }
  }

  // Starts a fresh loop from 0:00: source -> fade gain -> limiter -> speakers.
  function startChant() {
    var ctx = state.ctx;
    if (!ctx || !state.buffer) return;
    dropNodes();
    var g = ctx.createGain();
    g.gain.value = 0; // frame() ramps this up to LEVEL
    var lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9; // ~0.355 linear: catches only the loudest chant peaks
    lim.knee.value = 4;
    lim.ratio.value = 10;
    lim.attack.value = 0.003;
    lim.release.value = 0.2;
    g.connect(lim);
    lim.connect(state.master);
    var s = ctx.createBufferSource();
    s.buffer = state.buffer;
    s.loop = true;
    s.loopStart = 0;
    s.loopEnd = state.buffer.duration;
    s.connect(g);
    try {
      s.start(0, 0);
    } catch (e) {
      console.warn("[temple-mantra] start failed:", e);
    }
    state.gain = g;
    state.limiter = lim;
    state.src = s;
  }

  // ---- fallback: plain <audio> element (only used if the shared graph is unavailable) ----
  function runFallback(inside) {
    if (!state.fallbackEl) {
      if (inside <= 0.001) return;
      try {
        state.fallbackEl = new Audio(TRACK);
        state.fallbackEl.loop = true;
        state.fallbackEl.preload = "auto";
        state.fallbackEl.volume = 0;
        state.fallbackLevel = 0;
      } catch (e) {
        return;
      }
    }
    var el = state.fallbackEl;
    var target = inside * (soundOn() ? 1 : 0);
    if (target > 0.001 && el.paused) {
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
    }
    state.fallbackLevel += (target - state.fallbackLevel) * 0.12;
    if (state.fallbackLevel < 0.002) state.fallbackLevel = 0;
    el.volume = Math.max(0, Math.min(1, state.fallbackLevel));
    if (state.fallbackLevel === 0 && !el.paused) {
      el.pause();
      el.currentTime = 0;
    }
  }

  function frame() {
    window.requestAnimationFrame(frame);
    if (state.failed) return;

    var inside = templeInside();
    var on = soundOn() && state.ctx && state.ctx.state !== "closed";
    state.inside = inside;

    if (!getAudioNodes()) {
      // Audio graph not created yet (sound still off): nothing to do.
      runFallback(on ? inside : 0);
      return;
    }
    decodeChant();
    if (!state.buffer) return; // still fetching / decoding

    var now = state.ctx.currentTime;
    if (on && inside > 0.001) {
      state.lastInsideAt = performance.now();
      if (!state.src) startChant();
      if (state.gain) state.gain.gain.setTargetAtTime(inside * LEVEL, now, FADE);
    } else {
      if (state.gain) state.gain.gain.setTargetAtTime(0, now, FADE);
      // Once the fade has finished and we're still outside (or muted), stop the
      // source so the next temple visit starts cleanly from 0:00.
      if (state.src && performance.now() - state.lastInsideAt > 1500) dropNodes();
    }
  }

  window.requestAnimationFrame(frame);
  // Kick off the fetch immediately on load.
  rawReady.catch(function () {});
})();
