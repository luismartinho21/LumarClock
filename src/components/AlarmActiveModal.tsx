import { useState, useEffect } from 'react';
import type { FC } from 'react';
import confetti from 'canvas-confetti';
import { getChallengeCountForDifficulty, type AlarmConfig, type ChallengeType } from '../types';
import { audioEngine } from '../services/audioEngine';
import { nativeAlarmService } from '../services/nativeAlarmService';
import { MathChallenge } from './challenges/MathChallenge';
import { MemoryChallenge } from './challenges/MemoryChallenge';
import { TypingChallenge } from './challenges/TypingChallenge';
import { ReflexChallenge } from './challenges/ReflexChallenge';
import { ShakeChallenge } from './challenges/ShakeChallenge';
import { AlertTriangle, BellOff, Volume2, ShieldAlert, Heart } from 'lucide-react';

interface AlarmActiveModalProps {
  alarm: AlarmConfig;
  wakeReason?: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual';
  onDismiss: (timeSpentSeconds: number) => void;
}

export const AlarmActiveModal: FC<AlarmActiveModalProps> = ({ alarm, wakeReason, onDismiss }) => {
  const [secondsRinging, setSecondsRinging] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedChallengeType, setSelectedChallengeType] = useState<ChallengeType>('math');

  // Determinar contagem de desafios baseada na regra solicitada:
  // Modo Normal: 1 | Difícil: 3 | Insano: 5
  const countRequired = getChallengeCountForDifficulty(alarm.challengeDifficulty);

  useEffect(() => {
    if (alarm.challengeType === 'random') {
      const types: ChallengeType[] = ['math', 'memory', 'typing', 'reflex', 'shake'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      setSelectedChallengeType(chosen);
    } else {
      setSelectedChallengeType(alarm.challengeType);
    }
  }, [alarm.challengeType]);

  useEffect(() => {
    audioEngine.startAlarm(alarm.soundType, alarm.volume, alarm.volumeBoost);

    const timer = setInterval(() => {
      setSecondsRinging((prev) => prev + 1);
    }, 1000);

    return () => {
      clearInterval(timer);
      audioEngine.stopAlarm();
      nativeAlarmService.stopAlarmSound();
    };
  }, [alarm]);

  const handleChallengeSuccess = () => {
    audioEngine.stopAlarm();
    nativeAlarmService.stopAlarmSound();
    setIsSuccess(true);

    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch {
      // ignore
    }

    setTimeout(() => {
      onDismiss(secondsRinging);
    }, 2000);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m > 0 ? `${m}m ` : ''}${s}s`;
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-4 sm:p-6 overflow-y-auto ${
        alarm.flashScreen && !isSuccess
          ? 'animate-strobe bg-red-950 text-white'
          : 'bg-slate-950 text-white'
      }`}
    >
      {/* Top Banner Alert */}
      <div className="w-full max-w-md flex flex-col items-center text-center mt-2">
        <div className="flex items-center gap-2 bg-red-600/90 text-white px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase shadow-lg shadow-red-700/50 animate-pulse">
          <ShieldAlert className="w-4 h-4" />
          {isSuccess ? 'DESPERTADOR DESATIVADO' : 'ALARME ATIVO - SOM MÁXIMO'}
        </div>

        <h1 className="font-digital text-5xl sm:text-6xl font-extrabold my-2 tracking-tight text-white neon-glow-red">
          {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </h1>

        {wakeReason === 'heart_rate_spike' && (
          <div className="bg-rose-950/90 border border-rose-500/60 text-rose-300 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 mb-2 animate-bounce">
            <Heart className="w-3.5 h-3.5 text-rose-400 animate-pulse fill-rose-500" />
            <span>Despertar por Batimentos: Seu coração acelerou no ponto ideal do sono leve!</span>
          </div>
        )}

        {wakeReason === 'smart_cycle' && (
          <div className="bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 mb-2">
            <span>✨</span>
            <span>Despertar Inteligente: Ativado no ápice do seu sono leve!</span>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="flex items-center gap-1 font-mono">
            <Volume2 className="w-3.5 h-3.5 text-rose-400 animate-bounce" />
            Tocando há: <strong className="text-white font-bold">{formatSeconds(secondsRinging)}</strong>
          </span>
          <span>•</span>
          <span className="font-semibold text-rose-300">
            Dificuldade:{' '}
            {alarm.challengeDifficulty === 'easy'
              ? 'Normal (1)'
              : alarm.challengeDifficulty === 'medium'
              ? 'Difícil (3)'
              : 'Insano (5)'}
          </span>
        </div>
      </div>

      {/* Middle: Challenge area */}
      <div className="w-full max-w-md my-auto py-4">
        {isSuccess ? (
          <div className="flex flex-col items-center justify-center p-8 bg-slate-900/90 backdrop-blur rounded-3xl border border-emerald-500/50 text-center shadow-2xl animate-scale-in">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 border-2 border-emerald-400 animate-bounce">
              <BellOff className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Você Conseguiu!</h2>
            <p className="text-slate-300 text-sm mb-4">
              Desafio superado em <strong>{formatSeconds(secondsRinging)}</strong>. Seu cérebro acordou por completo!
            </p>
            <div className="text-xs text-emerald-400 font-semibold bg-emerald-950/60 px-4 py-2 rounded-xl">
              Tenha um dia extraordinário e produtivo! 🚀
            </div>
          </div>
        ) : (
          <div className="w-full">
            {selectedChallengeType === 'math' && (
              <MathChallenge
                difficulty={alarm.challengeDifficulty}
                requiredCount={countRequired}
                onSuccess={handleChallengeSuccess}
              />
            )}
            {selectedChallengeType === 'memory' && (
              <MemoryChallenge
                requiredRounds={countRequired}
                sequenceLength={alarm.challengeDifficulty === 'easy' ? 4 : 5}
                onSuccess={handleChallengeSuccess}
              />
            )}
            {selectedChallengeType === 'typing' && (
              <TypingChallenge
                requiredCount={countRequired}
                onSuccess={handleChallengeSuccess}
              />
            )}
            {selectedChallengeType === 'reflex' && (
              <ReflexChallenge
                requiredHits={countRequired}
                onSuccess={handleChallengeSuccess}
              />
            )}
            {selectedChallengeType === 'shake' && (
              <ShakeChallenge
                requiredEnergy={countRequired === 1 ? 30 : countRequired === 3 ? 65 : 100}
                onSuccess={handleChallengeSuccess}
              />
            )}
          </div>
        )}
      </div>

      {/* Bottom Info */}
      <div className="w-full max-w-md text-center text-xs text-slate-400 pb-2">
        {!isSuccess && (
          <p className="flex items-center justify-center gap-1.5 text-rose-300/80">
            <AlertTriangle className="w-3.5 h-3.5" />
            O som continuará tocando até você concluir o desafio. Sem atalhos!
          </p>
        )}
      </div>
    </div>
  );
};
