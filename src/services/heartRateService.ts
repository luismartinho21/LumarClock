import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';
import { Capacitor } from '@capacitor/core';

export interface HeartRateReading {
  bpm: number;
  timestamp: number;
}

export interface HeartRateCalibration {
  restingBpm: number; // BPM de repouso acordado (ex: 68)
  deepSleepBpm: number; // BPM médio em sono profundo (ex: 50)
  wakeTriggerBpm: number; // Limiar de BPM para disparar no sono leve (ex: 62)
}

export interface WatchConnectionStatus {
  isConnected: boolean;
  isConnecting: boolean;
  deviceName: string | null;
  deviceId: string | null;
  currentBpm: number;
  isSimulated: boolean;
  isBluetoothAvailable: boolean;
  isBluetoothEnabled: boolean;
  isNative: boolean;
  errorMessage: string | null;
  calibration: HeartRateCalibration;
}

type HeartRateListener = (status: WatchConnectionStatus) => void;

export const HEART_RATE_SERVICE = numberToUUID(0x180d);
export const HEART_RATE_MEASUREMENT_CHARACTERISTIC = numberToUUID(0x2a37);

class HeartRateService {
  private isConnected = false;
  private isConnecting = false;
  private deviceName: string | null = null;
  private deviceId: string | null = null;
  private currentBpm = 0;
  private isSimulated = false;
  private errorMessage: string | null = null;
  private isBluetoothAvailable = false;
  private isBluetoothEnabled = false;

  private webDevice: any = null;
  private webCharacteristic: any = null;
  private simulationInterval: number | null = null;
  private reconnectInterval: number | null = null;
  private listeners: Set<HeartRateListener> = new Set();
  private bpmHistory: HeartRateReading[] = [];

  private calibration: HeartRateCalibration = {
    restingBpm: 68,
    deepSleepBpm: 52,
    wakeTriggerBpm: 62,
  };

  constructor() {
    const savedCal = localStorage.getItem('lumarclock_hr_calibration') || localStorage.getItem('despertabrabo_hr_calibration');
    if (savedCal) {
      try {
        this.calibration = JSON.parse(savedCal);
      } catch {
        // ignore
      }
    }

    const savedDevice = localStorage.getItem('lumarclock_paired_device') || localStorage.getItem('despertabrabo_paired_device');
    if (savedDevice) {
      try {
        const parsed = JSON.parse(savedDevice);
        this.deviceId = parsed.id || null;
        this.deviceName = parsed.name || null;
      } catch {
        // ignore
      }
    }

    // Inicialização silenciosa de verificação
    this.initAdapter();
  }

  private async initAdapter() {
    if (Capacitor.isNativePlatform()) {
      try {
        await BleClient.initialize({ androidNeverForLocation: true });
        this.isBluetoothAvailable = true;
        this.isBluetoothEnabled = await BleClient.isEnabled();
      } catch (err: any) {
        console.warn('Falha ao inicializar BleClient:', err);
        this.isBluetoothAvailable = false;
      }
    } else {
      this.isBluetoothAvailable = 'bluetooth' in navigator;
      this.isBluetoothEnabled = this.isBluetoothAvailable;
    }
    this.notify();
  }

  public subscribe(listener: HeartRateListener): () => void {
    this.listeners.add(listener);
    this.notify();
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const status = this.getStatus();
    this.listeners.forEach((fn) => fn(status));
  }

  public getStatus(): WatchConnectionStatus {
    return {
      isConnected: this.isConnected,
      isConnecting: this.isConnecting,
      deviceName: this.deviceName,
      deviceId: this.deviceId,
      currentBpm: this.currentBpm,
      isSimulated: this.isSimulated,
      isBluetoothAvailable: this.isBluetoothAvailable,
      isBluetoothEnabled: this.isBluetoothEnabled,
      isNative: Capacitor.isNativePlatform(),
      errorMessage: this.errorMessage,
      calibration: this.calibration,
    };
  }

  public saveCalibration(cal: HeartRateCalibration) {
    this.calibration = { ...cal };
    localStorage.setItem('lumarclock_hr_calibration', JSON.stringify(this.calibration));
    this.notify();
  }

  // --- SOLICITAR PERMISSÕES & ATIVAR BLUETOOTH NO TELEMÓVEL ---
  public async requestPermissions(): Promise<boolean> {
    this.errorMessage = null;
    try {
      if (Capacitor.isNativePlatform()) {
        await BleClient.initialize({ androidNeverForLocation: true });
        this.isBluetoothAvailable = true;

        const enabled = await BleClient.isEnabled();
        this.isBluetoothEnabled = enabled;

        if (!enabled) {
          try {
            await BleClient.requestEnable();
            this.isBluetoothEnabled = await BleClient.isEnabled();
          } catch {
            await BleClient.openBluetoothSettings();
          }
        }
        this.notify();
        return true;
      } else {
        if (!('bluetooth' in navigator)) {
          throw new Error('Web Bluetooth não é suportado no navegador atual. Use o app APK instalado no telemóvel.');
        }
        this.isBluetoothAvailable = true;
        this.isBluetoothEnabled = true;
        this.notify();
        return true;
      }
    } catch (err: any) {
      this.errorMessage = err.message || 'Erro ao pedir permissões de Bluetooth.';
      this.notify();
      return false;
    }
  }

  // --- EMPARELHAR E CONECTAR SMARTWATCH ---
  public async pairAndConnectWatch(): Promise<boolean> {
    this.isConnecting = true;
    this.errorMessage = null;
    this.notify();

    try {
      if (Capacitor.isNativePlatform()) {
        // Inicializar adapter nativo
        await BleClient.initialize({ androidNeverForLocation: true });

        const isEnabled = await BleClient.isEnabled();
        if (!isEnabled) {
          try {
            await BleClient.requestEnable();
          } catch {
            await BleClient.openBluetoothSettings();
            throw new Error('Por favor, ative o Bluetooth no telemóvel e tente novamente.');
          }
        }

        // Tentar primeiro buscar por serviço de Heart Rate oficial
        // Se o relógio não anunciar o UUID publicamente, permite selecionar qualquer dispositivo BLE
        let device;
        try {
          device = await BleClient.requestDevice({
            services: [HEART_RATE_SERVICE],
            optionalServices: [HEART_RATE_SERVICE],
          });
        } catch {
          // Fallback: abrir seletor geral sem filtro de serviço
          device = await BleClient.requestDevice({});
        }

        if (!device || !device.deviceId) {
          throw new Error('Nenhum relógio selecionado.');
        }

        await this.connectNativeDevice(device.deviceId, device.name || 'Smartwatch');
        return true;
      } else {
        // Fallback Web Bluetooth no navegador
        if (!('bluetooth' in navigator)) {
          throw new Error(
            'Web Bluetooth não é suportado pelo navegador atual. Para emparelhar com o Samsung Galaxy Watch, por favor instale e abra o APK LumarClock no telemóvel.'
          );
        }

        this.disconnect();

        const device = await (navigator as any).bluetooth.requestDevice({
          filters: [{ services: ['heart_rate'] }],
          optionalServices: ['heart_rate', 'battery_service'],
        });

        this.webDevice = device;
        this.deviceId = device.id;
        this.deviceName = device.name || 'Smartwatch / Monitor Cardíaco';

        device.addEventListener('gattserverdisconnected', () => {
          this.handleDisconnect();
        });

        const server = await device.gatt.connect();
        const service = await server.getPrimaryService('heart_rate');
        const characteristic = await service.getCharacteristic('heart_rate_measurement');

        this.webCharacteristic = characteristic;
        await characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', (event: any) => {
          this.handleHeartRateData(event.target.value);
        });

        this.isConnected = true;
        this.isConnecting = false;
        this.isSimulated = false;

        // Salvar emparelhamento
        localStorage.setItem(
          'lumarclock_paired_device',
          JSON.stringify({ id: this.deviceId, name: this.deviceName })
        );

        this.notify();
        return true;
      }
    } catch (err: any) {
      console.warn('Erro ao emparelhar relógio:', err);
      this.errorMessage = err.message || 'Falha ao emparelhar com o relógio.';
      this.isConnecting = false;
      this.isConnected = false;
      this.notify();
      throw err;
    }
  }

  // Obter dispositivos já emparelhados no Bluetooth do Android (ex: Samsung Galaxy Watch no Galaxy Wearable)
  public async getBondedDevices(): Promise<Array<{ deviceId: string; name?: string }>> {
    if (!Capacitor.isNativePlatform()) {
      return [];
    }
    try {
      await BleClient.initialize({ androidNeverForLocation: true });
      const bonded = await BleClient.getBondedDevices();
      return bonded || [];
    } catch (err) {
      console.warn('Erro ao obter dispositivos emparelhados:', err);
      return [];
    }
  }

  // Conectar diretamente a um dispositivo específico (ex: selecionado da lista de emparelhados)
  public async connectToDevice(id: string, name?: string): Promise<boolean> {
    this.isConnecting = true;
    this.errorMessage = null;
    this.notify();
    try {
      if (Capacitor.isNativePlatform()) {
        await BleClient.initialize({ androidNeverForLocation: true });
        await this.connectNativeDevice(id, name || 'Smartwatch');
        return true;
      } else {
        throw new Error('Conexão direta por ID apenas disponível no APK nativo Android.');
      }
    } catch (err: any) {
      this.isConnecting = false;
      this.errorMessage = err.message || 'Falha ao conectar ao relógio.';
      this.notify();
      throw err;
    }
  }

  // Conexão nativa Capacitor com reconexão automática
  private async connectNativeDevice(id: string, name: string) {
    this.deviceId = id;
    this.deviceName = name;

    await BleClient.connect(id, () => {
      this.handleDisconnect();
    });

    // Iniciar notificações de batimento cardíaco
    try {
      await BleClient.startNotifications(
        id,
        HEART_RATE_SERVICE,
        HEART_RATE_MEASUREMENT_CHARACTERISTIC,
        (value: DataView) => {
          this.handleHeartRateData(value);
        }
      );
    } catch {
      // Alguns relógios usam características customizadas ou requerem pair bonding
      try {
        await BleClient.createBond(id);
        await BleClient.startNotifications(
          id,
          HEART_RATE_SERVICE,
          HEART_RATE_MEASUREMENT_CHARACTERISTIC,
          (value: DataView) => {
            this.handleHeartRateData(value);
          }
        );
      } catch (e: any) {
        console.warn('Erro ao assinar Heart Rate:', e);
      }
    }

    this.isConnected = true;
    this.isConnecting = false;
    this.isSimulated = false;

    // Salvar dispositivo emparelhado para reconexão noturna automática
    localStorage.setItem(
      'lumarclock_paired_device',
      JSON.stringify({ id: this.deviceId, name: this.deviceName })
    );

    this.stopAutoReconnect();
    this.notify();
  }

  // --- RECONECTAR AUTOMATICAMENTE DURANTE A NOITE ---
  public async autoReconnect(): Promise<boolean> {
    if (this.isConnected || !this.deviceId) return false;

    try {
      if (Capacitor.isNativePlatform()) {
        await BleClient.initialize({ androidNeverForLocation: true });
        await this.connectNativeDevice(this.deviceId, this.deviceName || 'Smartwatch');
        return true;
      }
    } catch {
      // Se falhar tentativa, continuará tentando silenciosamente
    }
    return false;
  }

  private handleDisconnect() {
    this.isConnected = false;
    this.currentBpm = 0;
    this.notify();

    // Iniciar loop de reconexão noturna caso tenha caído o sinal BLE
    this.startAutoReconnect();
  }

  private startAutoReconnect() {
    if (this.reconnectInterval || !this.deviceId) return;
    this.reconnectInterval = window.setInterval(async () => {
      if (this.isConnected) {
        this.stopAutoReconnect();
        return;
      }
      await this.autoReconnect();
    }, 6000);
  }

  private stopAutoReconnect() {
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
  }

  // Processamento do pacote Heart Rate Measurement (0x2A37)
  private handleHeartRateData(value: DataView) {
    try {
      const flags = value.getUint8(0);
      const is16Bit = (flags & 1) === 1;
      let bpm: number;

      if (is16Bit) {
        bpm = value.getUint16(1, true);
      } else {
        bpm = value.getUint8(1);
      }

      if (bpm > 30 && bpm < 220) {
        this.currentBpm = bpm;
        this.bpmHistory.push({ bpm, timestamp: Date.now() });
        if (this.bpmHistory.length > 300) this.bpmHistory.shift();
        this.notify();
      }
    } catch (e) {
      console.warn('Erro ao processar pacote de batimentos:', e);
    }
  }

  // --- MODO DE SIMULAÇÃO INTELIGENTE (PARA TESTES SEM RELÓGIO) ---
  public startSimulatedWatch(initialBpm = 66) {
    this.disconnect();
    this.isConnected = true;
    this.isSimulated = true;
    this.deviceName = 'Relógio Virtual (Simulador de Sono)';
    this.currentBpm = initialBpm;

    if (this.simulationInterval) clearInterval(this.simulationInterval);

    this.simulationInterval = window.setInterval(() => {
      const delta = (Math.random() - 0.49) * 3;
      this.currentBpm = Math.round(Math.max(45, Math.min(110, this.currentBpm + delta)));
      this.bpmHistory.push({ bpm: this.currentBpm, timestamp: Date.now() });
      if (this.bpmHistory.length > 300) this.bpmHistory.shift();
      this.notify();
    }, 1500);

    this.notify();
  }

  public setSimulatedPhase(phase: 'awake' | 'deep' | 'light') {
    if (!this.isSimulated) return;
    if (phase === 'awake') {
      this.currentBpm = this.calibration.restingBpm + Math.floor(Math.random() * 5);
    } else if (phase === 'deep') {
      this.currentBpm = this.calibration.deepSleepBpm + Math.floor(Math.random() * 4);
    } else {
      this.currentBpm = this.calibration.wakeTriggerBpm + Math.floor(Math.random() * 5);
    }
    this.notify();
  }

  public isHeartRateWakingUp(): boolean {
    if (!this.isConnected || this.currentBpm <= 0) return false;

    if (this.currentBpm >= this.calibration.wakeTriggerBpm) {
      return true;
    }

    if (this.bpmHistory.length >= 6) {
      const recent = this.bpmHistory.slice(-6);
      const avgRecent = recent.reduce((sum, r) => sum + r.bpm, 0) / recent.length;
      if (avgRecent >= this.calibration.wakeTriggerBpm - 2) {
        return true;
      }
    }

    return false;
  }

  public async disconnect() {
    this.stopAutoReconnect();

    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }

    if (Capacitor.isNativePlatform() && this.deviceId) {
      try {
        await BleClient.stopNotifications(
          this.deviceId,
          HEART_RATE_SERVICE,
          HEART_RATE_MEASUREMENT_CHARACTERISTIC
        );
        await BleClient.disconnect(this.deviceId);
      } catch {
        // ignore
      }
    }

    if (this.webCharacteristic) {
      try {
        this.webCharacteristic.stopNotifications();
      } catch {
        // ignore
      }
      this.webCharacteristic = null;
    }

    if (this.webDevice && this.webDevice.gatt && this.webDevice.gatt.connected) {
      try {
        this.webDevice.gatt.disconnect();
      } catch {
        // ignore
      }
    }
    this.webDevice = null;

    this.isConnected = false;
    this.isConnecting = false;
    this.isSimulated = false;
    this.currentBpm = 0;
    this.errorMessage = null;
    this.notify();
  }

  public forgetDevice() {
    this.disconnect();
    this.deviceId = null;
    this.deviceName = null;
    localStorage.removeItem('lumarclock_paired_device');
    localStorage.removeItem('despertabrabo_paired_device');
    this.notify();
  }
}

export const heartRateService = new HeartRateService();
