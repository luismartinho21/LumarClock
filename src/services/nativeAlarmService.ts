import { registerPlugin, Capacitor } from '@capacitor/core';
import type { AlarmConfig } from '../types';

export interface NativeAlarmPlugin {
  scheduleAlarm(options: {
    id: string;
    time: string;
    label?: string;
    soundType?: string;
    volume?: number;
    days?: number[];
  }): Promise<{ success: boolean; triggerTime?: number }>;

  cancelAlarm(options: { id: string }): Promise<{ success: boolean }>;

  syncAllAlarms(options: { alarms: string }): Promise<{ success: boolean }>;

  stopAlarmSound(): Promise<{ success: boolean }>;
  getActiveAlarm(): Promise<{ isRinging: boolean; alarmId?: string; label?: string }>;

  checkPermissionsStatus(): Promise<{
    canScheduleExact: boolean;
    isIgnoringBattery: boolean;
    notificationsAllowed: boolean;
    isFullyConfigured: boolean;
  }>;

  requestPermissions(): Promise<{ requested: boolean }>;
  openAppSettings(): Promise<{ success: boolean }>;
  openExactAlarmSettings(): Promise<{ success: boolean }>;
  openBatterySettings(): Promise<{ success: boolean }>;
  openOverlaySettings(): Promise<{ success: boolean }>;
  openNotificationSettings(): Promise<{ success: boolean }>;
}

const NativeAlarm = registerPlugin<NativeAlarmPlugin>('NativeAlarm');

class NativeAlarmService {
  private isNative = Capacitor.isNativePlatform();

  public isAvailable(): boolean {
    return this.isNative;
  }

  // Sincronizar todos os alarmes com o AlarmManager do Android
  public async syncAlarms(alarms: AlarmConfig[]): Promise<void> {
    if (!this.isNative) return;
    try {
      const activeAlarms = alarms.map((a) => ({
        id: a.id,
        time: a.time,
        label: a.label,
        volume: a.volume,
        enabled: a.enabled,
        days: a.days,
        soundType: a.soundType,
      }));

      await NativeAlarm.syncAllAlarms({
        alarms: JSON.stringify(activeAlarms),
      });
      console.log('Alarmes nativos sincronizados com sucesso.');
    } catch (err) {
      console.warn('Erro ao sincronizar alarmes nativos:', err);
    }
  }

  // Agendar alarme individual no AlarmManager
  public async scheduleAlarm(alarm: AlarmConfig): Promise<void> {
    if (!this.isNative || !alarm.enabled) return;
    try {
      await NativeAlarm.scheduleAlarm({
        id: alarm.id,
        time: alarm.time,
        label: alarm.label,
        soundType: alarm.soundType,
        volume: alarm.volume,
        days: alarm.days,
      });
      console.log(`Alarme nativo ${alarm.id} (${alarm.time}) agendado no sistema Android.`);
    } catch (err) {
      console.warn('Erro ao agendar alarme no sistema nativo:', err);
    }
  }

  // Cancelar alarme nativo
  public async cancelAlarm(id: string): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.cancelAlarm({ id });
      console.log(`Alarme nativo ${id} cancelado.`);
    } catch (err) {
      console.warn('Erro ao cancelar alarme nativo:', err);
    }
  }

  // Parar toque de alarme nativo e vibracao
  public async stopAlarmSound(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.stopAlarmSound();
      console.log('Som de alarme nativo interrompido.');
    } catch (err) {
      console.warn('Erro ao parar som nativo:', err);
    }
  }

  // Verificar se há algum alarme a tocar ativamente no Android
  public async getActiveAlarm(): Promise<{ isRinging: boolean; alarmId?: string; label?: string }> {
    if (!this.isNative) return { isRinging: false };
    try {
      return await NativeAlarm.getActiveAlarm();
    } catch (err) {
      console.warn('Erro ao checar alarme ativo:', err);
      return { isRinging: false };
    }
  }

  // Ouvir evento de alarme disparado nativamente pelo Android
  public onAlarmTriggered(callback: (data: { id: string; label: string }) => void): () => void {
    if (!this.isNative) return () => {};
    const handle = (NativeAlarm as any).addListener('nativeAlarmTriggered', (data: { id: string; label: string }) => {
      console.log('Evento nativeAlarmTriggered recebido no frontend:', data);
      callback(data);
    });
    return () => {
      handle.then((sub: any) => sub?.remove?.());
    };
  }

  // Verificar estado de permissoes criticas (bateria sem restricoes, alarmes exatos, notificacoes)
  public async checkPermissions(): Promise<{
    canScheduleExact: boolean;
    isIgnoringBattery: boolean;
    notificationsAllowed: boolean;
    isFullyConfigured: boolean;
  }> {
    if (!this.isNative) {
      return {
        canScheduleExact: true,
        isIgnoringBattery: true,
        notificationsAllowed: true,
        isFullyConfigured: true,
      };
    }
    try {
      return await NativeAlarm.checkPermissionsStatus();
    } catch (err) {
      console.warn('Erro ao checar permissoes nativas:', err);
      return {
        canScheduleExact: false,
        isIgnoringBattery: false,
        notificationsAllowed: false,
        isFullyConfigured: false,
      };
    }
  }

  // Abrir tela com TODAS as permissoes do aplicativo nas Definições do Android
  public async openAppSettings(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.openAppSettings();
    } catch (err) {
      console.warn('Erro ao abrir definicoes do app:', err);
    }
  }

  // Abrir configuracao de Alarme Exato (Android 12+)
  public async openExactAlarmSettings(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.openExactAlarmSettings();
    } catch (err) {
      console.warn('Erro ao abrir definicoes de alarme exato:', err);
    }
  }

  // Abrir configuracao de Bateria Sem Restricoes
  public async openBatterySettings(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.openBatterySettings();
    } catch (err) {
      console.warn('Erro ao abrir definicoes de bateria:', err);
    }
  }

  // Abrir permissao de sobreposicao de tela / ecrã de bloqueio
  public async openOverlaySettings(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.openOverlaySettings();
    } catch (err) {
      console.warn('Erro ao abrir definicoes de sobreposicao:', err);
    }
  }

  // Abrir notificacoes do alarme
  public async openNotificationSettings(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.openNotificationSettings();
    } catch (err) {
      console.warn('Erro ao abrir definicoes de notificacoes:', err);
    }
  }

  // Abrir solicitacao de permissoes do sistema Android
  public async requestPermissions(): Promise<void> {
    if (!this.isNative) return;
    try {
      await NativeAlarm.requestPermissions();
    } catch (err) {
      console.warn('Erro ao solicitar permissoes de sistema:', err);
    }
  }
}

export const nativeAlarmService = new NativeAlarmService();
