import { useState, useEffect } from 'react';
import type { FC } from 'react';
import type { AlarmConfig, RelaxingSoundType } from '../types';
import { sleepTracker, type SleepStatus } from '../services/sleepTracker';
import { audioEngine } from '../services/audioEngine';
import {
  Moon,
  Volume2,
  VolumeX,
  CloudRain,
  Flame,
  Radio,
  Sliders,
  Eye,
  EyeOff,
  Activity,
  Sparkles,
  Play,
  Square
} from 'lucide-react';

interface NightSleepScreenProps {
  alarm: AlarmConfig;
  onExit: () => void;
  onTriggerAlarmNow: (reason?: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual') => void;
}

export const NightSleepScreen: FC<NightSleepScreenProps> = ({
  alarm,
  onExit,
  onTriggerAlarmNow,
}) => {
  const [sleepStatus, setSleepStatus] = useState<SleepStatus>(sleepTracker.getStatus());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [ambientSound, setAmbientSound] = useState<RelaxingSoundType>('off');
  const [ambientVolume, setAmbientVolume] = useState(0.4);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(30);
  const [isDimmed, setIsDimmed] = useState(false);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return sleepTracker.subscribe((status) => {
      setSleepStatus(status);
    });
  }, []);

  useEffect(() => {
    if (!sleepTimerMinutes || ambientSound === 'off') return;

    const timeout = setTimeout(() => {
      setAmbientSound('off');
      audioEngine.stopAmbientSound();
    }, sleepTimerMinutes * 60 * 1000);

    return () => clearTimeout(timeout);
  }, [ambientSound, sleepTimerMinutes]);

  const handleSoundToggle = (sound: RelaxingSoundType) => {
    if (ambientSound === sound) {
      setAmbientSound('off');
      audioEngine.stopAmbientSound();
    } else {
      setAmbientSound(sound);
      audioEngine.startAmbientSound(sound, ambientVolume);
    }
  };

  const handleVolumeChange = (vol: number) => {
    setAmbientVolume(vol);
    if (ambientSound !== 'off') {
      audioEngine.startAmbientSound(ambientSound, vol);
    }
  };

  const getPhaseDetails = () => {
    switch (sleepStatus.estimatedPhase) {
      case 'awake':
        return { label: 'Adormecendo', color: 'text-amber-400', desc: 'Relaxamento pré-sono' };
      case 'light':
        return {
          label: 'Sono Leve (Fase Ideal de Despertar)',
          color: 'text-emerald-400',
          desc: 'Melhor momento para despertar com disposição máxima!',
        };
      case 'deep':
        return {
          label: 'Sono Profundo (Bradicardia)',
          color: 'text-indigo-400',
          desc: 'Reparação celular - acordar aqui causa cansaço',
        };
      case 'rem':
        return {
          label: 'Sono REM',
          color: 'text-purple-400',
          desc: 'Sonhos e consolidação de memória',
        };
      default:
        return { label: 'Monitorando', color: 'text-slate-400', desc: '' };
    }
  };

  const phase = getPhaseDetails();

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col justify-between transition-colors duration-500 select-none ${
        isDimmed ? 'bg-black text-slate-700' : 'bg-slate-950 text-slate-100'
      }`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between p-4 sm:p-6">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span className={`text-xs font-semibold tracking-wider uppercase ${isDimmed ? 'text-slate-600' : 'text-slate-400'}`}>
            Monitor de Sono Ativo
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDimmed(!isDimmed)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
            title="Alternar brilho ultra-escuro (AMOLED)"
          >
            {isDimmed ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowControls(!showControls)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
            title="Mostrar/Ocultar painel"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Center: Big AMOLED Clock & Sleep Phase */}
      <div className="flex flex-col items-center justify-center text-center my-auto px-4">
        <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${isDimmed ? 'text-slate-700' : 'text-slate-500'}`}>
          {currentTime.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>

        <div className="flex flex-col items-center justify-center z-10 relative">
          {/* Camada 1: Horas e Minutos 100% Centrados */}
          <h1
            className={`font-digital text-8xl sm:text-9xl md:text-[11rem] font-bold tabular-nums leading-none transition-all duration-300 text-center ${
              isDimmed ? 'text-slate-800' : 'text-white neon-glow'
            }`}
          >
            {currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </h1>
          {/* Camada 2: Segundos Centrados Logo Abaixo */}
          <div className={`mt-3 inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs sm:text-sm font-digital font-semibold tracking-wider ${
            isDimmed ? 'bg-black/60 text-slate-800 border border-slate-900' : 'bg-slate-900/80 border border-sky-500/30 text-sky-400'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isDimmed ? 'bg-slate-800' : 'bg-sky-400 animate-pulse'}`} />
            <span>{currentTime.toLocaleTimeString('pt-BR', { second: '2-digit' })} SEG</span>
          </div>
        </div>

        {/* Target Alarm Info */}
        <div className={`mt-3 flex items-center gap-2 text-sm ${isDimmed ? 'text-slate-700' : 'text-slate-300'}`}>
          <Moon className="w-4 h-4 text-sky-400" />
          <span>Alarme às: <strong className="text-sky-300 font-digital text-base">{alarm.time}</strong></span>
          {alarm.smartWindowMinutes > 0 && (
            <span className="text-xs bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded-full">
              Janela de {alarm.smartWindowMinutes}m
            </span>
          )}
        </div>

        {/* Live Sleep Stage Indicator */}
        <div className="mt-5 flex flex-col items-center max-w-xs">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className={`text-xs font-bold uppercase ${phase.color}`}>{phase.label}</span>
          </div>
          <p className="text-[11px] text-slate-400 text-center">{phase.desc}</p>
        </div>
      </div>

      {/* Bottom Floating Control Panel */}
      {showControls && (
        <div className="p-4 sm:p-6 max-w-lg w-full mx-auto">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-800 p-4 shadow-2xl">
            {/* Ambient Relaxing Sounds Bar */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Sons para Pegar no Sono
              </span>
              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                <span>Timer:</span>
                {[15, 30, 45].map((m) => (
                  <button
                    key={m}
                    onClick={() => setSleepTimerMinutes(m)}
                    className={`px-2 py-0.5 rounded-md ${
                      sleepTimerMinutes === m ? 'bg-sky-500 text-white font-bold' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            {/* Sound selectors */}
            <div className="grid grid-cols-4 gap-2 mb-3">
              <button
                onClick={() => handleSoundToggle('rain')}
                className={`py-2 px-1 rounded-xl text-xs flex flex-col items-center gap-1 transition ${
                  ambientSound === 'rain'
                    ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/40'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <CloudRain className="w-4 h-4" />
                <span>Chuva</span>
              </button>

              <button
                onClick={() => handleSoundToggle('brown_noise')}
                className={`py-2 px-1 rounded-xl text-xs flex flex-col items-center gap-1 transition ${
                  ambientSound === 'brown_noise'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/40'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>Ruído Rosa</span>
              </button>

              <button
                onClick={() => handleSoundToggle('binaural_alpha')}
                className={`py-2 px-1 rounded-xl text-xs flex flex-col items-center gap-1 transition ${
                  ambientSound === 'binaural_alpha'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/40'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>Alfa 432Hz</span>
              </button>

              <button
                onClick={() => handleSoundToggle('fireplace')}
                className={`py-2 px-1 rounded-xl text-xs flex flex-col items-center gap-1 transition ${
                  ambientSound === 'fireplace'
                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/40'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>Fogueira</span>
              </button>
            </div>

            {ambientSound !== 'off' && (
              <div className="flex items-center gap-3 mb-3 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.05"
                  value={ambientVolume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 bg-slate-700 rounded-lg"
                />
                <Volume2 className="w-3.5 h-3.5 text-sky-400" />
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => onTriggerAlarmNow('manual')}
                className="flex-1 py-2.5 px-3 rounded-2xl bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <Play className="w-3.5 h-3.5" />
                Testar Alarme Agora
              </button>

              <button
                onClick={onExit}
                className="py-2.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95"
              >
                <Square className="w-3.5 h-3.5" />
                Sair do Modo Sono
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
