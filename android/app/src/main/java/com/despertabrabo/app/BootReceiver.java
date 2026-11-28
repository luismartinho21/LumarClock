package com.despertabrabo.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

public class BootReceiver extends BroadcastReceiver {
    private static final String TAG = "BootReceiver";
    private static final String PREFS_NAME = "lumarclock_native_prefs";
    private static final String KEY_ALARMS = "saved_alarms_json";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        Log.d(TAG, "BootReceiver acionado com acao: " + action);

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action) ||
            "com.htc.intent.action.QUICKBOOT_POWERON".equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {

            rescheduleAllAlarms(context);
        }
    }

    public static void rescheduleAllAlarms(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsJson = prefs.getString(KEY_ALARMS, null);
            if (alarmsJson == null || alarmsJson.isEmpty()) {
                Log.d(TAG, "Nenhum alarme para reagendar.");
                return;
            }

            JSONArray array = new JSONArray(alarmsJson);
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;

            long now = System.currentTimeMillis();

            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.getJSONObject(i);
                boolean enabled = obj.optBoolean("enabled", true);
                if (!enabled) continue;

                String id = obj.getString("id");
                String time = obj.getString("time"); // "HH:mm"
                String label = obj.optString("label", "Despertador");
                double volume = obj.optDouble("volume", 1.0);
                JSONArray daysArr = obj.optJSONArray("days");

                long nextTrigger = calculateNextTriggerTime(time, daysArr);

                Intent alarmIntent = new Intent(context, AlarmReceiver.class);
                alarmIntent.setAction("com.lumarclock.ALARM_TRIGGER");
                alarmIntent.putExtra("id", id);
                alarmIntent.putExtra("label", label);
                alarmIntent.putExtra("volume", volume);

                PendingIntent pendingIntent = PendingIntent.getBroadcast(
                    context,
                    id.hashCode(),
                    alarmIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                );

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextTrigger, pendingIntent);
                } else {
                    alarmManager.setExact(AlarmManager.RTC_WAKEUP, nextTrigger, pendingIntent);
                }

                Log.d(TAG, "Alarme " + id + " reagendado com sucesso para timestamp: " + nextTrigger);
            }
        } catch (Exception e) {
            Log.e(TAG, "Erro ao reagendar alarmes apos ligar o telemovel: ", e);
        }
    }

    private static long calculateNextTriggerTime(String time, JSONArray daysArr) {
        String[] parts = time.split(":");
        int hour = Integer.parseInt(parts[0]);
        int minute = Integer.parseInt(parts[1]);

        Calendar now = Calendar.getInstance();
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (target.before(now)) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        // Se houver dias especificos (0 = Domingo ... 6 = Sabado)
        if (daysArr != null && daysArr.length() > 0) {
            boolean found = false;
            for (int d = 0; d < 7; d++) {
                int dayOfWeek = target.get(Calendar.DAY_OF_WEEK) - 1; // 0..6
                for (int k = 0; k < daysArr.length(); k++) {
                    if (daysArr.optInt(k) == dayOfWeek) {
                        found = true;
                        break;
                    }
                }
                if (found) break;
                target.add(Calendar.DAY_OF_YEAR, 1);
            }
        }

        return target.getTimeInMillis();
    }
}
