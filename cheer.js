// Celebrations for saying something right out loud: a short animation (fireworks or a flame)
// and a sound, both chosen in Settings → Display → Audio. Sounds are synthesized with Web Audio,
// so there are no audio files to download and they work offline.
(function () {
  // ---------- Sounds ----------
  // iPhone (Safari and Chrome alike) only lets audio start inside a tap, and plays Web Audio
  // through the ringer channel, so the silent switch mutes it. So on the first taps we create
  // and resume the audio context, play a silent blip, prime speech, and ask for the "playback"
  // audio session (iOS 17+), which plays even with the silent switch on, like a video does.
  let ac = null, unlocked = false;
  const ctx = () => {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state !== "running") ac.resume().catch(() => {});
    return ac;
  };
  function unlock() {
    try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch {}
    const a = ctx(); if (!a) return;
    if (unlocked && a.state === "running") return;
    try {
      const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050);
      s.connect(a.destination); s.start(0);
    } catch {}
    if (!unlocked && "speechSynthesis" in window && !speechSynthesis.speaking) {
      const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u);
    }
    unlocked = true;
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));
  // Coming back to the app (or a phone call) suspends the context again.
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ac && ac.state !== "running") ac.resume().catch(() => {}); });
  function tone(a, { f, t = 0, dur = 0.4, type = "sine", vol = 0.25, f2, attack = 0.005 }) {
    const o = a.createOscillator(), g = a.createGain(), at = a.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(a.destination); o.start(at); o.stop(at + dur + 0.05);
  }
  function noise(a, { t = 0, dur = 0.3, vol = 0.3, freq = 1200, q = 0.8, type = "bandpass" }) {
    const len = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), at = a.currentTime + t;
    s.buffer = buf; fl.type = type; fl.frequency.value = freq; fl.Q.value = q; g.gain.value = vol;
    s.connect(fl).connect(g).connect(a.destination); s.start(at);
  }
  // A cartoon roar: two detuned saws gliding down, a breathy noise layer, a 26 Hz "growl"
  // wobble and a little grit, through a filter that opens and closes.
  function roar(a) {
    const at = a.currentTime, end = at + 1.35;
    const out = a.createGain(); out.gain.setValueAtTime(0.0001, at);
    out.gain.exponentialRampToValueAtTime(0.5, at + 0.09); out.gain.setValueAtTime(0.5, at + 0.75); out.gain.exponentialRampToValueAtTime(0.0001, end);
    const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3;
    lp.frequency.setValueAtTime(500, at); lp.frequency.linearRampToValueAtTime(1500, at + 0.25); lp.frequency.linearRampToValueAtTime(420, end);
    const grit = a.createWaveShaper(); const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 3); }
    grit.curve = curve;
    const growl = a.createGain(); growl.gain.value = 0.65;
    const lfo = a.createOscillator(), depth = a.createGain(); lfo.frequency.value = 26; depth.gain.value = 0.35;
    lfo.connect(depth).connect(growl.gain); lfo.start(at); lfo.stop(end);
    [[1, 0], [0.5, 7]].forEach(([mul, det]) => {
      const o = a.createOscillator(); o.type = "sawtooth"; o.detune.value = det;
      o.frequency.setValueAtTime(115 * mul, at); o.frequency.linearRampToValueAtTime(150 * mul, at + 0.22); o.frequency.exponentialRampToValueAtTime(58 * mul, end);
      o.connect(grit); o.start(at); o.stop(end);
    });
    const len = Math.floor(a.sampleRate * 1.35), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const n = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
    n.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 650; bp.Q.value = 0.8; ng.gain.value = 0.5;
    n.connect(bp).connect(ng).connect(growl); n.start(at);
    grit.connect(growl).connect(lp).connect(out).connect(a.destination);
  }

  const SOUNDS = {
    chime: ["Chime", (a) => { [1046.5, 1318.5, 1568].forEach((f, i) => tone(a, { f, t: i * 0.08, dur: 0.9, type: "triangle", vol: 0.18 })); }],
    bell: ["Temple bell", (a) => { tone(a, { f: 523.25, dur: 1.6, vol: 0.22 }); tone(a, { f: 1307, dur: 1.1, vol: 0.08 }); tone(a, { f: 2093, dur: 0.6, vol: 0.04 }); }],
    fireworks: ["Fireworks", (a) => {
      tone(a, { f: 300, f2: 1400, dur: 0.35, type: "sine", vol: 0.06 }); // whistle up
      noise(a, { t: 0.35, dur: 0.5, vol: 0.9, freq: 600, q: 0.6, type: "lowpass" }); // boom
      for (let i = 0; i < 10; i++) noise(a, { t: 0.45 + Math.random() * 0.5, dur: 0.05, vol: 0.35, freq: 3000 + Math.random() * 3000, q: 2 }); // crackle
    }],
    coin: ["Coin", (a) => { tone(a, { f: 987.8, dur: 0.08, type: "square", vol: 0.08 }); tone(a, { f: 1318.5, t: 0.08, dur: 0.4, type: "square", vol: 0.08 }); }],
    taiko: ["Taiko drum", (a) => { [0, 0.16].forEach((t) => { tone(a, { f: 140, f2: 55, t, dur: 0.45, vol: 0.7 }); noise(a, { t, dur: 0.08, vol: 0.25, freq: 900 }); }); }],
    sparkle: ["Sparkle", (a) => { [1568, 2093, 2637, 3136, 2637, 3520].forEach((f, i) => tone(a, { f, t: i * 0.055, dur: 0.25, vol: 0.07 })); }],
    // Dino mode sounds (third entry marks them; only offered when dino mode is on)
    roar: ["T-rex roar", (a) => roar(a), true],
    chirp: ["Raptor chirp", (a) => { [0, 0.13, 0.3].forEach((t, i) => { tone(a, { f: 1500 + i * 150, f2: 2600 + i * 200, t, dur: 0.09, type: "square", vol: 0.05 }); tone(a, { f: 2400, f2: 1500, t: t + 0.06, dur: 0.07, type: "sine", vol: 0.08 }); }); }, true],
    stomp: ["Stomp stomp", (a) => { [0, 0.42].forEach((t) => { tone(a, { f: 75, f2: 32, t, dur: 0.45, vol: 0.9 }); noise(a, { t, dur: 0.25, vol: 0.7, freq: 180, q: 0.5, type: "lowpass" }); }); }, true],
    levelup: ["Level up", (a) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(a, { f, t: i * 0.09, dur: i === 3 ? 0.5 : 0.12, type: "triangle", vol: 0.16 })); }],
  };
  function sound(name = settings.cheerSound) {
    const s = SOUNDS[name]; if (!s) return;
    const a = ctx(); if (!a) return;
    try { s[1](a); } catch {}
  }

  // ---------- Animations ----------
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function canvas() {
    document.getElementById("cheerfx")?.remove();
    const c = document.createElement("canvas"); c.id = "cheerfx";
    document.body.appendChild(c);
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    return { c, g, W, H };
  }
  function run(c, ms, step) {
    const start = performance.now();
    const frame = (t) => { const el = t - start; step(el); if (el < ms) requestAnimationFrame(frame); else c.remove(); };
    requestAnimationFrame(frame);
  }
  const center = (el) => { const r = el?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2]; };

  // Three rockets rise from the mic and burst into colored sparks.
  function fireworks(el) {
    const { c, g, W } = canvas(), [x0, y0] = center(el);
    const colors = ["#ef4444", "#f59e0b", "#fde047", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
    const rockets = [-1, 0, 1].map((k, i) => ({
      x: x0, y: y0, tx: Math.min(W - 40, Math.max(40, x0 + k * W * 0.26)), ty: Math.max(70, y0 - 220 - (k === 0 ? 90 : 0)),
      delay: i * 140, done: false, col: colors[(i * 2 + 1) % colors.length],
    }));
    const parts = [];
    run(c, 1700, (el) => {
      g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "source-over";
      for (const r of rockets) {
        const p = Math.min(1, Math.max(0, (el - r.delay) / 420));
        if (p <= 0 || r.done) continue;
        const e = 1 - Math.pow(1 - p, 3), x = r.x + (r.tx - r.x) * e, y = r.y + (r.ty - r.y) * e;
        g.fillStyle = "#f59e0b"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        if (p >= 1) {
          r.done = true;
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2 + Math.random() * 0.1, s = 3.4 + Math.random() * 2.8;
            parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: Math.random() < 0.5 ? r.col : colors[i % colors.length] });
          }
        }
      }
      for (const p of parts) {
        p.vx *= 0.955; p.vy = p.vy * 0.955 + 0.06; p.x += p.vx; p.y += p.vy; p.life -= 0.016;
        if (p.life <= 0) continue;
        g.globalAlpha = Math.min(1, p.life * 1.5); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, 2.8, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    });
  }

  // A flame flares up from the mic: a yellow-white core, orange body and red tips, then dies down.
  function flame(el) {
    const { c, g } = canvas(), [x0, y0] = center(el);
    const parts = [], baseY = y0 - 20;
    const col = (life) => life > 0.75 ? [255, 208, 70] : life > 0.5 ? [255, 176, 40] : life > 0.28 ? [250, 110, 20] : [220, 40, 30];
    run(c, 1600, (el) => {
      g.clearRect(0, 0, c.width, c.height);
      const grow = Math.min(1, el / 250), fade = el > 1000 ? Math.max(0, 1 - (el - 1000) / 450) : 1;
      for (let i = 0; i < 14 * fade; i++) {
        const spread = (Math.random() - 0.5) * 2;
        parts.push({ x: x0 + spread * 34 * grow, y: baseY + Math.abs(spread) * 10, vx: -spread * 0.35, vy: -(3.2 + Math.random() * 2.6) * (0.6 + 0.4 * grow), life: 1, r: (16 + Math.random() * 12) * (1 - Math.abs(spread) * 0.35) });
      }
      // draw oldest (tips, red) first so the bright core sits on top
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx + (x0 - p.x) * 0.045 + Math.sin((el + i * 37) / 90) * 0.5; p.y += p.vy; p.vy *= 0.99; p.life -= 0.03; p.r *= 0.972;
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      for (const p of [...parts].sort((a, b) => a.life - b.life)) {
        const [r, gg, bb] = col(p.life), a = Math.min(1, p.life * 1.4) * 0.85;
        const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grd.addColorStop(0, `rgba(${r},${gg},${bb},${a})`);
        grd.addColorStop(0.6, `rgba(${r},${gg},${bb},${a * 0.55})`);
        grd.addColorStop(1, `rgba(${r},${gg},${bb},0)`);
        g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      }
    });
  }

  // Dino mode: the cartoon T-rex runs across the screen at the height of what you got right,
  // kicking up dust and leaving footprints, with a がおー！ bubble.
  function rexEl(cls) {
    const t = document.getElementById("rexArt"); if (!t) return null;
    const el = document.createElement("div"); el.className = cls;
    el.appendChild(t.content.cloneNode(true));
    return el;
  }
  function trex(el) {
    document.querySelector(".rexrun")?.remove();
    const run = rexEl("rexrun"); if (!run) return;
    const [, cy] = center(el);
    const top = Math.max(70, Math.min(innerHeight - 150, cy - 70));
    run.style.top = top + "px";
    const say = document.createElement("span"); say.className = "rexsay jp"; say.textContent = "がおー！";
    run.appendChild(say);
    document.body.appendChild(run);
    let n = 0;
    const iv = setInterval(() => {
      const r = run.getBoundingClientRect();
      if (r.left > innerWidth) return;
      const foot = { x: r.left + r.width * 0.42, y: r.top + r.height * 0.9 };
      const dust = document.createElement("i"); dust.className = "rexdust";
      dust.style.cssText = `left:${foot.x - 10}px;top:${foot.y - 6}px`;
      document.body.appendChild(dust); setTimeout(() => dust.remove(), 650);
      if (n++ % 2 === 0 && r.left > -40) {
        const fp = document.createElement("i"); fp.className = "rexprint";
        fp.style.cssText = `left:${foot.x + (n % 4 ? 0 : 14)}px;top:${foot.y + (n % 4 ? 2 : -4)}px`;
        document.body.appendChild(fp); setTimeout(() => fp.remove(), 1400);
      }
    }, 110);
    setTimeout(() => { clearInterval(iv); run.remove(); }, 1750);
  }

  const ANIMS = { trex: ["T-rex", trex, true], fireworks: ["Fireworks", fireworks], flame: ["Flame", flame] };
  function animate(el, name = settings.cheerAnim) {
    if (reduced()) { window.Celebrate?.burstFrom(el); return; }
    (ANIMS[name]?.[1] || (() => window.Celebrate?.burstFrom(el)))(el);
  }
  // Called when you say something right.
  function play(el) { animate(el); sound(); navigator.vibrate?.([15, 40, 25]); }

  window.Cheer = { play, sound, animate, unlock, SOUNDS, ANIMS };
})();
