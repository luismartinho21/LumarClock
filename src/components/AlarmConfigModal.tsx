import { useState } from 'react';
import type { AlarmConfig, AlarmSoundType, ChallengeDifficulty, ChallengeType } from '../types';
import { audioEngine } from '../services/audioEngine';
import {
  Volume2,
  VolumeX,
  Zap,
  Play,
  Square,
  ShieldAlert,
  Brain,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  Clock
} from 'lucide-react';

interface AlarmConfigModalProps {
  initialConfig: AlarmConfig;
  onSave: (config: AlarmConfig) => void;
  onClose: () => void;
}

const SOUNDS: { id: AlarmSoundType; label: string; desc: string }[] = [
  { id: 'random', label: '🎲 Caos Aleatório (Anti-Hábito)', desc: 'Alterna sons a cada despertar para o cérebro nunca se acostumar' },
  { id: 'siren', label: '🚨 Sirene Nuclear / Tornado', desc: 'Varredura senoidal + subgrave cortante' },
  { id: 'apocalypse_klaxon', label: '📢 Klaxon do Apocalipse', desc: 'Subgrave violento 75Hz + sirene cortante de alta pressão' },
  { id: 'infernal_beep', label: '⚡ Despertador Infernal (4kHz)', desc: 'Beeps estroboscópicos de alta penetração acústica' },
  { id: 'fire_alarm_strobe', label: '🔥 Alarme de Incêndio Industrial', desc: 'Padrão Temporal Code-3 estridente impossível de ignorar' },
  { id: 'airhorn', label: '📣 Buzina de Trem / Airhorn', desc: 'Acorde de metais estridente e agressivo' },
  { id: 'metal_screech', label: '🔩 Metal Screech / Feedback FM', desc: 'Dissonância áspera em alta frequência que rasga o sono' },
  { id: 'chaos_multitone', label: '💥 Salto Caótico Multitom', desc: 'Frequências saltando a cada 110ms que anulam habituação' },
  { id: 'penetrating_pulse', label: '☣ Pulso Dissonante (Tritone)', desc: 'Frequência calculada para despertar o cérebro' },
];

const CHALLENGES: { id: ChallengeType; label: string; icon: string; desc: string }[] = [
  { id: 'math', label: 'Cálculo Matemático', icon: '🔢', desc: 'Aritmética progressiva para acordar o córtex' },
  { id: 'memory', label: 'Genius (Sequência Sonora)', icon: '🧠', desc: 'Repetir padrão de cores e tons' },
  { id: 'typing', label: 'Digitação de Foco', icon: '⌨️', desc: 'Digitar frase motivacional sem erros' },
  { id: 'reflex', label: 'Caça aos Alvos', icon: '🎯', desc: 'Tocar em botões fugitivos velozes' },
  { id: 'shake', label: 'Turbo Tap / Chacoalhar', icon: '🔥', desc: 'Encher barra de adrenalina rapidamente' },
  { id: 'random', label: 'Sorteio Aleatório', icon: '🎲', desc: 'Um desafio surpresa a cada manhã!' },
];

const DAYS_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export const AlarmConfigModal: React.FC<AlarmConfigModalProps> = ({
  initialConfig,
  onSave,
  onClose,
}) => {
  const [config, setConfig] = useState<AlarmConfig>({ ...initialConfig });
  const [isPreviewing, setIsPreviewing] = useState(false);

  // Parsing 100% confiável de horas e minutos
  const [rawHours = '07', rawMinutes = '00'] = (config.time || '07:00').split(':');
  const hours = rawHours.padStart(2, '0');
  const minutes = rawMinutes.padStart(2, '0');

  const adjustHours = (delta: number) => {
    const current = parseInt(hours, 10) || 0;
    const next = (current + delta + 24) % 24;
    const newTime = `${next.toString().padStart(2, '0')}:${minutes}`;
    setConfig((prev) => ({ ...prev, time: newTime }));
  };

  const adjustMinutes = (delta: number) => {
    const current = parseInt(minutes, 10) || 0;
    const next = (current + delta + 60) % 60;
    const newTime = `${hours}:${next.toString().padStart(2, '0')}`;
    setConfig((prev) => ({ ...prev, time: newTime }));
  };

  const toggleDay = (dayIndex: number) => {
    setConfig((prev) => {
      const exists = prev.days.includes(dayIndex);
      const days = exists ? prev.days.filter((d) => d !== dayIndex) : [...prev.days, dayIndex].sort();
      return { ...prev, days };
    });
  };

  const handleTestSound = () => {
    if (isPreviewing) {
      audioEngine.stopAlarm();
      setIsPreviewing(false);
    } else {
      setIsPreviewing(true);
      audioEngine.startAlarm(config.soundType, config.volume, config.volumeBoost);
      setTimeout(() => {
        audioEngine.stopAlarm();
        setIsPreviewing(false);
      }, 3500);
    }
  };

  const handleSave = () => {
    audioEngine.stopAlarm();
    onSave(config);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">⏰</span>
            <h2 className="font-bold text-lg text-white">Configurar Despertador</h2>
          </div>
          <button
            onClick={() => {
              audioEngine.stopAlarm();
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Time Selector - 2 Camadas 100% Matemanticamente Centradas */}
        <div className="flex flex-col items-center justify-center my-3 bg-slate-950 p-4 sm:p-5 rounded-3xl border border-slate-800 text-center w-full shadow-inner">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 justify-center">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            Horário do Despertador
          </span>

          {/* Camada 1: Display Digital Principal em 2 Caixas Centradas */}
          <div className="flex items-center justify-center gap-2.5 sm:gap-4 my-1 mx-auto">
            {/* Box Horas */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => adjustHours(1)}
                className="w-12 sm:w-14 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 flex items-center justify-center border border-slate-800 transition active:scale-90 mb-1"
                title="Aumentar hora"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <div className="w-20 sm:w-24 h-16 sm:h-20 bg-slate-900/95 border border-sky-500/40 rounded-2xl flex items-center justify-center shadow-lg shadow-sky-500/5">
                <span className="font-digital text-4xl sm:text-5xl font-extrabold text-white text-center tabular-nums leading-none">
                  {hours}
                </span>
              </div>
              <button
                type="button"
                onClick={() => adjustHours(-1)}
                className="w-12 sm:w-14 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 flex items-center justify-center border border-slate-800 transition active:scale-90 mt-1"
                title="Diminuir hora"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Horas</span>
            </div>

            {/* Separador Dois Pontos */}
            <div className="font-digital text-4xl sm:text-5xl font-extrabold text-sky-400/80 mb-7 animate-pulse select-none">
              :
            </div>

            {/* Box Minutos */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => adjustMinutes(1)}
                className="w-12 sm:w-14 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 flex items-center justify-center border border-slate-800 transition active:scale-90 mb-1"
                title="Aumentar minutos"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <div className="w-20 sm:w-24 h-16 sm:h-20 bg-slate-900/95 border border-sky-500/40 rounded-2xl flex items-center justify-center shadow-lg shadow-sky-500/5">
                <span className="font-digital text-4xl sm:text-5xl font-extrabold text-white text-center tabular-nums leading-none">
                  {minutes}
                </span>
              </div>
              <button
                type="button"
                onClick={() => adjustMinutes(-1)}
                className="w-12 sm:w-14 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 flex items-center justify-center border border-slate-800 transition active:scale-90 mt-1"
                title="Diminuir minutos"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Minutos</span>
            </div>
          </div>

          {/* Camada 2: Botões de Ajuste Rápido e Opção de Digitar */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3 pt-3 border-t border-slate-800/80 w-full">
            <button
              type="button"
              onClick={() => adjustMinutes(-15)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 active:scale-95 transition"
            >
              -15m
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(-5)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 active:scale-95 transition"
            >
              -5m
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(5)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 active:scale-95 transition"
            >
              +5m
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(15)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 active:scale-95 transition"
            >
              +15m
            </button>
            <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-sky-950/80 hover:bg-sky-900 border border-sky-800/60 text-[11px] font-semibold text-sky-300 relative inline-flex items-center gap-1 active:scale-95 transition">
              <span>⌨️ Digitar</span>
              <input
                type="time"
                value={config.time}
                onChange={(e) => setConfig({ ...config, time: e.target.value })}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
          </div>
        </div>

        {/* Label */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-slate-400 block mb-1">Rótulo / Nome</label>
          <input
            type="text"
            value={config.label}
            onChange={(e) => setConfig({ ...config, label: e.target.value })}
            placeholder="Ex: Hora de Acordar e Vencer!"
            className="w-full bg-slate-800/80 px-3.5 py-2.5 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* Repeat Days */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-slate-400 block mb-2">Repetir nos dias</label>
          <div className="flex justify-between gap-1">
            {DAYS_SHORT.map((day, idx) => {
              const active = config.days.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`w-10 h-10 rounded-xl font-bold text-xs transition ${
                    active
                      ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound Selection */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-rose-400" />
              Som do Alarme (Potência Máxima)
            </label>
            <button
              type="button"
              onClick={handleTestSound}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition ${
                isPreviewing
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-800 text-rose-400 hover:bg-slate-700'
              }`}
            >
              {isPreviewing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isPreviewing ? 'Parar' : 'Testar Som'}
            </button>
          </div>

          <div className="space-y-2 mb-3">
            {SOUNDS.map((s) => (
              <label
                key={s.id}
                onClick={() => setConfig({ ...config, soundType: s.id })}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  config.soundType === s.id
                    ? 'bg-rose-950/40 border-rose-500 text-white'
                    : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/80 text-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="soundType"
                  checked={config.soundType === s.id}
                  onChange={() => setConfig({ ...config, soundType: s.id })}
                  className="mt-1 accent-rose-500"
                />
                <div>
                  <span className="font-semibold text-xs block text-white">{s.label}</span>
                  <span className="text-[11px] text-slate-400">{s.desc}</span>
                </div>
              </label>
            ))}
          </div>

          {/* Volume Booster Slider & Toggle */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1">
                <VolumeX className="w-3 h-3" /> Volume
              </span>
              <span className="font-digital text-rose-400 font-bold">{Math.round(config.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={config.volume}
              onChange={(e) => setConfig({ ...config, volume: parseFloat(e.target.value) })}
              className="w-full accent-rose-500 h-1.5 bg-slate-700 rounded-lg"
            />

            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">Modo Decibéis Turbinados (Gain Boost)</span>
              </div>
              <input
                type="checkbox"
                checked={config.volumeBoost}
                onChange={(e) => setConfig({ ...config, volumeBoost: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded"
              />
            </label>
          </div>
        </div>

        {/* Anti-Sleep Challenges */}
        <div className="mb-5">
          <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-2">
            <Brain className="w-4 h-4 text-purple-400" />
            Desafio Obrigatório para Desligar
          </label>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {CHALLENGES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setConfig({ ...config, challengeType: c.id })}
                className={`p-2.5 rounded-xl text-left border transition ${
                  config.challengeType === c.id
                    ? 'bg-purple-950/50 border-purple-500 text-white'
                    : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span>{c.icon}</span>
                  <span className="text-xs font-bold">{c.label}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">{c.desc}</p>
              </button>
            ))}
          </div>

          {/* Dificuldade */}
          <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-semibold">Dificuldade do Desafio:</span>
              <span className="text-xs font-bold text-purple-300">
                {config.challengeDifficulty === 'easy'
                  ? 'Normal (Apenas 1 acerto)'
                  : config.challengeDifficulty === 'medium'
                  ? 'Difícil (3 acertos)'
                  : 'Insano (5 acertos)'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['easy', 'medium', 'hard'] as ChallengeDifficulty[]).map((dif) => (
                <button
                  key={dif}
                  type="button"
                  onClick={() => setConfig({ ...config, challengeDifficulty: dif })}
                  className={`py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    config.challengeDifficulty === dif
                      ? 'bg-purple-600 text-white shadow'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {dif === 'easy' ? 'Normal (1)' : dif === 'medium' ? 'Difícil (3)' : 'Insano (5)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Flash & Haptics */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 mb-5 space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-slate-300 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              Piscar tela estroboscópico de alerta
            </span>
            <input
              type="checkbox"
              checked={config.flashScreen}
              onChange={(e) => setConfig({ ...config, flashScreen: e.target.checked })}
              className="w-4 h-4 accent-rose-500"
            />
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              audioEngine.stopAlarm();
              onClose();
            }}
            className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-600/30 transition active:scale-95"
          >
            <Check className="w-4 h-4" />
            Salvar Despertador
          </button>
        </div>
      </div>
    </div>
  );
};
