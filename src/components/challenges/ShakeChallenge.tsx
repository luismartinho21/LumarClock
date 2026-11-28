import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { Flame, Smartphone } from 'lucide-react';

interface ShakeChallengeProps {
  requiredEnergy?: number;
  onSuccess: () => void;
}

export const ShakeChallenge: FC<ShakeChallengeProps> = ({ requiredEnergy = 40, onSuccess }) => {
  const [energy, setEnergy] = useState(0);
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    const decayInterval = setInterval(() => {
      setEnergy((prev) => Math.max(0, prev - 2));
    }, 200);
    return () => clearInterval(decayInterval);
  }, []);

  useEffect(() => {
    let lastX = 0, lastY = 0, lastZ = 0;
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const delta = Math.abs((acc.x || 0) - lastX) + Math.abs((acc.y || 0) - lastY) + Math.abs((acc.z || 0) - lastZ);
      if (delta > 20) {
        addEnergy(8);
      }
      lastX = acc.x || 0;
      lastY = acc.y || 0;
      lastZ = acc.z || 0;
    };

    if (window.DeviceMotionEvent) {
      window.addEventListener('devicemotion', handleMotion);
    }
    return () => {
      if (window.DeviceMotionEvent) {
        window.removeEventListener('devicemotion', handleMotion);
      }
    };
  }, [energy]);

  const addEnergy = (amount = 6) => {
    audioEngine.playFeedback('click');
    setTapCount((prev) => prev + 1);
    setEnergy((prev) => {
      const next = prev + amount;
      if (next >= requiredEnergy) {
        audioEngine.playFeedback('victory');
        setTimeout(onSuccess, 300);
        return requiredEnergy;
      }
      return next;
    });
  };

  const progressPercent = Math.min(100, Math.round((energy / requiredEnergy) * 100));

  return (
    <div className="flex flex-col items-center max-w-sm w-full mx-auto p-5 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-orange-500/40 shadow-2xl">
      <div className="flex items-center gap-2 mb-2 text-orange-400 text-xs font-bold uppercase tracking-widest">
        <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
        Sobrecarga de Adrenalina Matinal
      </div>

      <p className="text-slate-300 text-xs text-center mb-3">
        Chacoalhe o aparelho ou toque no botão para encher a barra!
      </p>

      {/* Energy Gauge */}
      <div className="w-full bg-slate-950 p-3 rounded-2xl border border-slate-800 mb-4">
        <div className="flex justify-between text-xs font-bold mb-1 text-slate-300">
          <span>ENERGIA</span>
          <span className="font-digital text-orange-400">{progressPercent}%</span>
        </div>
        <div className="w-full bg-slate-800 h-5 rounded-xl overflow-hidden p-0.5 border border-slate-700">
          <div
            className="h-full rounded-lg bg-gradient-to-r from-yellow-500 via-orange-500 to-rose-600 transition-all duration-100 shadow-lg shadow-orange-500/50"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Giant Turbo Tap Button */}
      <button
        onClick={() => addEnergy(6)}
        className="w-36 h-36 rounded-full bg-gradient-to-b from-orange-500 to-rose-600 active:scale-90 transform transition-transform duration-75 flex flex-col items-center justify-center shadow-2xl shadow-orange-600/60 border-4 border-orange-300 cursor-pointer select-none"
      >
        <Smartphone className="w-9 h-9 text-white animate-bounce mb-1" />
        <span className="text-white font-extrabold text-xs tracking-wider uppercase">TOQUE RÁPIDO!</span>
        <span className="text-orange-200 text-[10px] font-mono">{tapCount} taps</span>
      </button>

      <span className="text-slate-400 text-[11px] mt-3">
        Não pare! Se você desacelerar, a energia esvazia!
      </span>
    </div>
  );
};
