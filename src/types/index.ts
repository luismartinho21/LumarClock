export type AlarmSoundType =
  | 'random'
  | 'siren'
  | 'infernal_beep'
  | 'airhorn'
  | 'penetrating_pulse'
  | 'apocalypse_klaxon'
  | 'fire_alarm_strobe'
  | 'metal_screech'
  | 'chaos_multitone';

export type ChallengeType = 'math' | 'memory' | 'typing' | 'reflex' | 'shake' | 'random';

export type ChallengeDifficulty = 'easy' | 'medium' | 'hard';

export type RelaxingSoundType = 'rain' | 'brown_noise' | 'binaural_alpha' | 'fireplace' | 'off';

export function getChallengeCountForDifficulty(difficulty: ChallengeDifficulty): number {
  switch (difficulty) {
    case 'easy':
      return 1; // Normal: apenas 1 questão / rodada
    case 'medium':
      return 3; // Difícil: 3 questões / rodadas
    case 'hard':
      return 5; // Insano: 5 questões / rodadas
  }
}

export interface AlarmConfig {
  id: string;
  time: string; // "HH:MM"
  label: string;
  enabled: boolean;
  days: number[]; // 0 = Domingo, 1 = Segunda, ... 6 = Sábado
  smartWindowMinutes: number; // 0 (desativado), 15, 20, 30 minutos
  soundType: AlarmSoundType;
  volume: number; // 0.0 to 1.0
  volumeBoost: boolean; // Ultra volume compressor boost
  vibration: boolean;
  flashScreen: boolean;
  challengeType: ChallengeType;
  challengeDifficulty: ChallengeDifficulty;
  challengeCountRequired?: number;
}

export interface SleepMovementPoint {
  timestamp: number;
  intensity: number; // 0 to 100
  bpm?: number;
}

export interface SleepSession {
  id: string;
  startTime: number;
  endTime?: number;
  targetWakeTime: string;
  alarmFiredTime?: number;
  wakeReason?: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual';
  movementPoints: SleepMovementPoint[];
  estimatedCycles: number;
  sleepScore: number;
  averageBpm?: number;
  lowestBpm?: number;
  challengeTimeSpentSeconds?: number;
}
