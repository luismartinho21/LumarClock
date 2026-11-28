import type { AlarmSoundType, RelaxingSoundType } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private isAlarmPlaying = false;
  private alarmNodes: {
    oscillators: OscillatorNode[];
    gains: GainNode[];
    intervals: number[];
  } = { oscillators: [], gains: [], intervals: [] };

  private ambientNodes: {
    sources: (AudioNode | OscillatorNode | AudioBufferSourceNode)[];
    gains: GainNode[];
    intervals: number[];
  } = { sources: [], gains: [], intervals: [] };

  private getContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // --- EFEITOS SONOROS DE FEEDBACK (UI) ---
  public playFeedback(type: 'click' | 'correct' | 'wrong' | 'victory') {
    try {
      const ctx = this.getContext();
      const now = ctx.currentTime;

      if (type === 'click') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'correct') {
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.07);
          gain.gain.setValueAtTime(0, now + i * 0.07);
          gain.gain.linearRampToValueAtTime(0.2, now + i * 0.07 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.07);
          osc.stop(now + i * 0.07 + 0.26);
        });
      } else if (type === 'wrong') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.setValueAtTime(120, now + 0.12);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === 'victory') {
        const chord = [440, 554.37, 659.25, 880]; // A major
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(0.25, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 1.3);
        });
      }
    } catch (e) {
      console.warn('Audio feedback error:', e);
    }
  }

  // --- GERADOR DE SONS DE ALARME DE ALTA INTENSIDADE ---
  private currentActiveSoundType: AlarmSoundType | null = null;
  private soundChangeInterval: number | null = null;

  public getActiveSoundType(): AlarmSoundType | null {
    return this.currentActiveSoundType;
  }

  public startAlarm(type: AlarmSoundType, volume = 1.0, boost = true) {
    if (this.isAlarmPlaying) return;
    this.stopAlarm();
    this.isAlarmPlaying = true;
    this.currentActiveSoundType = type;

    try {
      const ctx = this.getContext();

      // Master chain with Compressor for boost
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(boost ? -30 : -20, ctx.currentTime);
      compressor.knee.setValueAtTime(40, ctx.currentTime);
      compressor.ratio.setValueAtTime(boost ? 20 : 8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.15, ctx.currentTime);

      const masterGain = ctx.createGain();
      const targetGain = boost ? Math.min(volume * 1.8, 2.5) : volume;
      masterGain.gain.setValueAtTime(targetGain, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      const AVAILABLE_SOUNDS: Exclude<AlarmSoundType, 'random'>[] = [
        'siren',
        'infernal_beep',
        'airhorn',
        'penetrating_pulse',
        'apocalypse_klaxon',
        'fire_alarm_strobe',
        'metal_screech',
        'chaos_multitone',
      ];

      if (type === 'random') {
        // Modo Anti-Habituação: Começa com um som aleatório e troca a cada 7 segundos
        let soundPool = [...AVAILABLE_SOUNDS].sort(() => Math.random() - 0.5);
        let currentIdx = 0;

        const playNextRandomSound = () => {
          if (!this.isAlarmPlaying) return;
          this.stopSoundGeneratorsOnly();
          const nextSound = soundPool[currentIdx % soundPool.length];
          currentIdx++;
          this.buildSpecificSound(nextSound, ctx, compressor);
        };

        playNextRandomSound();

        // Alternador de som dinâmico anti-hábito
        this.soundChangeInterval = window.setInterval(() => {
          if (!this.isAlarmPlaying) return;
          playNextRandomSound();
        }, 7500);
      } else {
        this.buildSpecificSound(type, ctx, compressor);
      }

      // Haptic vibration se suportado
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate([600, 200, 600, 200, 1000]);
          const vibInterval = window.setInterval(() => {
            if (this.isAlarmPlaying && 'vibrate' in navigator) {
              navigator.vibrate([600, 200, 600, 200, 1000]);
            }
          }, 2600);
          this.alarmNodes.intervals.push(vibInterval);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      console.error('Falha ao iniciar alarme:', err);
    }
  }

  private stopSoundGeneratorsOnly() {
    this.alarmNodes.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.alarmNodes.oscillators = [];

    this.alarmNodes.gains.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        // ignore
      }
    });
    this.alarmNodes.gains = [];

    // Limpa apenas os intervalos de som, mantendo os de vibração
    this.alarmNodes.intervals.forEach((id) => clearInterval(id));
    this.alarmNodes.intervals = [];
  }

  private buildSpecificSound(
    sound: Exclude<AlarmSoundType, 'random'>,
    ctx: AudioContext,
    destination: AudioNode
  ) {
    switch (sound) {
      case 'siren':
        this.buildSiren(ctx, destination);
        break;
      case 'infernal_beep':
        this.buildInfernalBeep(ctx, destination);
        break;
      case 'airhorn':
        this.buildAirhorn(ctx, destination);
        break;
      case 'penetrating_pulse':
        this.buildPenetratingPulse(ctx, destination);
        break;
      case 'apocalypse_klaxon':
        this.buildApocalypseKlaxon(ctx, destination);
        break;
      case 'fire_alarm_strobe':
        this.buildFireAlarmStrobe(ctx, destination);
        break;
      case 'metal_screech':
        this.buildMetalScreech(ctx, destination);
        break;
      case 'chaos_multitone':
        this.buildChaosMultitone(ctx, destination);
        break;
    }
  }

  private buildSiren(ctx: AudioContext, destination: AudioNode) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(90, ctx.currentTime);

    // LFO modula a frequência de 550Hz a 1350Hz
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.4, ctx.currentTime); // Ciclo de varredura
    lfoGain.gain.setValueAtTime(450, ctx.currentTime);

    osc1.frequency.setValueAtTime(950, ctx.currentTime);
    osc2.frequency.setValueAtTime(960, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.65, ctx.currentTime);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    subOsc.connect(gainNode);
    gainNode.connect(destination);

    osc1.start();
    osc2.start();
    subOsc.start();
    lfo.start();

    this.alarmNodes.oscillators.push(osc1, osc2, subOsc, lfo);
    this.alarmNodes.gains.push(gainNode, lfoGain);
  }

  private buildInfernalBeep(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.connect(destination);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'sawtooth';

    osc1.frequency.setValueAtTime(3200, ctx.currentTime);
    osc2.frequency.setValueAtTime(4100, ctx.currentTime);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc1.start();
    osc2.start();

    this.alarmNodes.oscillators.push(osc1, osc2);
    this.alarmNodes.gains.push(gainNode);

    // Sequência rítmica irritante e acelerada
    let step = 0;
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      step++;
      const isBurst = (step % 8) < 4;
      if (isBurst) {
        gainNode.gain.setValueAtTime(0.8, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      }
    }, 120);
    this.alarmNodes.intervals.push(interval);
  }

  private buildAirhorn(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.connect(destination);

    // Stack de buzina potente (harmônicos)
    const freqs = [185, 233, 277, 370, 554];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.connect(gainNode);
      osc.start();
      this.alarmNodes.oscillators.push(osc);
    });

    this.alarmNodes.gains.push(gainNode);

    // Disparos ritmados de buzina (brap-brap-braaaap)
    const playBurst = (duration: number) => {
      const now = ctx.currentTime;
      gainNode.gain.setValueAtTime(0.7, now);
      gainNode.gain.linearRampToValueAtTime(0.8, now + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
    };

    let count = 0;
    playBurst(0.4);
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      count++;
      if (count % 4 === 1 || count % 4 === 2) {
        playBurst(0.25);
      } else if (count % 4 === 3) {
        playBurst(0.7);
      }
    }, 450);
    this.alarmNodes.intervals.push(interval);
  }

  private buildPenetratingPulse(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.connect(destination);

    // Tritone dissonante (C6 e F#6) que acorda qualquer cérebro humano
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(1046.5, ctx.currentTime); // C6
    osc2.frequency.setValueAtTime(1479.98, ctx.currentTime); // F#6

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc1.start();
    osc2.start();

    this.alarmNodes.oscillators.push(osc1, osc2);
    this.alarmNodes.gains.push(gainNode);

    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      gainNode.gain.setValueAtTime(0.9, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    }, 180);
    this.alarmNodes.intervals.push(interval);
  }

  private buildApocalypseKlaxon(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.8, ctx.currentTime);
    gainNode.connect(destination);

    // Subgrave potente 75Hz para vibração física
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(75, ctx.currentTime);
    subOsc.connect(gainNode);
    subOsc.start();

    // Corneta Klaxon com modulação de frequência agressiva
    const horn1 = ctx.createOscillator();
    const horn2 = ctx.createOscillator();
    horn1.type = 'sawtooth';
    horn2.type = 'square';

    horn1.frequency.setValueAtTime(580, ctx.currentTime);
    horn2.frequency.setValueAtTime(870, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(1.8, ctx.currentTime);
    lfoGain.gain.setValueAtTime(650, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(horn1.frequency);
    lfoGain.connect(horn2.frequency);

    horn1.connect(gainNode);
    horn2.connect(gainNode);

    horn1.start();
    horn2.start();
    lfo.start();

    this.alarmNodes.oscillators.push(subOsc, horn1, horn2, lfo);
    this.alarmNodes.gains.push(gainNode, lfoGain);

    let on = true;
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      on = !on;
      gainNode.gain.setValueAtTime(on ? 0.9 : 0.2, now);
    }, 400);
    this.alarmNodes.intervals.push(interval);
  }

  private buildFireAlarmStrobe(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.connect(destination);

    // Frequência estridente de alarme de incêndio comercial (3050Hz + 3120Hz)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(3050, ctx.currentTime);
    osc2.frequency.setValueAtTime(3120, ctx.currentTime);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc1.start();
    osc2.start();

    this.alarmNodes.oscillators.push(osc1, osc2);
    this.alarmNodes.gains.push(gainNode);

    // Padrão Temporal Code-3
    let step = 0;
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      step = (step + 1) % 8;
      if (step === 0 || step === 2 || step === 4) {
        gainNode.gain.setValueAtTime(0.95, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      }
    }, 500);
    this.alarmNodes.intervals.push(interval);
  }

  private buildMetalScreech(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.7, ctx.currentTime);
    gainNode.connect(destination);

    // FM Synthesis de metal estridente / feedback cortante
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(2850, ctx.currentTime);

    modulator.type = 'square';
    modulator.frequency.setValueAtTime(185, ctx.currentTime);
    modGain.gain.setValueAtTime(1400, ctx.currentTime);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    carrier.connect(gainNode);
    carrier.start();
    modulator.start();

    this.alarmNodes.oscillators.push(carrier, modulator);
    this.alarmNodes.gains.push(gainNode, modGain);

    let high = true;
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      high = !high;
      gainNode.gain.setValueAtTime(high ? 0.9 : 0.05, now);
    }, 70);
    this.alarmNodes.intervals.push(interval);
  }

  private buildChaosMultitone(ctx: AudioContext, destination: AudioNode) {
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.85, ctx.currentTime);
    gainNode.connect(destination);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'sawtooth';

    const pitches = [880, 1174, 1480, 1760, 2093, 2637, 3135, 3520, 4186];
    osc1.frequency.setValueAtTime(1174, ctx.currentTime);
    osc2.frequency.setValueAtTime(1760, ctx.currentTime);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc1.start();
    osc2.start();

    this.alarmNodes.oscillators.push(osc1, osc2);
    this.alarmNodes.gains.push(gainNode);

    // Salto caótico de frequências a cada 110ms - impede neuro-adaptação e hábito
    const interval = window.setInterval(() => {
      if (!this.isAlarmPlaying) return;
      const now = ctx.currentTime;
      const p1 = pitches[Math.floor(Math.random() * pitches.length)];
      const p2 = pitches[Math.floor(Math.random() * pitches.length)];
      osc1.frequency.setValueAtTime(p1, now);
      osc2.frequency.setValueAtTime(p2 + (Math.random() * 40 - 20), now);
    }, 110);
    this.alarmNodes.intervals.push(interval);
  }

  public stopAlarm() {
    this.isAlarmPlaying = false;
    this.currentActiveSoundType = null;
    if (this.soundChangeInterval !== null) {
      clearInterval(this.soundChangeInterval);
      this.soundChangeInterval = null;
    }
    this.alarmNodes.intervals.forEach((id) => clearInterval(id));
    this.alarmNodes.intervals = [];

    this.alarmNodes.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.alarmNodes.oscillators = [];

    this.alarmNodes.gains.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        // ignore
      }
    });
    this.alarmNodes.gains = [];

    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore
      }
    }
  }

  public previewAlarm(type: AlarmSoundType, volume = 0.8, durationMs = 2500) {
    this.startAlarm(type, volume, false);
    setTimeout(() => {
      this.stopAlarm();
    }, durationMs);
  }

  // --- SONS RELAXANTES PARA DORMIR (SLEEP AMBIENCE) ---
  public startAmbientSound(type: RelaxingSoundType, volume = 0.5) {
    this.stopAmbientSound();
    if (type === 'off') return;

    try {
      const ctx = this.getContext();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(volume, ctx.currentTime);
      masterGain.connect(ctx.destination);
      this.ambientNodes.gains.push(masterGain);

      if (type === 'rain' || type === 'brown_noise') {
        // Criar gerador de ruído rosa/marrom com buffer
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);

        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          // Brown noise integration
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        if (type === 'rain') {
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1100, ctx.currentTime);
        } else {
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(450, ctx.currentTime);
        }

        whiteNoise.connect(filter);
        filter.connect(masterGain);
        whiteNoise.start();

        this.ambientNodes.sources.push(whiteNoise);
      } else if (type === 'binaural_alpha') {
        // Onda Binaural Alfa: 432Hz no ouvido e 442Hz no outro (diferencial de 10Hz = estado Alpha relaxante)
        const merger = ctx.createChannelMerger(2);

        const oscL = ctx.createOscillator();
        const oscR = ctx.createOscillator();

        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.setValueAtTime(432, ctx.currentTime);
        oscR.frequency.setValueAtTime(442, ctx.currentTime);

        const gainL = ctx.createGain();
        const gainR = ctx.createGain();
        gainL.gain.setValueAtTime(0.5, ctx.currentTime);
        gainR.gain.setValueAtTime(0.5, ctx.currentTime);

        oscL.connect(gainL);
        oscR.connect(gainR);
        gainL.connect(merger, 0, 0);
        gainR.connect(merger, 0, 1);

        merger.connect(masterGain);
        oscL.start();
        oscR.start();

        this.ambientNodes.sources.push(oscL, oscR);
      } else if (type === 'fireplace') {
        // Fogueira com ruído suave + estalos
        const bufferSize = ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.2;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);

        noise.connect(filter);
        filter.connect(masterGain);
        noise.start();
        this.ambientNodes.sources.push(noise);

        // Estalos esporádicos
        const crackleInterval = window.setInterval(() => {
          if (Math.random() > 0.4) {
            const crackleOsc = ctx.createOscillator();
            const crackleGain = ctx.createGain();
            crackleOsc.type = 'triangle';
            crackleOsc.frequency.setValueAtTime(800 + Math.random() * 1200, ctx.currentTime);
            crackleGain.gain.setValueAtTime(0.2 * volume, ctx.currentTime);
            crackleGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
            crackleOsc.connect(crackleGain);
            crackleGain.connect(masterGain);
            crackleOsc.start();
            crackleOsc.stop(ctx.currentTime + 0.06);
          }
        }, 300);
        this.ambientNodes.intervals.push(crackleInterval);
      }
    } catch (e) {
      console.warn('Erro ao reproduzir som ambiente:', e);
    }
  }

  public stopAmbientSound() {
    this.ambientNodes.intervals.forEach((id) => clearInterval(id));
    this.ambientNodes.intervals = [];

    this.ambientNodes.sources.forEach((s) => {
      try {
        if ('stop' in s && typeof s.stop === 'function') {
          s.stop();
        }
        s.disconnect();
      } catch {
        // ignore
      }
    });
    this.ambientNodes.sources = [];

    this.ambientNodes.gains.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        // ignore
      }
    });
    this.ambientNodes.gains = [];
  }
}

export const audioEngine = new AudioEngine();
