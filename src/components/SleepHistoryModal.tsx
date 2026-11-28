import type { FC } from 'react';
import type { SleepSession } from '../types';
import { Moon, Award, Flame, X } from 'lucide-react';

interface SleepHistoryModalProps {
  history: SleepSession[];
  onClose: () => void;
  onClear: () => void;
}

export const SleepHistoryModal: FC<SleepHistoryModalProps> = ({
  history,
  onClose,
  onClear,
}) => {
  const formatDuration = (start: number, end?: number) => {
    if (!end) return '--';
    const totalMinutes = Math.round((end - start) / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${hours}h ${mins}m`;
  };

  const getScoreBadge = (score: number) => {
    if (score >= 85) return 'bg-emerald-950 text-emerald-400 border-emerald-800';
    if (score >= 65) return 'bg-amber-950 text-amber-400 border-amber-800';
    return 'bg-rose-950 text-rose-400 border-rose-800';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto text-slate-100 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-indigo-400" />
            <h2 className="font-bold text-lg text-white">Histórico de Sono & Desafios</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Moon className="w-12 h-12 mx-auto mb-3 opacity-30 text-indigo-400" />
              <p className="text-sm font-medium">Nenhum registro de sono ainda.</p>
              <p className="text-xs text-slate-500 mt-1">
                Ative o modo sono antes de dormir para acompanhar suas noites e estatísticas!
              </p>
            </div>
          ) : (
            history.map((s) => (
              <div
                key={s.id}
                className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">
                    {new Date(s.startTime).toLocaleDateString('pt-BR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold flex items-center gap-1 ${getScoreBadge(
                      s.sleepScore
                    )}`}
                  >
                    <Award className="w-3 h-3" />
                    Score {s.sleepScore}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-1 text-center bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 block">DURAÇÃO</span>
                    <strong className="text-xs font-mono text-white">
                      {formatDuration(s.startTime, s.endTime)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">CICLOS (90M)</span>
                    <strong className="text-xs font-mono text-sky-400">
                      {s.estimatedCycles} ciclos
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">TEMPO DESAFIO</span>
                    <strong className="text-xs font-mono text-amber-400 flex items-center justify-center gap-1">
                      <Flame className="w-3 h-3" />
                      {s.challengeTimeSpentSeconds ? `${s.challengeTimeSpentSeconds}s` : '--'}
                    </strong>
                  </div>
                </div>

                {s.wakeReason === 'smart_cycle' && (
                  <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                    <span>✨</span>
                    <span>Despertado no ponto ótimo de sono leve</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {history.length > 0 && (
          <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 mt-2">
            <span>{history.length} noites gravadas</span>
            <button
              onClick={onClear}
              className="text-rose-400 hover:text-rose-300 font-semibold"
            >
              Limpar Histórico
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
