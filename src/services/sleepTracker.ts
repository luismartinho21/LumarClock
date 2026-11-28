import type { SleepMovementPoint, SleepSession } from '../types';

export interface SleepStatus {
  isTracking: boolean;
  session: SleepSession | null;
  currentSoundLevel: number; // 0 a 100
  estimatedPhase: 'awake' | 'light' | 'deep' | 'rem';
  wakeLockActive: boolean;
  micActive: boolean;
}

type SleepListener = (status: SleepStatus) => void;

class SleepTracker {
  private isTracking = false;
  private currentSession: SleepSession | null = null;
  private listeners: Set<SleepListener> = new Set();

  private wakeLock: any = null;
  private audioStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;

  private currentSoundLevel = 0;
  private micActive = false;
  private baselineNoise = 10;
  private movementPoints: SleepMovementPoint[] = [];

  constructor() {}

  public subscribe(listener: SleepListener): () => void {
    this.listeners.add(listener);
    this.notify();
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const status = this.getStatus();
    this.listeners.forEach((fn) => fn(status));
  }

  public getStatus(): SleepStatus {
    const phase = this.calculateCurrentPhase();
    return {
      isTracking: this.isTracking,
      session: this.currentSession,
      currentSoundLevel: this.currentSoundLevel,
      estimatedPhase: phase,
      wakeLockActive: !!this.wakeLock,
      micActive: this.micActive,
    };
  }

  public async startTracking(targetWakeTime: string) {
    if (this.isTracking) return;

    this.isTracking = true;
    this.movementPoints = [];
    const now = Date.now();

    this.currentSession = {
      id: 'sleep-' + now,
      startTime: now,
      targetWakeTime,
      movementPoints: [],
      estimatedCycles: 0,
      sleepScore: 0,
    };

    // 1. Ativar Wake Lock se suportado
    await this.requestWakeLock();

    // 2. Tentar inicializar microfone para detecção acústica de movimento
    await this.initMicrophone();

    this.notify();
  }

  private async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await (navigator as any).wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
          this.notify();
        });
      }
    } catch (e) {
      console.warn('Wake Lock não suportado ou negado:', e);
    }
  }

  private async initMicrophone() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      this.audioStream = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      source.connect(this.analyser);

      this.micActive = true;
      this.startAudioLoop();
    } catch {
      this.micActive = false;
      this.startSimulatedMovementLoop();
    }
  }

  private startAudioLoop() {
    if (!this.analyser) return;
    const buffer = new Uint8Array(this.analyser.frequencyBinCount);

    const checkLevel = () => {
      if (!this.isTracking || !this.analyser) return;

      this.analyser.getByteFrequencyData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) {
        sum += buffer[i];
      }
      const avg = sum / buffer.length;
      const normalized = Math.min(100, Math.round((avg / 128) * 100));
      this.currentSoundLevel = normalized;

      this.baselineNoise = this.baselineNoise * 0.99 + normalized * 0.01;

      if (normalized > this.baselineNoise + 15 && normalized > 20) {
        this.recordMovement(normalized);
      }

      this.notify();
      this.animFrameId = requestAnimationFrame(checkLevel);
    };

    this.animFrameId = requestAnimationFrame(checkLevel);
  }

  private startSimulatedMovementLoop() {
    const interval = window.setInterval(() => {
      if (!this.isTracking) {
        clearInterval(interval);
        return;
      }
      const phase = this.calculateCurrentPhase();
      let level = 5;
      if (phase === 'awake') level = 40 + Math.random() * 30;
      else if (phase === 'light') level = 15 + Math.random() * 25;
      else if (phase === 'rem') level = 10 + Math.random() * 15;
      else level = 2 + Math.random() * 8;

      this.currentSoundLevel = Math.round(level);

      if (level > 30) {
        this.recordMovement(this.currentSoundLevel);
      }
      this.notify();
    }, 2000);
  }

  private recordMovement(intensity: number) {
    const now = Date.now();
    const last = this.movementPoints[this.movementPoints.length - 1];
    if (last && now - last.timestamp < 8000) return;

    const pt: SleepMovementPoint = { timestamp: now, intensity };
    this.movementPoints.push(pt);
    if (this.currentSession) {
      this.currentSession.movementPoints = [...this.movementPoints];
    }
  }

  // Avalia se é o momento de ouro para despertar (Janela Inteligente)
  public isGoodTimeToWake(
    alarmTimeStr: string,
    windowMinutes: number
  ): { shouldWake: boolean; reason: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | null } {
    if (!this.isTracking) return { shouldWake: false, reason: null };

    const now = new Date();
    const [targetHour, targetMin] = alarmTimeStr.split(':').map(Number);
    const target = new Date();
    target.setHours(targetHour, targetMin, 0, 0);

    const diffMs = target.getTime() - now.getTime();
    const diffMinutes = diffMs / (1000 * 60);

    // Se passou do horário limite
    if (diffMinutes <= 0 && diffMinutes > -5) {
      return { shouldWake: true, reason: 'scheduled_time' };
    }

    // Se estiver dentro da Janela Inteligente (ex: 20 ou 30 min antes)
    if (windowMinutes > 0 && diffMinutes > 0 && diffMinutes <= windowMinutes) {
      // 1. Detecção de Movimento acústico nos lençóis
      const recentMovements = this.movementPoints.filter((p) => Date.now() - p.timestamp < 3 * 60 * 1000);
      const isMoving = recentMovements.length > 0;

      // 2. Fase ultradiana estimada em 'light' (sono leve)
      const phase = this.calculateCurrentPhase();

      if (isMoving || phase === 'light') {
        return { shouldWake: true, reason: 'smart_cycle' };
      }
    }

    return { shouldWake: false, reason: null };
  }

  // Estimador de fase: Ciclo circadiano ultradiano padrão de 90 minutos
  public calculateCurrentPhase(): 'awake' | 'light' | 'deep' | 'rem' {
    if (!this.isTracking || !this.currentSession) return 'awake';

    const elapsedMinutes = (Date.now() - this.currentSession.startTime) / (1000 * 60);
    if (elapsedMinutes < 15) return 'awake';

    const minuteInCycle = (elapsedMinutes - 15) % 90;
    if (minuteInCycle < 25) return 'light';
    if (minuteInCycle < 65) return 'deep';
    if (minuteInCycle < 80) return 'rem';
    return 'light';
  }

  public stopTracking(
    wakeReason?: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual',
    challengeSeconds?: number
  ): SleepSession | null {
    if (!this.isTracking) return null;

    this.isTracking = false;
    const now = Date.now();

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    if (this.audioStream) {
      this.audioStream.getTracks().forEach((t) => t.stop());
      this.audioStream = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.micActive = false;

    if (this.wakeLock) {
      try {
        this.wakeLock.release();
      } catch {
        // ignore
      }
      this.wakeLock = null;
    }

    if (this.currentSession) {
      this.currentSession.endTime = now;
      this.currentSession.wakeReason = wakeReason;
      this.currentSession.challengeTimeSpentSeconds = challengeSeconds;

      const durationHours = (now - this.currentSession.startTime) / (1000 * 60 * 60);
      const cycles = Math.max(0, Math.floor(durationHours / 1.5));
      this.currentSession.estimatedCycles = cycles;

      // Calcular Sleep Score
      let score = 50;
      if (durationHours >= 7 && durationHours <= 9) score = 95;
      else if (durationHours >= 6) score = 80;
      else if (durationHours >= 5) score = 65;
      else score = 45;

      if (wakeReason === 'smart_cycle' || wakeReason === 'heart_rate_spike') {
        score = Math.min(100, score + 8);
      }

      this.currentSession.sleepScore = score;
    }

    const finished = this.currentSession;
    this.currentSession = null;
    this.notify();
    return finished;
  }
}

export const sleepTracker = new SleepTracker();
