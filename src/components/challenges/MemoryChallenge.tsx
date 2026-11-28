import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { Sparkles } from 'lucide-react';

interface MemoryChallengeProps {
  requiredRounds?: number;
  sequenceLength?: number;
  onSuccess: () => void;
}

const COLORS = [
  { id: 0, label: 'Vermelho', bg: 'bg-red-500', activeBg: 'bg-red-300 ring-8 ring-red-400', shadow: 'shadow-red-500/50', freq: 440 },
  { id: 1, label: 'Azul', bg: 'bg-sky-500', activeBg: 'bg-sky-300 ring-8 ring-sky-400', shadow: 'shadow-sky-500/50', freq: 554.37 },
  { id: 2, label: 'Verde', bg: 'bg-emerald-500', activeBg: 'bg-emerald-300 ring-8 ring-emerald-400', shadow: 'shadow-emerald-500/50', freq: 659.25 },
  { id: 3, label: 'Amarelo', bg: 'bg-amber-400', activeBg: 'bg-amber-200 ring-8 ring-amber-300', shadow: 'shadow-amber-400/50', freq: 880 },
];

export const MemoryChallenge: FC<MemoryChallengeProps> = ({
  requiredRounds = 1,
  sequenceLength = 4,
  onSuccess,
}) => {
  const [completedRounds, setCompletedRounds] = useState(0);
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [activeButton, setActiveButton] = useState<number | null>(null);
  const [isShowingSequence, setIsShowingSequence] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Observe a sequência sonora...');

  useEffect(() => {
    startNewRound();
  }, [completedRounds]);

  const playTone = (freq: number) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // ignore
    }
  };

  const startNewRound = () => {
    const newSeq: number[] = [];
    const length = sequenceLength + (completedRounds > 0 ? 1 : 0);
    for (let i = 0; i < length; i++) {
      newSeq.push(Math.floor(Math.random() * 4));
    }
    setSequence(newSeq);
    setUserStep(0);
    playSequence(newSeq);
  };

  const playSequence = async (seq: number[]) => {
    setIsShowingSequence(true);
    setStatusMessage(`🧠 Rodada ${completedRounds + 1}/${requiredRounds}: Memorize o padrão...`);

    for (let i = 0; i < seq.length; i++) {
      await new Promise((r) => setTimeout(r, 380));
      const colorIndex = seq[i];
      setActiveButton(colorIndex);
      playTone(COLORS[colorIndex].freq);
      await new Promise((r) => setTimeout(r, 420));
      setActiveButton(null);
    }

    setIsShowingSequence(false);
    setStatusMessage('Sua vez! Repita a sequência:');
  };

  const handleColorClick = (id: number) => {
    if (isShowingSequence) return;

    setActiveButton(id);
    playTone(COLORS[id].freq);
    setTimeout(() => setActiveButton(null), 250);

    if (sequence[userStep] === id) {
      const nextStep = userStep + 1;
      setUserStep(nextStep);

      if (nextStep === sequence.length) {
        audioEngine.playFeedback('correct');
        const nextRound = completedRounds + 1;
        setCompletedRounds(nextRound);

        if (nextRound >= requiredRounds) {
          audioEngine.playFeedback('victory');
          setStatusMessage('Desafio concluído!');
          setTimeout(onSuccess, 500);
        } else {
          setStatusMessage(`Rodada ${nextRound} concluída! Preparando próxima...`);
        }
      }
    } else {
      audioEngine.playFeedback('wrong');
      setStatusMessage('Errou o tom! Reiniciando sequência...');
      setTimeout(() => {
        startNewRound();
      }, 900);
    }
  };

  return (
    <div className="flex flex-col items-center max-w-sm w-full mx-auto p-5 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-sky-500/40 shadow-2xl">
      <div className="flex items-center gap-2 mb-1 text-sky-400 text-xs font-bold uppercase tracking-widest">
        <Sparkles className="w-4 h-4 text-sky-400" />
        Genius Matinal (Memória Sonora)
      </div>

      <p className="text-white font-medium text-xs mb-1 text-center">{statusMessage}</p>

      {/* Progress of rounds */}
      <div className="flex gap-2 my-2">
        {Array.from({ length: requiredRounds }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i < completedRounds ? 'w-8 bg-sky-400 shadow-md shadow-sky-500/50' : 'w-2.5 bg-slate-700'
            }`}
          />
        ))}
      </div>

      {/* 2x2 Simon Grid */}
      <div className="grid grid-cols-2 gap-3.5 w-60 h-60 my-2">
        {COLORS.map((c) => {
          const isActive = activeButton === c.id;
          return (
            <button
              key={c.id}
              disabled={isShowingSequence}
              onClick={() => handleColorClick(c.id)}
              className={`rounded-3xl transition-all duration-150 transform active:scale-95 shadow-lg ${
                isActive ? `${c.activeBg} scale-105 ${c.shadow}` : `${c.bg} opacity-85 hover:opacity-100`
              }`}
            />
          );
        })}
      </div>

      <p className="text-slate-400 text-[11px] mt-2">
        {isShowingSequence ? 'Aguarde o som tocar...' : `Toque nas cores certas (${userStep}/${sequence.length})`}
      </p>
    </div>
  );
};
