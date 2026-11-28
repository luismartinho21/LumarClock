import { useState, useEffect } from 'react';
import type { FC } from 'react';
import {
  heartRateService,
  type WatchConnectionStatus,
  type HeartRateCalibration,
} from '../services/heartRateService';
import {
  Heart,
  Watch,
  Bluetooth,
  Sliders,
  Sparkles,
  Play,
  Check,
  X,
  AlertCircle,
  ShieldCheck,
  RotateCcw,
  Trash2,
  Moon
} from 'lucide-react';

interface WatchCalibrationModalProps {
  onClose: () => void;
}

export const WatchCalibrationModal: FC<WatchCalibrationModalProps> = ({ onClose }) => {
  const [status, setStatus] = useState<WatchConnectionStatus>(heartRateService.getStatus());
  const [calibration, setCalibration] = useState<HeartRateCalibration>(status.calibration);
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [bondedDevices, setBondedDevices] = useState<Array<{ deviceId: string; name?: string }>>([]);
  const [isLoadingBonded, setIsLoadingBonded] = useState(false);
  const [showSamsungGuide, setShowSamsungGuide] = useState(false);

  useEffect(() => {
    return heartRateService.subscribe((newStatus) => {
      setStatus(newStatus);
      if (newStatus.errorMessage) {
        setLocalError(newStatus.errorMessage);
      }
    });
  }, []);

  const handleRequestPermissions = async () => {
    setIsRequestingPerms(true);
    setLocalError(null);
    const ok = await heartRateService.requestPermissions();
    setIsRequestingPerms(false);
    if (!ok && !status.isBluetoothEnabled) {
      setLocalError('Por favor, ative o Bluetooth nas configurações do telemóvel.');
    }
  };

  const handleLoadBondedDevices = async () => {
    setIsLoadingBonded(true);
    setLocalError(null);
    try {
      const list = await heartRateService.getBondedDevices();
      setBondedDevices(list);
      if (list.length === 0) {
        setLocalError('Nenhum relógio ou dispositivo Bluetooth emparelhado encontrado no telemóvel.');
      }
    } catch (err: any) {
      setLocalError(err.message || 'Erro ao consultar dispositivos emparelhados.');
    } finally {
      setIsLoadingBonded(false);
    }
  };

  const handleConnectSpecificDevice = async (deviceId: string, name?: string) => {
    setLocalError(null);
    try {
      await heartRateService.connectToDevice(deviceId, name);
    } catch (err: any) {
      setLocalError(err.message || 'Erro ao conectar com ' + (name || 'o dispositivo'));
    }
  };

  const handlePairWatch = async () => {
    setLocalError(null);
    try {
      await heartRateService.pairAndConnectWatch();
    } catch (err: any) {
      setLocalError(
        err.message || 'Erro ao conectar ao relógio. Verifique se o relógio está próximo e com Bluetooth visível.'
      );
    }
  };

  const handleSaveCalibration = () => {
    heartRateService.saveCalibration(calibration);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/40">
              <Heart className="w-5 h-5 animate-pulse fill-rose-500/40" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-white">Emparelhar Smartwatch</h2>
              <p className="text-[11px] text-slate-400">Acompanhamento Cardíaco Durante a Noite</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Permissions & Bluetooth Status Banner */}
        <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                status.isBluetoothEnabled
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border border-amber-800'
              }`}
            >
              <Bluetooth className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">
                Bluetooth {status.isBluetoothEnabled ? 'Ativo & Pronto' : 'Desativado'}
              </span>
              <span className="text-[10px] text-slate-400">
                {status.isNative ? 'Modo App Android (Permissões Nativas)' : 'Modo Navegador Web'}
              </span>
            </div>
          </div>

          {!status.isBluetoothEnabled && (
            <button
              onClick={handleRequestPermissions}
              disabled={isRequestingPerms}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1 transition shadow-lg shadow-amber-600/30 active:scale-95 disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {isRequestingPerms ? 'Ativando...' : 'Pedir Permissões'}
            </button>
          )}
        </div>

        {/* Warning if running in browser instead of installed APK */}
        {!status.isNative && (
          <div className="bg-amber-950/60 border border-amber-500/70 rounded-2xl p-3.5 mb-4 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-bold text-amber-300 mb-1">
              <span>⚠️</span>
              <span>Atenção: Acesso pelo Navegador Web</span>
            </div>
            <p className="text-[11px] text-amber-200/90 leading-relaxed mb-2">
              Para emparelhar com o seu Samsung Galaxy Watch e ler batimentos cardíacos reais, abra a aplicação <strong>LumarClock</strong> através do ficheiro APK instalado no seu telemóvel (o navegador do telemóvel bloqueia Bluetooth nativo).
            </p>
            <a
              href="/LumarClock.apk"
              download="LumarClock.apk"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-[11px] transition shadow"
            >
              <span>📱</span>
              <span>Baixar / Reinstalar LumarClock.apk</span>
            </a>
          </div>
        )}

        {/* Live BPM Card */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 text-center mb-5 relative overflow-hidden">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Watch className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold text-slate-300">
              {status.isConnected
                ? status.deviceName
                : status.deviceId
                ? `Guardado: ${status.deviceName || 'Smartwatch'}`
                : 'Nenhum relógio conectado'}
            </span>
            {status.isConnected && (
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            )}
          </div>

          <div className="flex items-baseline justify-center gap-2 my-2">
            <span className="font-digital text-6xl font-extrabold text-rose-500 tracking-tight neon-glow-red">
              {status.isConnected && status.currentBpm > 0 ? status.currentBpm : '--'}
            </span>
            <span className="text-sm font-bold text-slate-400">BPM</span>
          </div>

          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
            {status.isConnected
              ? 'Lendo batimentos contínuos do pulso em tempo real'
              : status.deviceId
              ? 'Relógio guardado para a noite. Conecte-o agora ou ative o modo sono.'
              : 'Emparelhe seu relógio para monitorar seus ciclos de sono a noite inteira.'}
          </p>

          {/* Action Buttons: Pair, Reconnect, Simulate */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-800/80">
            {!status.isConnected ? (
              <>
                <button
                  onClick={handlePairWatch}
                  disabled={status.isConnecting}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-600/30 transition active:scale-95 disabled:opacity-50"
                >
                  <Bluetooth className="w-4 h-4" />
                  {status.isConnecting ? 'Buscando Relógio...' : 'Buscar & Emparelhar Relógio'}
                </button>

                {status.deviceId && (
                  <button
                    onClick={() => heartRateService.autoReconnect()}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs flex items-center gap-1.5 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                    Reconectar
                  </button>
                )}

                <button
                  onClick={() => heartRateService.startSimulatedWatch(66)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white font-medium text-xs flex items-center gap-1 transition"
                >
                  <Play className="w-3 h-3 text-emerald-400" />
                  Usar Relógio Virtual
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => heartRateService.disconnect()}
                  className="px-3.5 py-2 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 hover:bg-rose-900 font-semibold text-xs transition"
                >
                  Desconectar
                </button>

                {status.deviceId && (
                  <button
                    onClick={() => heartRateService.forgetDevice()}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 font-semibold text-xs transition flex items-center gap-1"
                    title="Remover emparelhamento guardado"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Esquecer
                  </button>
                )}

                {status.isSimulated && (
                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      onClick={() => heartRateService.setSimulatedPhase('deep')}
                      className="px-2.5 py-1 rounded-lg bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] font-bold"
                    >
                      BPM Sono Profundo (~52)
                    </button>
                    <button
                      onClick={() => heartRateService.setSimulatedPhase('light')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold"
                    >
                      BPM Despertar (~66)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Error Message if any */}
          {localError && (
            <div className="mt-3 p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs flex items-start gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="space-y-1">
                <span className="font-semibold block">{localError}</span>
                <span className="text-[10px] text-rose-300/80 block">
                  Dica: Verifique se o smartwatch está com o modo de medição contínua de batimentos ativado e com o Bluetooth visível para emparelhamento.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bonded Devices on Android */}
        {status.isNative && !status.isConnected && (
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Watch className="w-3.5 h-3.5 text-sky-400" />
                Dispositivos Bluetooth Já Emparelhados no Telemóvel
              </span>
              <button
                onClick={handleLoadBondedDevices}
                disabled={isLoadingBonded}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-semibold transition"
              >
                {isLoadingBonded ? 'A ler...' : 'Ver Relógios'}
              </button>
            </div>
            {bondedDevices.length > 0 && (
              <div className="space-y-1.5 mt-2 max-h-40 overflow-y-auto">
                {bondedDevices.map((dev) => (
                  <div
                    key={dev.deviceId}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Watch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-white truncate">{dev.name || 'Dispositivo Desconhecido'}</span>
                    </div>
                    <button
                      onClick={() => handleConnectSpecificDevice(dev.deviceId, dev.name)}
                      className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-bold text-[11px] transition shadow"
                    >
                      Ligar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Samsung Galaxy Watch Guide Accordion */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 mb-4">
          <button
            onClick={() => setShowSamsungGuide(!showSamsungGuide)}
            className="w-full flex items-center justify-between text-left text-xs font-bold text-sky-300 hover:text-sky-200 transition"
          >
            <span className="flex items-center gap-1.5">
              <span>⌚</span>
              <span>Como emparelhar com Samsung Galaxy Watch</span>
            </span>
            <span className="text-slate-400 text-[10px]">{showSamsungGuide ? '▲ Ocultar' : '▼ Ver passos'}</span>
          </button>

          {showSamsungGuide && (
            <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-300 space-y-2 leading-relaxed">
              <p>
                Os relógios <strong>Samsung Galaxy Watch (Wear OS 4, 5, 6, 7)</strong> transmitem dados nativos de batimentos através do ecossistema Samsung. Para transmitir o sinal contínuo para o alarme:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-400 pl-1">
                <li>
                  No relógio, instale a app gratuita <strong>Heart Rate for Bluetooth</strong> ou <strong>Heart Rate to Web</strong> (disponível na Google Play Store diretamente no relógio).
                </li>
                <li>
                  Abra a app no relógio e ative o botão de <strong>Start Broadcast</strong> (transmissão de batimentos por Bluetooth).
                </li>
                <li>
                  No telemóvel, dentro da app <strong>LumarClock</strong>, clique em <strong>"Buscar & Emparelhar Relógio"</strong> e selecione o relógio!
                </li>
              </ol>
              <div className="p-2 rounded-xl bg-sky-950/40 border border-sky-800/50 text-sky-300 text-[10px]">
                💡 <em>Dica:</em> Se preferir não instalar nada no relógio, pode usar o <strong>"Usar Relógio Virtual"</strong> com os valores biológicos calculados para acordar no ponto de sono leve.
              </div>
            </div>
          )}
        </div>

        {/* Calibration Settings */}
        <div className="space-y-4 mb-5">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-wider">
            <Sliders className="w-3.5 h-3.5" />
            Calibração Biológica do seu Sono
          </div>

          {/* 1. Resting BPM */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <div>
                <span className="text-xs font-bold text-white block">1. BPM em Repouso Acordado</span>
                <span className="text-[10px] text-slate-400">Batimentos relaxado deitado na cama</span>
              </div>
              <span className="font-digital text-sky-400 text-lg font-bold">{calibration.restingBpm} BPM</span>
            </div>
            <input
              type="range"
              min="50"
              max="90"
              value={calibration.restingBpm}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setCalibration({
                  ...calibration,
                  restingBpm: val,
                  deepSleepBpm: Math.round(val * 0.78),
                  wakeTriggerBpm: Math.round(val * 0.92),
                });
              }}
              className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* 2. Deep Sleep BPM */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <div>
                <span className="text-xs font-bold text-white block">2. BPM em Sono Profundo</span>
                <span className="text-[10px] text-slate-400">Queda de frequência cardíaca durante a noite</span>
              </div>
              <span className="font-digital text-indigo-400 text-lg font-bold">{calibration.deepSleepBpm} BPM</span>
            </div>
            <input
              type="range"
              min="40"
              max="75"
              value={calibration.deepSleepBpm}
              onChange={(e) => setCalibration({ ...calibration, deepSleepBpm: parseInt(e.target.value, 10) })}
              className="w-full accent-indigo-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* 3. Wake Trigger BPM */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-emerald-900/60 bg-gradient-to-r from-slate-950 to-emerald-950/20">
            <div className="flex justify-between items-center mb-1">
              <div>
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  3. Limiar de Despertar no Sono Leve
                </span>
                <span className="text-[10px] text-slate-400">
                  Na janela do despertador, ao atingir este BPM o alarme dispara!
                </span>
              </div>
              <span className="font-digital text-emerald-400 text-lg font-bold">{calibration.wakeTriggerBpm} BPM</span>
            </div>
            <input
              type="range"
              min="50"
              max="85"
              value={calibration.wakeTriggerBpm}
              onChange={(e) => setCalibration({ ...calibration, wakeTriggerBpm: parseInt(e.target.value, 10) })}
              className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Night accompaniment info */}
        <div className="p-3 bg-indigo-950/40 rounded-2xl border border-indigo-900/60 text-[11px] text-indigo-300 leading-relaxed mb-4 flex items-start gap-2">
          <Moon className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <span>
            <strong>Acompanhamento Noturno Contínuo:</strong> Uma vez emparelhado, o aplicativo guarda o relógio e reconecta automaticamente caso o sinal Bluetooth oscile durante o seu sono.
          </span>
        </div>

        {/* Footer */}
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
          >
            Fechar
          </button>
          <button
            onClick={handleSaveCalibration}
            className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-700/30 transition active:scale-95"
          >
            <Check className="w-4 h-4" />
            Salvar Calibração
          </button>
        </div>
      </div>
    </div>
  );
};
