import { useState, useEffect } from 'react';
import type { AlarmConfig, AlarmSoundType, SleepSession } from './types';
import { nativeAlarmService } from './services/nativeAlarmService';
import { AlarmConfigModal } from './components/AlarmConfigModal';
import { AlarmActiveModal } from './components/AlarmActiveModal';
import { SleepHistoryModal } from './components/SleepHistoryModal';
import {
  Bell,
  Clock,
  Plus,
  Play,
  BarChart3,
  Trash2,
  Edit3,
  Volume2,
  Brain,
  HelpCircle,
  ShieldCheck,
  X,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

function getSoundLabel(soundType: AlarmSoundType): string {
  switch (soundType) {
    case 'random':
      return '🎲 Aleatório (Anti-Hábito)';
    case 'siren':
      return '🚨 Sirene Nuclear';
    case 'apocalypse_klaxon':
      return '📢 Klaxon Apocalipse';
    case 'infernal_beep':
      return '⚡ Beep Infernal';
    case 'fire_alarm_strobe':
      return '🔥 Incêndio Industrial';
    case 'airhorn':
      return '📣 Buzina / Airhorn';
    case 'metal_screech':
      return '🔩 Metal Screech';
    case 'chaos_multitone':
      return '💥 Salto Caótico';
    case 'penetrating_pulse':
      return '☣ Pulso Tritone';
    default:
      return '🚨 Sirene Nuclear';
  }
}

const DEFAULT_ALARMS: AlarmConfig[] = [
  {
    id: 'alarm-1',
    time: '06:30',
    label: 'Despertar Disposto & Foco Total',
    enabled: true,
    days: [1, 2, 3, 4, 5], // Seg a Sex
    smartWindowMinutes: 0,
    soundType: 'random',
    volume: 1.0,
    volumeBoost: true,
    vibration: true,
    flashScreen: true,
    challengeType: 'math',
    challengeDifficulty: 'medium',
    challengeCountRequired: 3,
  },
  {
    id: 'alarm-2',
    time: '08:00',
    label: 'Fim de Semana Energético',
    enabled: false,
    days: [0, 6], // Sab e Dom
    smartWindowMinutes: 0,
    soundType: 'penetrating_pulse',
    volume: 1.0,
    volumeBoost: true,
    vibration: true,
    flashScreen: true,
    challengeType: 'shake',
    challengeDifficulty: 'hard',
    challengeCountRequired: 1,
  },
];

const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function App() {
  const [alarms, setAlarms] = useState<AlarmConfig[]>(() => {
    const saved = localStorage.getItem('lumarclock_alarms') || localStorage.getItem('despertabrabo_alarms');
    return saved ? JSON.parse(saved) : DEFAULT_ALARMS;
  });

  const [history, setHistory] = useState<SleepSession[]>(() => {
    const saved = localStorage.getItem('lumarclock_history') || localStorage.getItem('despertabrabo_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  const [editingAlarm, setEditingAlarm] = useState<AlarmConfig | null>(null);
  const [activeRingingAlarm, setActiveRingingAlarm] = useState<{
    alarm: AlarmConfig;
    wakeReason: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual';
  } | null>(null);

  const [showHistory, setShowHistory] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [nativePerms, setNativePerms] = useState<{
    canScheduleExact: boolean;
    isIgnoringBattery: boolean;
    notificationsAllowed: boolean;
    isFullyConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    nativeAlarmService.checkPermissions().then(setNativePerms);

    // 1. Verificar se ja ha um alarme a tocar no Android nativo ao abrir
    const checkActiveAlarm = async () => {
      const status = await nativeAlarmService.getActiveAlarm();
      if (status.isRinging) {
        const found = alarms.find((a) => a.id === status.alarmId) || alarms[0] || DEFAULT_ALARMS[0];
        setActiveRingingAlarm({ alarm: found, wakeReason: 'scheduled_time' });
      }
    };
    checkActiveAlarm();

    // 2. Ouvir evento nativo quando o alarme dispara
    const cleanupListener = nativeAlarmService.onAlarmTriggered((data) => {
      const found = alarms.find((a) => a.id === data.id) || alarms[0] || DEFAULT_ALARMS[0];
      setActiveRingingAlarm({ alarm: found, wakeReason: 'scheduled_time' });
    });

    // 3. Checar ao retomar o foco da tela
    window.addEventListener('focus', checkActiveAlarm);
    document.addEventListener('visibilitychange', checkActiveAlarm);

    return () => {
      cleanupListener();
      window.removeEventListener('focus', checkActiveAlarm);
      document.removeEventListener('visibilitychange', checkActiveAlarm);
    };
  }, [alarms]);

  // Salvar no LocalStorage e sincronizar com o AlarmManager nativo do Android
  useEffect(() => {
    localStorage.setItem('lumarclock_alarms', JSON.stringify(alarms));
    nativeAlarmService.syncAlarms(alarms);
  }, [alarms]);

  useEffect(() => {
    localStorage.setItem('lumarclock_history', JSON.stringify(history));
  }, [history]);

  // Relógio do sistema
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Monitor do Despertador em segundo plano
  useEffect(() => {
    const checkAlarms = () => {
      if (activeRingingAlarm) return;

      const now = new Date();
      const currentDay = now.getDay();
      const currentHours = String(now.getHours()).padStart(2, '0');
      const currentMinutes = String(now.getMinutes()).padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMinutes}`;
      const currentSeconds = now.getSeconds();

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;

        // Verificar dia da semana (se tiver dias selecionados)
        if (alarm.days.length > 0 && !alarm.days.includes(currentDay)) {
          continue;
        }

        // Checagem de hora exata (no segundo 0 a 4 do minuto)
        if (currentTimeStr === alarm.time && currentSeconds < 5) {
          triggerAlarm(alarm, 'scheduled_time');
          break;
        }
      }
    };

    const interval = setInterval(checkAlarms, 3000);
    return () => clearInterval(interval);
  }, [alarms, activeRingingAlarm]);

  const triggerAlarm = (
    alarm: AlarmConfig,
    reason: 'smart_cycle' | 'heart_rate_spike' | 'scheduled_time' | 'manual'
  ) => {
    setActiveRingingAlarm({ alarm, wakeReason: reason });
  };

  const handleDismissAlarm = (timeSpentSeconds: number) => {
    if (activeRingingAlarm) {
      const now = Date.now();
      const dummySession: SleepSession = {
        id: 'alarm-' + now,
        startTime: now - 8 * 60 * 60 * 1000,
        endTime: now,
        targetWakeTime: activeRingingAlarm.alarm.time,
        wakeReason: activeRingingAlarm.wakeReason,
        movementPoints: [],
        estimatedCycles: 5,
        sleepScore: 92,
        challengeTimeSpentSeconds: timeSpentSeconds,
      };
      setHistory((prev) => [dummySession, ...prev]);
    }
    setActiveRingingAlarm(null);
  };

  const handleToggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleDeleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSaveAlarm = (updated: AlarmConfig) => {
    setAlarms((prev) => {
      const exists = prev.some((a) => a.id === updated.id);
      if (exists) {
        return prev.map((a) => (a.id === updated.id ? updated : a));
      }
      return [...prev, updated];
    });
    setEditingAlarm(null);
  };

  // Calcular próximo alarme ativo
  const getNextAlarmInfo = () => {
    const active = alarms.filter((a) => a.enabled);
    if (active.length === 0) return null;

    const now = new Date();
    let shortestDiffMs = Infinity;
    let closestAlarm: AlarmConfig | null = null;

    active.forEach((alarm) => {
      const [h, m] = alarm.time.split(':').map(Number);
      const target = new Date();
      target.setHours(h, m, 0, 0);

      // Se já passou hoje, considera amanhã
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }

      const diff = target.getTime() - now.getTime();
      if (diff < shortestDiffMs) {
        shortestDiffMs = diff;
        closestAlarm = alarm;
      }
    });

    if (!closestAlarm) return null;

    const diffHours = Math.floor(shortestDiffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((shortestDiffMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
      alarm: closestAlarm as AlarmConfig,
      diffText: `${diffHours > 0 ? `${diffHours}h ` : ''}${diffMins}m`,
    };
  };

  const nextAlarm = getNextAlarmInfo();

  // Sugestões de ciclo de 90min se for dormir agora
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans pb-16">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-slate-900 border border-sky-500/30 flex items-center justify-center shadow-lg shadow-sky-500/20 overflow-hidden p-1">
            <img src="/favicon.svg" alt="LumarClock" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-sky-400 via-white to-indigo-300 bg-clip-text text-transparent">
                LumarClock
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/40 text-[10px] font-bold">
                v2.0
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium -mt-0.5">
              Despertador Ultrarrápido & Brutal com Desafios
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Download APK Button */}
          <a
            href="/LumarClock.apk"
            download="LumarClock.apk"
            className="px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 transition"
            title="Baixar APK instalável para celular Android"
          >
            <span>📱</span>
            <span className="hidden sm:inline">Baixar APK</span>
          </a>

          <button
            onClick={() => setShowHistory(true)}
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700/60 flex items-center gap-1.5 transition"
            title="Histórico de Despertares e Desafios"
          >
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Histórico ({history.length})</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-2xl w-full mx-auto px-4 sm:px-6 pt-6 flex-1 flex flex-col gap-6">
        {/* Banner de Permissões Críticas para Tela Bloqueada e Reinicialização */}
        {nativeAlarmService.isAvailable() && nativePerms && !nativePerms.isFullyConfigured && (
          <div
            onClick={() => setShowPermissionsModal(true)}
            className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/60 border border-amber-500/80 hover:border-amber-400 rounded-3xl p-4 text-xs text-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl cursor-pointer transition hover:scale-[1.01]"
            title="Clique aqui para abrir todas as permissões do sistema"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-white block text-sm flex items-center gap-1.5">
                  Permissões de Tela Bloqueada & Bateria
                  <ChevronRight className="w-4 h-4 text-amber-400 inline" />
                </span>
                <span className="text-[11px] text-amber-300/80 block mt-0.5 leading-relaxed">
                  Toque aqui para abrir e ativar todas as permissões para o alarme tocar no volume máximo com o telemóvel bloqueado.
                </span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowPermissionsModal(true);
              }}
              className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-lg shadow-amber-500/20 active:scale-95 shrink-0"
            >
              <span>⚙️</span>
              <span>Abrir Permissões</span>
            </button>
          </div>
        )}

        {/* Big Digital Clock Card (2 Camadas para alinhamento 100% perfeito) */}
        <section className="bg-gradient-to-b from-slate-900/90 to-slate-950 p-6 sm:p-8 rounded-3xl border border-slate-800/80 text-center relative overflow-hidden shadow-2xl flex flex-col items-center">
          <div className="absolute top-0 right-0 w-64 h-64 bg-sky-500/5 rounded-full blur-3xl -z-0" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -z-0" />

          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2 z-10 relative text-center w-full">
            {currentTime.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>

          {/* 2 Camadas: Horas/Minutos em cima (100% no meio) e Segundos embaixo */}
          <div className="w-full flex flex-col items-center justify-center my-2 z-10 relative text-center">
            {/* Camada 1: Horas e Minutos totalmente centrados sem deslocamento */}
            <div className="w-full font-digital text-7xl sm:text-8xl md:text-9xl font-extrabold text-white leading-none neon-glow text-center flex items-center justify-center tabular-nums">
              {currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </div>

            {/* Camada 2: Segundos perfeitamente centrados abaixo */}
            <div className="mt-2.5 inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-900/90 border border-sky-500/40 text-sky-300 text-xs sm:text-sm font-digital font-bold tracking-widest shadow-inner shadow-sky-500/10 mx-auto">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
              <span className="tabular-nums">{currentTime.toLocaleTimeString('pt-BR', { second: '2-digit' })} SEG</span>
            </div>
          </div>

          {nextAlarm ? (
            <div className="mt-3 inline-flex items-center justify-center gap-2 bg-sky-950/80 border border-sky-800/60 text-sky-300 text-xs font-semibold px-4 py-1.5 rounded-full shadow-inner z-10 relative mx-auto">
              <Bell className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
              <span>
                Próximo despertador às <strong>{nextAlarm.alarm.time}</strong> (toca em {nextAlarm.diffText})
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mt-2 z-10 relative text-center w-full">Nenhum despertador ativo no momento.</p>
          )}
        </section>

        {/* Alarms Header & Add Button */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-sky-400" />
                Seus Despertadores
              </h2>
              <p className="text-xs text-slate-400">
                Alarmes com som alto garantido e desafios anti-soneca
              </p>
            </div>

            <button
              onClick={() => {
                const newAlarm: AlarmConfig = {
                  id: 'alarm-' + Date.now(),
                  time: '07:00',
                  label: 'Novo Despertador',
                  enabled: true,
                  days: [1, 2, 3, 4, 5],
                  smartWindowMinutes: 20,
                  soundType: 'siren',
                  volume: 1.0,
                  volumeBoost: true,
                  vibration: true,
                  flashScreen: true,
                  challengeType: 'math',
                  challengeDifficulty: 'medium',
                  challengeCountRequired: 3,
                };
                setEditingAlarm(newAlarm);
              }}
              className="px-3.5 py-2 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/30 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </button>
          </div>

          {/* Alarm Cards List */}
          <div className="space-y-3">
            {alarms.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
                <Clock className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                <p className="text-sm font-semibold text-slate-400">Nenhum despertador configurado.</p>
                <p className="text-xs text-slate-500 mt-1">Clique em "Adicionar" para criar seu primeiro alarme.</p>
              </div>
            ) : (
              alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  onClick={() => setEditingAlarm(alarm)}
                  className={`p-4 sm:p-5 rounded-3xl border transition-all duration-200 cursor-pointer ${
                    alarm.enabled
                      ? 'bg-slate-900/90 border-slate-800 hover:border-sky-500/60 hover:bg-slate-900 shadow-xl'
                      : 'bg-slate-950/60 border-slate-900 opacity-60 hover:opacity-90'
                  }`}
                  title="Clique em qualquer lugar para editar este despertador"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-baseline gap-3">
                      <span className="font-digital text-4xl sm:text-5xl font-bold text-white group-hover:text-sky-300 transition-colors tabular-nums">
                        {alarm.time}
                      </span>
                      <span className="text-xs text-slate-300 font-semibold truncate max-w-[160px] sm:max-w-xs">
                        {alarm.label}
                      </span>
                    </div>

                    {/* Enable / Disable Switch */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleAlarm(alarm.id);
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 flex items-center ${
                        alarm.enabled ? 'bg-sky-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                      title={alarm.enabled ? 'Desativar alarme' : 'Ativar alarme'}
                    >
                      <div className="w-5 h-5 rounded-full bg-white shadow-md transform transition-transform" />
                    </button>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 my-2.5">
                    {/* Days */}
                    <div className="flex gap-1 text-[10px] font-bold">
                      {DAY_NAMES.map((d, i) => (
                        <span
                          key={i}
                          className={`px-1.5 py-0.5 rounded ${
                            alarm.days.includes(i)
                              ? 'bg-sky-950 text-sky-400 border border-sky-800'
                              : 'text-slate-600'
                          }`}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Sound Badge */}
                    <span className="text-[10px] bg-rose-950/80 border border-rose-900 text-rose-300 px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                      <Volume2 className="w-2.5 h-2.5" />
                      {getSoundLabel(alarm.soundType)}
                      {alarm.volumeBoost && ' (Boost)'}
                    </span>

                    {/* Challenge Badge */}
                    <span className="text-[10px] bg-purple-950/80 border border-purple-900 text-purple-300 px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                      <Brain className="w-2.5 h-2.5" />
                      {alarm.challengeType === 'math'
                        ? 'Matemática'
                        : alarm.challengeType === 'memory'
                        ? 'Genius'
                        : alarm.challengeType === 'typing'
                        ? 'Digitação'
                        : alarm.challengeType === 'reflex'
                        ? 'Reflexo'
                        : alarm.challengeType === 'shake'
                        ? 'Turbo Tap'
                        : 'Aleatório'}
                    </span>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 mt-2 text-xs">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerAlarm(alarm, 'manual');
                      }}
                      className="px-3 py-1 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-800/70 text-rose-300 font-semibold flex items-center gap-1.5 transition active:scale-95"
                      title="Testa o alarme tocando alto e abrindo o desafio agora"
                    >
                      <Play className="w-3 h-3" />
                      Testar Desafio
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingAlarm(alarm);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                        title="Editar configurações"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAlarm(alarm.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                        title="Excluir despertador"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Feature Highlights Card */}
        <section className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-3xl text-xs text-slate-400 space-y-2">
          <div className="flex items-center gap-1.5 text-slate-200 font-bold">
            <HelpCircle className="w-4 h-4 text-sky-400" />
            Como o LumarClock garante que você acorde disposto:
          </div>
          <ul className="list-disc list-inside space-y-1 text-slate-400 leading-relaxed">
            <li><strong>Som de Volume Máximo:</strong> Sintetizador Web Audio com compressão dinâmica e frequências penetrantes para furar qualquer sono pesado.</li>
            <li><strong>Modo Caos Anti-Hábito:</strong> Alterna sons estroboscópicos e sirenes para que seu cérebro nunca se acostume com o som do despertador.</li>
            <li><strong>Desafios Anti-Zumbi:</strong> Obriga seu cérebro a resolver cálculos, memória ou digitação antes de desligar, acabando com a tentação de voltar a dormir.</li>
          </ul>
        </section>
      </main>

      {/* Editing Alarm Modal */}
      {editingAlarm && (
        <AlarmConfigModal
          initialConfig={editingAlarm}
          onSave={handleSaveAlarm}
          onClose={() => setEditingAlarm(null)}
        />
      )}

      {/* Active Loud Alarm Ringing Screen with Challenges */}
      {activeRingingAlarm && (
        <AlarmActiveModal
          alarm={activeRingingAlarm.alarm}
          wakeReason={activeRingingAlarm.wakeReason}
          onDismiss={handleDismissAlarm}
        />
      )}

      {/* History and Stats Modal */}
      {showHistory && (
        <SleepHistoryModal
          history={history}
          onClose={() => setShowHistory(false)}
          onClear={() => setHistory([])}
        />
      )}

      {/* Modal Completo de Permissões de Sistema do Android */}
      {showPermissionsModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto text-slate-100 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-white">Permissões do Android</h2>
                  <p className="text-[11px] text-slate-400">Despertador com Tela Bloqueada & Segundo Plano</p>
                </div>
              </div>
              <button
                onClick={() => setShowPermissionsModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              O Android exige permissões especiais para garantir que o <strong>LumarClock</strong> acenda o ecrã bloqueado, toque no volume máximo e sobreviva mesmo se o telemóvel desligar:
            </p>

            {/* Botão Master: Abrir Todas as Definições Gerais */}
            <button
              onClick={() => nativeAlarmService.openAppSettings()}
              className="w-full p-4 mb-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-sm flex items-center justify-between shadow-xl shadow-amber-600/20 transition active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5 text-left">
                <span className="text-xl">⚙️</span>
                <div>
                  <span className="block font-extrabold">Abrir Todas as Permissões da App</span>
                  <span className="block text-[11px] font-semibold text-slate-950/80">
                    Abre as definições do Android onde podes ativar tudo de uma só vez
                  </span>
                </div>
              </div>
              <ExternalLink className="w-5 h-5 shrink-0" />
            </button>

            {/* Ações Específicas Diretas */}
            <div className="space-y-2.5 mb-5 text-left">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Atalhos diretos para cada permissão:
              </span>

              {/* 1. Bateria Sem Restrições */}
              <div
                onClick={() => nativeAlarmService.openBatterySettings()}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 flex items-center justify-between cursor-pointer transition group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">🔋</span>
                  <div>
                    <span className="font-bold text-xs text-white block group-hover:text-amber-300">
                      1. Bateria "Sem Restrições"
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Impede o Android de matar o alarme quando o ecrã está bloqueado
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0" />
              </div>

              {/* 2. Alarmes Exatos */}
              <div
                onClick={() => nativeAlarmService.openExactAlarmSettings()}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 flex items-center justify-between cursor-pointer transition group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">⏰</span>
                  <div>
                    <span className="font-bold text-xs text-white block group-hover:text-amber-300">
                      2. Permitir Alarmes Exatos
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Autoriza o disparo no segundo exato no hardware do telemóvel
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0" />
              </div>

              {/* 3. Sobreposição de Ecrã Bloqueado */}
              <div
                onClick={() => nativeAlarmService.openOverlaySettings()}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 flex items-center justify-between cursor-pointer transition group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">📱</span>
                  <div>
                    <span className="font-bold text-xs text-white block group-hover:text-amber-300">
                      3. Mostrar sobre o Ecrã Bloqueado
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Acende o ecrã e mostra os desafios por cima do bloqueio/PIN
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0" />
              </div>

              {/* 4. Notificações de Alarme */}
              <div
                onClick={() => nativeAlarmService.openNotificationSettings()}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 flex items-center justify-between cursor-pointer transition group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">🔔</span>
                  <div>
                    <span className="font-bold text-xs text-white block group-hover:text-amber-300">
                      4. Notificações & Som Máximo
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Permite tocar alto mesmo se o telemóvel estiver em silêncio
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0" />
              </div>
            </div>

            {/* Botão Fechar e Atualizar */}
            <button
              onClick={async () => {
                const p = await nativeAlarmService.checkPermissions();
                setNativePerms(p);
                setShowPermissionsModal(false);
              }}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
            >
              Concluir & Verificar Estado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
