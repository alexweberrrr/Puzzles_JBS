/** Todos os sons são sintetizados na hora: nenhum arquivo de áudio. */
type Nota = { f: number; t: number; d: number; v: number; tipo?: OscillatorType; ate?: number };

/** Pentatônica maior: qualquer combinação soa bem. */
const ESCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export class Som {
  ligado = true;
  vibra = true;
  private ctx: AudioContext | null = null;
  private saida: GainNode | null = null;
  private musica: { parar(): void } | null = null;
  private querMusica = false;

  /** O navegador só libera áudio depois de um toque. */
  acordar(): void {
    if (document.hidden) return;
    try {
      if (!this.ctx) {
        const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!C) return;
        this.ctx = new C();
        this.saida = this.ctx.createGain();
        this.saida.gain.value = 0.5;
        const comp = this.ctx.createDynamicsCompressor();
        this.saida.connect(comp).connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      if (this.querMusica && !this.musica) this.tocarMusica();
    } catch { /* sem áudio, o jogo segue */ }
  }

  dormir(): void {
    this.musica?.parar();
    this.musica = null;
    void this.ctx?.suspend().catch(() => {});
  }

  definirMusica(liga: boolean): void {
    this.querMusica = liga;
    if (!liga) {
      this.musica?.parar();
      this.musica = null;
    } else this.acordar();
  }

  private nota({ f, t, d, v, tipo = 'sine', ate }: Nota): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const ini = c.currentTime + t;
    o.type = tipo;
    o.frequency.setValueAtTime(f, ini);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, ini + d);
    g.gain.setValueAtTime(0.0001, ini);
    g.gain.exponentialRampToValueAtTime(v, ini + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, ini + d);
    o.connect(g).connect(this.saida!);
    o.start(ini);
    o.stop(ini + d + 0.03);
  }

  private sopro(t: number, d: number, v: number, f0: number, f1: number): void {
    const c = this.ctx!;
    const n = Math.ceil(c.sampleRate * d);
    const b = c.createBuffer(1, n, c.sampleRate);
    const x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
    const s = c.createBufferSource();
    const q = c.createBiquadFilter();
    const g = c.createGain();
    q.type = 'bandpass';
    q.Q.value = 0.9;
    q.frequency.setValueAtTime(f0, c.currentTime + t);
    q.frequency.exponentialRampToValueAtTime(f1, c.currentTime + t + d);
    g.gain.value = v;
    s.buffer = b;
    s.connect(q).connect(g).connect(this.saida!);
    s.start(c.currentTime + t);
  }

  private tocar(f: () => void): void {
    if (!this.ligado || !this.ctx || this.ctx.state !== 'running') return;
    try { f(); } catch { /* sem áudio */ }
  }

  vibrar(p: number | number[]): void {
    if (this.vibra) try { navigator.vibrate?.(p); } catch { /* sem vibração */ }
  }

  botao = (): void => this.tocar(() => this.nota({ f: 620, t: 0, d: 0.07, v: 0.12, tipo: 'triangle', ate: 480 }));
  sair = (): void => this.tocar(() => {
    this.nota({ f: 95, t: 0, d: 0.26, v: 0.22, tipo: 'sawtooth', ate: 175 });
    this.sopro(0, 0.26, 0.18, 350, 1300);
  });
  estacionar = (): void => this.tocar(() => {
    this.nota({ f: 190, t: 0, d: 0.1, v: 0.3, ate: 110 });
    this.nota({ f: 1200, t: 0.02, d: 0.04, v: 0.05, tipo: 'square' });
  });
  flor = (i: number): void => this.tocar(() => this.nota({ f: ESCALA[Math.min(i, ESCALA.length - 1)]!, t: 0, d: 0.16, v: 0.16, tipo: 'triangle' }));
  partir = (): void => this.tocar(() => {
    this.nota({ f: 150, t: 0, d: 0.05, v: 0.25, tipo: 'square', ate: 90 });
    this.nota({ f: 587.33, t: 0.05, d: 0.12, v: 0.12 });
    this.nota({ f: 880, t: 0.12, d: 0.2, v: 0.13 });
  });
  bloqueio = (): void => this.tocar(() => {
    this.nota({ f: 170, t: 0, d: 0.09, v: 0.22, tipo: 'triangle', ate: 130 });
    this.nota({ f: 150, t: 0.1, d: 0.1, v: 0.2, tipo: 'triangle', ate: 115 });
  });
  revelar = (): void => this.tocar(() => [659.25, 987.77, 1318.51].forEach((f, i) => this.nota({ f, t: i * 0.06, d: 0.18, v: 0.1 })));
  destrancar = (): void => this.tocar(() => {
    this.nota({ f: 2100, t: 0, d: 0.04, v: 0.08, tipo: 'square' });
    this.nota({ f: 1500, t: 0.07, d: 0.09, v: 0.1, tipo: 'triangle', ate: 2300 });
  });
  vitoria = (): void => this.tocar(() => [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
    this.nota({ f, t: i * 0.11, d: 0.5, v: 0.16, tipo: 'triangle' });
    this.nota({ f: f / 2, t: i * 0.11, d: 0.6, v: 0.08 });
  }));
  derrota = (): void => this.tocar(() => [392, 349.23, 293.66].forEach((f, i) => this.nota({ f, t: i * 0.17, d: 0.36, v: 0.14, tipo: 'triangle' })));
  moeda = (): void => this.tocar(() => {
    this.nota({ f: 1318.51, t: 0, d: 0.09, v: 0.1, tipo: 'triangle' });
    this.nota({ f: 1975.53, t: 0.06, d: 0.26, v: 0.1, tipo: 'triangle' });
  });
  papel = (): void => this.tocar(() => {
    this.sopro(0, 0.22, 0.25, 2500, 5200);
    this.sopro(0.2, 0.3, 0.18, 4200, 2200);
  });

  /** Arpejos lentos sobre quatro acordes, com pequenas variações. */
  private tocarMusica(): void {
    const c = this.ctx;
    if (!c || !this.saida) return;
    const mix = c.createGain();
    mix.gain.value = 0.35;
    const filtro = c.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 1500;
    mix.connect(filtro).connect(this.saida);
    const acordes = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 261.63, 349.23, 440], [196, 246.94, 293.66, 392]];
    let passo = 0;
    let quando = c.currentTime + 0.1;
    const agendar = (): void => {
      // Volta do segundo plano sem disparar notas acumuladas.
      if (quando < c.currentTime) quando = c.currentTime + 0.1;
      while (quando < c.currentTime + 1.2) {
        const a = acordes[Math.floor(passo / 8) % 4]!;
        const toca = (f: number, d: number, v: number, tipo: OscillatorType): void => {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = tipo;
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, quando);
          g.gain.linearRampToValueAtTime(v, quando + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, quando + d);
          o.connect(g).connect(mix);
          o.start(quando);
          o.stop(quando + d + 0.05);
        };
        if (passo % 8 === 0) toca(a[0]! / 2, 3.4, 0.22, 'sine');
        if (passo % 8 === 0 || Math.random() < 0.62) toca(a[(passo * 3 + (Math.random() < 0.3 ? 1 : 0)) % 4]! * (Math.random() < 0.25 ? 2 : 1), 1.3, 0.12, 'triangle');
        passo++;
        quando += 0.46;
      }
    };
    agendar();
    const id = setInterval(agendar, 500);
    this.musica = {
      parar: () => {
        clearInterval(id);
        mix.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.2);
        setTimeout(() => mix.disconnect(), 300);
      },
    };
  }
}
