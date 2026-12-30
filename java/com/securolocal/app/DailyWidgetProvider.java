package com.securolocal.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

/** Widget "Disponible hoy": muestra el tope diario y abre gasto en efectivo al pulsarlo. */
public class DailyWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = WidgetTheme.PREFS;
    public static final String KEY_VALUE = "daily_value";
    public static final String KEY_HAS = "daily_has";

    static RemoteViews buildViews(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean dark = WidgetTheme.isDark(context);
        String value = prefs.getString(KEY_VALUE, null);
        if (value == null || value.isEmpty()) value = "—";
        boolean has = "1".equals(prefs.getString(KEY_HAS, "0"));
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_daily);
        views.setInt(R.id.widget_daily_root, "setBackgroundResource",
                dark ? R.drawable.widget_daily_bg_dark : R.drawable.widget_daily_bg_light);
        views.setInt(R.id.widget_daily_accent, "setBackgroundResource",
                dark ? R.drawable.widget_accent_dark : R.drawable.widget_accent_light);
        int ink = WidgetTheme.ink(dark);
        int muted = WidgetTheme.muted(dark);
        views.setTextColor(R.id.widget_daily_title, muted);
        views.setTextColor(R.id.widget_daily_value, ink);
        views.setTextColor(R.id.widget_daily_suffix, muted);
        views.setTextColor(R.id.widget_daily_hint, muted);
        views.setTextViewText(R.id.widget_daily_value, value);
        views.setViewVisibility(R.id.widget_daily_suffix, has ? View.VISIBLE : View.GONE);
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(MainActivity.ACTION_CASH_EXPENSE);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pending = PendingIntent.getActivity(
                context, 2002, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_daily_root, pending);
        return views;
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, DailyWidgetProvider.class));
        for (int id : ids) manager.updateAppWidget(id, buildViews(context));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) appWidgetManager.updateAppWidget(id, buildViews(context));
    }
}
