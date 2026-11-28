package com.despertabrabo.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

public class AlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "AlarmReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "ALARME DISPARADO NATIVAMENTE!");

        String id = intent.getStringExtra("id");
        String label = intent.getStringExtra("label");
        double volume = intent.getDoubleExtra("volume", 1.0);

        // 1. Acordar CPU e Tela com WakeLock que FORÇA A TELA A ACENDER
        PowerManager powerManager = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wakeLock = null;
        if (powerManager != null) {
            wakeLock = powerManager.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK |
                PowerManager.ACQUIRE_CAUSES_WAKEUP |
                PowerManager.ON_AFTER_RELEASE,
                "LumarClock:AlarmWakeLock"
            );
            wakeLock.acquire(5 * 60 * 1000L); // 5 minutos
        }

        // Registrar alarme ativo no Plugin
        AlarmPlugin.notifyAlarmTriggered(id, label);

        // 2. Iniciar Foreground Service para Tocar Som e Vibrar
        Intent serviceIntent = new Intent(context, AlarmSoundService.class);
        serviceIntent.putExtra("id", id);
        serviceIntent.putExtra("label", label);
        serviceIntent.putExtra("volume", volume);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent);
            } else {
                context.startService(serviceIntent);
            }
        } catch (Exception e) {
            Log.e(TAG, "Erro ao iniciar servico de som: ", e);
        }

        // 3. Abrir a Tela do MainActivity sobre o bloqueio de tela
        try {
            Intent activityIntent = new Intent(context, MainActivity.class);
            activityIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            activityIntent.putExtra("alarm_id", id);
            activityIntent.putExtra("alarm_ringing", true);
            activityIntent.putExtra("label", label);
            context.startActivity(activityIntent);
        } catch (Exception e) {
            Log.e(TAG, "Erro ao abrir MainActivity: ", e);
        }

        // Libera WakeLock apos iniciar servico
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {}
        }
    }
}
