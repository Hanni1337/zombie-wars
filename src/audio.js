// Musik und Geräusche, komplett im Browser erzeugt, ohne Audiodateien.
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
// Grundtöne pro Takt (d-Moll, mit einer fiesen kleinen Sekunde am Ende)
const ROOTS = { title: [26, 26, 22, 27], play: [26, 26, 22, 27], boss: [26, 27, 26, 32] };
const BASS = [0, 0, 12, 0, 0, 0, 12, 1, 0, 0, 12, 0, 0, 13, 12, 0];
export class Sound {
    muted = false;
    c = null;
    out;
    music;
    fx;
    crush;
    noise;
    mood = 'off';
    step = 0;
    next = 0;
    timer = 0;
    lastShot = 0;
    lastFlame = 0;
    lastHit = 0;
    lastKill = 0;
    lastBlast = 0;
    lastGem = 0;
    gemRun = 0;
    // Muss aus einem Fingertipp heraus aufgerufen werden, sonst bleibt der Browser stumm.
    start() {
        if (!this.c) {
            try {
                const nav = /** @type {any} */ (navigator); // audioSession kennt bisher nur Safari
                if (nav.audioSession)
                    nav.audioSession.type = 'playback'; // iPhone: Ton auch bei Stummschalter
            }
            catch { /* nicht überall vorhanden */ }
            const c = this.c = new AudioContext();
            const comp = c.createDynamicsCompressor();
            comp.threshold.value = -16;
            comp.ratio.value = 6;
            comp.connect(c.destination);
            this.out = this.gain(this.muted ? 0 : 0.9, comp);
            this.music = this.gain(0.8, this.out);
            this.fx = this.gain(0.75, this.out);
            this.crush = c.createWaveShaper();
            this.crush.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5));
            this.crush.connect(this.fx);
            this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
            const d = this.noise.getChannelData(0);
            for (let i = 0; i < d.length; i++)
                d[i] = Math.random() * 2 - 1;
        }
        void this.c.resume();
    }
    mute(on) { this.muted = on; if (this.c)
        this.out.gain.setTargetAtTime(on ? 0 : 0.9, this.c.currentTime, 0.03); }
    sleep() { void this.c?.suspend(); }
    wake() { void this.c?.resume(); }
    setMood(m) {
        if (m === this.mood)
            return;
        this.mood = m;
        if (!this.c || m === 'off') {
            clearInterval(this.timer);
            this.timer = 0;
            return;
        }
        this.step = 0;
        this.next = Math.max(this.next, this.c.currentTime + 0.06);
        if (!this.timer)
            this.timer = window.setInterval(() => this.schedule(), 40);
    }
    // ---- Musik ----
    schedule() {
        const c = this.c;
        if (!c || c.state !== 'running' || this.mood === 'off')
            return;
        if (this.next < c.currentTime)
            this.next = c.currentTime + 0.04;
        const bpm = this.mood === 'boss' ? 132 : this.mood === 'title' ? 72 : 96;
        while (this.next < c.currentTime + 0.16) {
            this.tick(this.step++, this.next);
            this.next += 15 / bpm;
        }
    }
    tick(n, t) {
        const mood = this.mood, s = n % 16, bar = Math.floor(n / 16), root = ROOTS[mood][bar % 4];
        const boss = mood === 'boss', title = mood === 'title', len = 15 / (boss ? 132 : title ? 72 : 96);
        // Pulsierender Bass: der Filter atmet über vier Takte
        if (!title || s % 4 === 0) {
            const open = 420 + 620 * (0.5 - 0.5 * Math.cos(n / 64 * 6.283)) + (boss ? 500 : 0);
            // eine Oktave über dem Subbass, damit auch Handylautsprecher ihn wiedergeben
            this.synth('sawtooth', hz(root + 12 + BASS[s]), t, len * (title ? 3 : 0.85), title ? 0.26 : boss ? 0.36 : 0.46, open * (s % 4 === 0 ? 2.1 : 1), 9);
            if (s % 4 === 0)
                this.synth('square', hz(root), t, len * 1.6, 0.16, 180, 1);
        }
        // Herzschlag, bei Bossen durchgehend
        if (boss ? s % 4 === 0 : !title && (s === 0 || s === 3 || s === 8))
            this.kick(t, s === 3 ? 0.4 : 0.75);
        if (boss && s % 8 === 4)
            this.hiss(t, 0.16, 0.32, 1500, 'bandpass', this.music);
        if (!title && s % 4 === 2)
            this.hiss(t, 0.04, boss ? 0.2 : 0.1, 7000, 'highpass', this.music);
        if (boss && s % 2 === 1)
            this.hiss(t, 0.025, 0.1, 8500, 'highpass', this.music);
        // Kalte Fläche
        if (s === 0)
            for (const [k, d] of [[24, -6], [31, 5], [36, 3], [27, -4]])
                this.pad(hz(root + k), d, t, len * 16, title ? 0.09 : 0.075);
        // Bosse bekommen eine Sirene aus engen Halbtönen
        if (boss && [0, 3, 6, 10, 12, 14].includes(s))
            this.synth('sawtooth', hz(root + 36 + [0, 1, 0, 6, 5, 1][[0, 3, 6, 10, 12, 14].indexOf(s)]), t, len * 1.5, 0.075, 2400, 4);
        if (!boss && bar % 4 === 3 && (s === 8 || s === 12))
            this.pad(hz(root + 49 + (s === 12 ? -1 : 0)), 0, t, 1.4, 0.03);
    }
    pad(f, detune, t, len, v) {
        const c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = this.gain(0, this.music);
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = detune;
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(320, t);
        lp.frequency.linearRampToValueAtTime(900, t + len / 2);
        lp.frequency.linearRampToValueAtTime(300, t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + len * 0.3);
        g.gain.linearRampToValueAtTime(0.0001, t + len * 1.08);
        o.connect(lp).connect(g);
        o.start(t);
        o.stop(t + len * 1.1);
    }
    kick(t, v) {
        const c = this.c, o = c.createOscillator(), g = this.gain(0, this.music);
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.11);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        o.connect(g);
        o.start(t);
        o.stop(t + 0.28);
    }
    // ---- Bausteine ----
    gain(v, to) { const g = this.c.createGain(); g.gain.value = v; g.connect(to); return g; }
    synth(type, f, t, len, v, cut, q, to = this.music, end = f) {
        const c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = this.gain(0, to);
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        if (end !== f)
            o.frequency.exponentialRampToValueAtTime(end, t + len);
        lp.type = 'lowpass';
        lp.Q.value = q;
        lp.frequency.setValueAtTime(cut, t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(60, cut * 0.4), t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(lp).connect(g);
        o.start(t);
        o.stop(t + len + 0.02);
    }
    hiss(t, len, v, f, type, to = this.fx, end = f, q = 1) {
        const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = this.gain(0, to);
        s.buffer = this.noise;
        b.type = type;
        b.Q.value = q;
        b.frequency.setValueAtTime(f, t);
        if (end !== f)
            b.frequency.exponentialRampToValueAtTime(end, t + len);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        s.connect(b).connect(g);
        s.start(t, Math.random() * 0.8);
        s.stop(t + len + 0.02);
    }
    get ready() { return this.c && this.c.state === 'running' ? this.c.currentTime : -1; }
    // ---- Geräusche ----
    shot(gun) {
        const t = this.ready;
        if (t < 0 || t - this.lastShot < 0.05)
            return;
        this.lastShot = t;
        if (gun === 'shotgun') {
            this.hiss(t, 0.3, 0.55, 2400, 'lowpass', this.fx, 160);
            this.synth('square', 120, t, 0.16, 0.24, 900, 1, this.fx, 34);
            this.hiss(t + 0.24, 0.04, 0.12, 3200, 'bandpass', this.fx, 2200, 4);
            return;
        }
        if (gun === 'nail') {
            this.hiss(t, 0.05, 0.16, 4200 + Math.random() * 600, 'bandpass', this.fx, 1800, 2);
            this.synth('square', 330 + Math.random() * 30, t, 0.04, 0.07, 2200, 1, this.fx, 140);
            return;
        }
        if (gun === 'turret') {
            this.hiss(t, 0.06, 0.09, 1900, 'lowpass', this.fx, 500);
            return;
        }
        if (gun === 'flare') {
            this.hiss(t, 0.5, 0.22, 900, 'bandpass', this.fx, 4200, 1.5);
            return;
        }
        this.hiss(t, 0.09, 0.2, 2600 + Math.random() * 700, 'lowpass', this.fx, 420);
        this.synth('square', 210 + Math.random() * 25, t, 0.07, 0.1, 1500, 1, this.fx, 55);
    }
    // Axt: Luftzug, bei Treffern ein satter Schlag dazu
    swing(hits, spin) {
        const t = this.ready;
        if (t < 0)
            return;
        this.hiss(t, spin ? 0.3 : 0.16, 0.22, 900, 'bandpass', this.fx, spin ? 3200 : 2400, 2);
        if (hits) {
            this.hiss(t + 0.05, 0.12, 0.4, 1500, 'lowpass', this.fx, 180, 3);
            this.synth('triangle', 150, t + 0.05, 0.12, 0.3, 700, 1, this.fx, 50);
        }
    }
    zap() { const t = this.ready; if (t >= 0) {
        this.synth('sawtooth', 1500, t, 0.13, 0.09, 5200, 6, this.fx, 220);
        this.hiss(t, 0.12, 0.16, 5200, 'highpass');
    } }
    beam() { const t = this.ready; if (t >= 0)
        this.synth('square', 1250, t, 0.06, 0.035, 4000, 1, this.fx, 500); }
    snipe() { const t = this.ready; if (t >= 0) {
        this.hiss(t, 0.45, 0.6, 3600, 'lowpass', this.fx, 120);
        this.synth('square', 160, t, 0.2, 0.28, 1400, 1, this.fx, 30);
    } }
    // Flasche zerbricht, Säure zischt, Fackel faucht
    land(kind) { const t = this.ready; if (t >= 0) {
        if (kind === 'flask')
            this.synth('triangle', 2100 + Math.random() * 500, t, 0.09, 0.07, 6000, 1, this.fx, 1200);
        this.hiss(t, kind === 'flask' ? 0.16 : 0.5, 0.12, kind === 'flask' ? 5200 : 3000, 'highpass', this.fx, 1800);
    } }
    caw() { const t = this.ready; if (t >= 0)
        this.synth('sawtooth', 520 + Math.random() * 90, t, 0.16, 0.05, 1500, 9, this.fx, 330); }
    chainsaw() {
        const t = this.ready;
        if (t < 0 || t - (this.lastSaw ?? -1) < 0.24)
            return;
        this.lastSaw = t;
        this.synth('sawtooth', 74 + Math.random() * 14, t, 0.32, 0.09, 700, 5, this.crush, 82);
    }
    // Spezialfähigkeit: Glocke für die Nonne, sonst ein anschwellender Schlag
    special(who) { const t = this.ready; if (t >= 0) {
        if (who === 'nun')
            [62, 69, 74, 81].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.03, 1.6, 0.18, 4200, 1, this.fx));
        else {
            this.synth('sawtooth', 110, t, 0.5, 0.26, 1600, 6, this.crush, 260);
            this.hiss(t, 0.4, 0.2, 700, 'bandpass', this.fx, 3000, 1.2);
        }
    } }
    lob() { const t = this.ready; if (t >= 0)
        this.synth('triangle', 210, t, 0.16, 0.3, 900, 1, this.fx, 90); }
    saw() { const t = this.ready; if (t >= 0)
        this.synth('sawtooth', 620, t, 0.4, 0.06, 4200, 8, this.fx, 940); }
    rage() { const t = this.ready; if (t >= 0)
        this.synth('sawtooth', 90, t, 0.7, 0.3, 1100, 7, this.crush, 170); }
    level() { const t = this.ready; if (t >= 0)
        [69, 74, 78, 81, 86].forEach((m, i) => this.synth('square', hz(m), t + i * 0.06, 0.32, 0.1, 3200, 1, this.fx)); }
    // Flammenwerfer: Rauschen, solange er in Betrieb ist
    flame() {
        const t = this.ready;
        if (t < 0 || t - this.lastFlame < 0.34)
            return;
        this.lastFlame = t;
        this.hiss(t, 0.46, 0.07, 620 + Math.random() * 260, 'bandpass', this.fx, 420, 0.8);
    }
    hit() {
        const t = this.ready;
        if (t < 0 || t - this.lastHit < 0.035)
            return;
        this.lastHit = t;
        this.hiss(t, 0.06, 0.16, 700 + Math.random() * 400, 'bandpass', this.fx, 260, 2);
    }
    kill(kind) {
        const t = this.ready;
        if (t < 0)
            return;
        if (kind === 'boss') {
            this.synth('sawtooth', 130, t, 1.5, 0.5, 1400, 6, this.crush, 24);
            this.hiss(t, 1.2, 0.7, 1800, 'lowpass', this.fx, 70);
            this.hiss(t + 0.25, 0.9, 0.5, 900, 'lowpass', this.fx, 60);
            return;
        }
        // In der Horde sterben viele zugleich, ein Matscher reicht dann für alle.
        if (t - this.lastKill < 0.06)
            return;
        this.lastKill = t;
        this.hiss(t, 0.16, 0.34, 950 + Math.random() * 500, 'lowpass', this.fx, 130, 5);
        if (kind === 'runner')
            this.synth('sawtooth', 640 + Math.random() * 160, t, 0.2, 0.09, 2200, 7, this.fx, 170);
        else if (Math.random() < 0.4)
            this.synth('sawtooth', 95 + Math.random() * 40, t, 0.28, 0.13, 520, 8, this.fx, 48);
    }
    blast() {
        const t = this.ready;
        if (t < 0 || t - this.lastBlast < 0.08)
            return;
        this.lastBlast = t;
        this.hiss(t, 0.22, 0.26, 1300, 'lowpass', this.fx, 90);
    }
    // Hindernisse und Flucht
    chip(kind) {
        const t = this.ready;
        if (t < 0 || t - (this.lastChip ?? -1) < 0.045)
            return;
        this.lastChip = t;
        const metal = kind === 'wreck' || kind === 'across' || kind === 'barrel', wood = kind === 'crate';
        if (kind.startsWith('vine') || kind === 'thorn') {
            // Blätter rascheln, dicke Ranken knacken
            this.hiss(t, 0.07, 0.13, 3400 + Math.random() * 900, 'bandpass', this.fx, 1500, 1.4);
            if (kind === 'thorn')
                this.synth('triangle', 150 + Math.random() * 40, t, 0.06, 0.22, 700, 1, this.fx, 80);
            return;
        }
        this.hiss(t, metal ? 0.09 : 0.05, metal ? 0.1 : 0.13, (metal ? 2600 : wood ? 900 : 1500) + Math.random() * 500, 'bandpass', this.fx, metal ? 1900 : 400, metal ? 9 : 2);
    }
    smash(kind) {
        const t = this.ready;
        if (t < 0 || t - (this.lastSmash ?? -1) < 0.03)
            return;
        this.lastSmash = t;
        const gem = /red|green/i.test(kind), vine = kind.startsWith('vine') || kind === 'thorn';
        if (vine)
            this.hiss(t, 0.16, 0.22, 2600, 'bandpass', this.fx, 900, 0.9);
        else
            this.hiss(t, 0.2, 0.3, kind === 'crate' ? 1500 : 800, 'lowpass', this.fx, 120);
        this.hiss(t + 0.05, 0.14, 0.1, 2400, 'bandpass', this.fx, 700, 1.5);
        if (gem)
            [76, 83].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.05, 0.25, 0.14, 4000, 1, this.fx));
    }
    boom() {
        const t = this.ready;
        if (t < 0 || t - (this.lastBoom ?? -1) < 0.05)
            return;
        this.lastBoom = t;
        this.hiss(t, 0.7, 0.5, 1700, 'lowpass', this.fx, 50);
        this.synth('sine', 110, t, 0.5, 0.5, 900, 1, this.fx, 28);
    }
    // Buschmesser durch die Luft
    chop() { const t = this.ready; if (t >= 0)
        this.hiss(t, 0.1, 0.09, 1800, 'bandpass', this.fx, 5200, 2.5); }
    // Schritte der Horde, near von 0 bis 1
    steps(near) { const t = this.ready; if (t >= 0) {
        this.synth('sine', 62, t, 0.16, 0.12 + near * 0.4, 400, 1, this.fx, 34);
        this.hiss(t, 0.09, 0.04 + near * 0.1, 260, 'lowpass', this.fx, 90);
    } }
    hurt() {
        const t = this.ready;
        if (t < 0)
            return;
        this.synth('sawtooth', 190, t, 0.38, 0.3, 1200, 5, this.crush, 60);
        this.hiss(t, 0.3, 0.45, 1500, 'lowpass', this.fx, 120, 3);
    }
    gate() { const t = this.ready; if (t >= 0)
        [62, 69].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.13, 0.4, 0.16, 2400, 1, this.fx)); }
    // Abbiegen: ein Rauschen, das an einem vorbeizieht
    turn() { const t = this.ready; if (t >= 0)
        this.hiss(t, 0.7, 0.16, 300, 'bandpass', this.fx, 1500, 0.8); }
    drop() { const t = this.ready; if (t >= 0)
        [81, 74].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.07, 0.3, 0.18, 3200, 1, this.fx)); }
    upgrade() { const t = this.ready; if (t >= 0)
        [62, 65, 69, 74].forEach((m, i) => this.synth('square', hz(m), t + i * 0.065, 0.26, 0.11, 2600, 1, this.fx)); }
    // Rote klingeln leise und klettern in der Tonleiter, solange man in einem Zug einsammelt.
    gem(kind) {
        const t = this.ready;
        if (t < 0)
            return;
        if (kind !== 'red') {
            [86, 93, 98].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.06, 0.35, 0.2, 5000, 1, this.fx));
            return;
        }
        if (t - this.lastGem < 0.045)
            return;
        this.gemRun = t - this.lastGem < 0.35 ? Math.min(9, this.gemRun + 1) : 0;
        this.lastGem = t;
        this.synth('triangle', hz([74, 77, 79, 81, 84, 86, 89, 91, 93, 96][this.gemRun]), t, 0.09, 0.1, 4000, 1, this.fx);
    }
    // Kristallzombie: kalter, schwebender Zweiklang
    crystal() { const t = this.ready; if (t >= 0)
        [74, 80, 86].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.16, 1.1, 0.16, 3600, 3, this.fx, hz(m - 1))); }
    // Ein Brocken Kristall platzt ab
    shard(last) {
        const t = this.ready;
        if (t < 0)
            return;
        this.hiss(t, 0.18, 0.4, 5200, 'bandpass', this.fx, 1800, 2);
        (last ? [81, 86, 90, 93, 98] : [86, 93]).forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.05, 0.4, 0.2, 5000, 1, this.fx));
    }
    bank() { const t = this.ready; if (t >= 0)
        [74, 81, 86].forEach((m, i) => this.synth('square', hz(m), t + 0.5 + i * 0.09, 0.3, 0.1, 3000, 1, this.fx)); }
    buy() { const t = this.ready; if (t >= 0)
        [57, 69, 74, 81].forEach((m, i) => this.synth('square', hz(m), t + i * 0.05, 0.2, 0.1, 2800, 1, this.fx)); }
    // Die Aura fängt einen Biss ab
    shield() { const t = this.ready; if (t >= 0)
        [81, 88].forEach((m, i) => this.synth('triangle', hz(m), t + i * 0.04, 0.6, 0.2, 5200, 1, this.fx)); }
    // Würfel auf Holz
    roll() { const t = this.ready; if (t >= 0)
        [0, 0.05, 0.12, 0.21].forEach((d, i) => this.hiss(t + d, 0.04, 0.3 - i * 0.05, 1500 + i * 200, 'bandpass', this.fx, 700, 3)); }
    warn() { const t = this.ready; if (t >= 0)
        for (let i = 0; i < 3; i++)
            this.synth('sawtooth', 73, t + i * 0.7, 0.62, 0.3, 700, 6, this.fx, 69); }
    roar() {
        const t = this.ready;
        if (t < 0)
            return;
        this.synth('sawtooth', 68, t, 1.3, 0.6, 900, 9, this.crush, 34);
        this.synth('sawtooth', 73, t, 1.2, 0.5, 700, 9, this.crush, 31);
        this.hiss(t, 1.1, 0.3, 500, 'bandpass', this.fx, 180, 2);
    }
    over() { const t = this.ready; if (t >= 0)
        [50, 49, 45, 38].forEach((m, i) => this.synth('sawtooth', hz(m), t + 0.25 + i * 0.34, 0.9, 0.2, 900, 5, this.fx)); }
}
