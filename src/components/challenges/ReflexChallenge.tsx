import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { Target, Zap } from 'lucide-react';

interface ReflexChallengeProps {
  requiredHits?: number;
  onSuccess: () => void;
}

export const ReflexChallenge: FC<ReflexChallengeProps> = ({ requiredHits = 1, onSuccess }) => {
  const [hits, setHits] = useState(0);
  const [targetPos, setTargetPos] = useState({ top: 50, left: 50 });

  const moveTarget = () => {
    const top = Math.floor(Math.random() * 70) + 15;
    const left = Math.floor(Math.random() * 70) + 15;
    setTargetPos({ top, left });
  };

  useEffect(() => {
    moveTarget();
    const interval = setInterval(() => {
      moveTarget();
    }, 1300);
    return () => clearInterval(interval);
  }, [hits]);

  const handleTargetHit = () => {
    audioEngine.playFeedback('correct');
    const nextHits = hits + 1;
    setHits(nextHits);

    if (nextHits >= requiredHits) {
      audioEngine.playFeedback('victory');
      setTimeout(onSuccess, 300);
    } else {
      moveTarget();
    }
  };

  return (
    <div className="flex flex-col items-center max-w-sm w-full mx-auto p-4 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-amber-500/40 shadow-2xl">
      <div className="flex items-center gap-2 mb-1 text-amber-400 text-xs font-bold uppercase tracking-widest">
        <Zap className="w-4 h-4 text-amber-400" />
        Desafio de Reflexo Rápido
      </div>

      {/* Progress */}
      <div className="flex gap-2 my-2">
        {Array.from({ length: requiredHits }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i < hits ? 'w-8 bg-amber-400 shadow-md shadow-amber-500/50' : 'w-2.5 bg-slate-700'
            }`}
          />
        ))}
      </div>

      <p className="text-slate-300 text-xs mb-2">
        Toque no alvo fugitivo antes que ele suma ({hits}/{requiredHits})
      </p>

      {/* Arena */}
      <div className="relative w-full h-64 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none">
        <div
          onClick={handleTargetHit}
          style={{
            top: `${targetPos.top}%`,
            left: `${targetPos.left}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center shadow-lg shadow-amber-500/50 transform active:scale-90 transition-all duration-150 animate-bounce"
        >
          <Target className="w-8 h-8 text-slate-950 stroke-[2.5]" />
        </div>
      </div>
    </div>
  );
};
