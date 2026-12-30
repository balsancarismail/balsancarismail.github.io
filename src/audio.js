/** Yalnızca kısa ses efektleri (müzik yok); WebAudio ile üretilir. */
export function makeAudio() {
  let ac, out, wet, muted = false;
  const f = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) return ac.resume();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    const ir = ac.createBuffer(2, ac.sampleRate * 3.2, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(cv); cv.connect(out);
  }
  function bell(n, t, v = .1, len = 2.4) {
    for (const [m, a, d] of [[1, 1, 1], [2.756, .28, .4], [5.4, .1, .18]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f(n) * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .004); g.gain.exponentialRampToValueAtTime(1e-4, t + len * d); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len * d + .05); }
  }
  function noise(t, len, f0, f1, v) { const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.Q.value = 1.4; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .3); g.gain.linearRampToValueAtTime(0, t + len); s.connect(q); q.connect(g); g.connect(out); g.connect(wet); s.start(t); }
  const FX = { shimmer: t => { for (let i = 0; i < 12; i++) bell(86 + [0, 4, 7, 12][i % 4] - (i % 3) * 5, t + i * .07, .03, 1.4); }, whoosh: t => noise(t, 1.2, 300, 2600, .16), pop: t => noise(t, .06, 900, 1800, .3), boom: t => { noise(t, .9, 160, 60, .3); noise(t + .35, 1.1, 2400, 4200, .025); }, ding: t => bell([78, 81, 83, 86, 88, 90][Math.random() * 6 | 0], t, .07, 1.8), clink: t => { bell(100, t, .1, 2); bell(105, t + .015, .07, 2); }, rewind: t => { noise(t, 3, 2600, 500, .22); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.linearRampToValueAtTime(140, t + 3); g.gain.setValueAtTime(.018, t); g.gain.linearRampToValueAtTime(0, t + 3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 3); } };
  return { unlock: init, fx(n) { if (ac && ac.state === 'running') FX[n](ac.currentTime + .01); },
    mute(m) { muted = m; if (out) out.gain.linearRampToValueAtTime(m ? 0 : .5, ac.currentTime + .2); }, sleep(h) { if (ac) h ? ac.suspend() : ac.resume(); } };
}
