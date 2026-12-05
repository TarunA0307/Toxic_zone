/**
 * Toxic Zone (G0165)
 * Lightweight procedural Web Audio sound effects (optional, fail-safe).
 */

(function attachToxicAudio(global) {
  let audioCtx = null;
  let muted = false;
  let lastWarningTime = 0;

  function ensureContext() {
    if (muted) return null;
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null, delay = 0) {
    const ctx = ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors if blocked or unsupported
    }
  }

  global.ToxicAudio = {
    isMuted() {
      return muted;
    },

    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      return muted;
    },

    toggleMute() {
      muted = !muted;
      return muted;
    },

    unlock() {
      ensureContext();
    },

    playPickupFilter() {
      playTone(520, 0.12, "triangle", 0.09, 780, 0);
      playTone(780, 0.14, "sine", 0.07, 1040, 0.08);
    },

    playCollectSample() {
      playTone(440, 0.1, "sine", 0.08, 660, 0);
      playTone(660, 0.16, "triangle", 0.09, 990, 0.08);
    },

    playAirlockUnlocked() {
      playTone(392, 0.12, "triangle", 0.08, null, 0);
      playTone(523.25, 0.12, "triangle", 0.08, null, 0.1);
      playTone(783.99, 0.24, "sine", 0.09, null, 0.2);
    },

    playDangerWarning(cooldownMs = 900) {
      const now = performance.now();
      if (now - lastWarningTime < cooldownMs) return;
      lastWarningTime = now;
      playTone(230, 0.14, "sawtooth", 0.045, 175, 0);
    },

    playLowFilterBeep() {
      const now = performance.now();
      if (now - lastWarningTime < 1100) return;
      lastWarningTime = now;
      playTone(880, 0.08, "square", 0.04, 720, 0);
      playTone(720, 0.08, "square", 0.04, 620, 0.11);
    },

    playLevelComplete() {
      playTone(440, 0.12, "triangle", 0.08, null, 0);
      playTone(554.37, 0.12, "triangle", 0.08, null, 0.1);
      playTone(659.25, 0.14, "triangle", 0.09, null, 0.2);
      playTone(880, 0.28, "sine", 0.1, null, 0.32);
    },

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => playTone(n, 0.22, "triangle", 0.09, null, i * 0.11));
    },

    playGameOver() {
      playTone(300, 0.22, "sawtooth", 0.07, 190, 0);
      playTone(190, 0.35, "sawtooth", 0.07, 95, 0.2);
    },
  };
})(window);
