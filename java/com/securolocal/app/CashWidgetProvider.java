package com.securolocal.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Widget de pantalla de inicio: abre la app en "nuevo gasto en efectivo". */
public class CashWidgetProvider extends AppWidgetProvider {
    static RemoteViews buildViews(Context context) {
        boolean dark = WidgetTheme.isDark(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cash);
        views.setInt(R.id.widget_root, "setBackgroundResource",
                dark ? R.drawable.widget_cash_bg_dark : R.drawable.widget_cash_bg_light);
        views.setInt(R.id.widget_cash_plus, "setBackgroundResource",
                dark ? R.drawable.widget_plus_dark : R.drawable.widget_plus_light);
        views.setTextColor(R.id.widget_cash_title, WidgetTheme.ink(dark));
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(MainActivity.ACTION_CASH_EXPENSE);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pending = PendingIntent.getActivity(
                context, 2001, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pending);
        return views;
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CashWidgetProvider.class));
        for (int id : ids) manager.updateAppWidget(id, buildViews(context));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) appWidgetManager.updateAppWidget(id, buildViews(context));
    }
}
