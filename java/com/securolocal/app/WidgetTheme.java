package com.securolocal.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.Resources;

final class WidgetTheme {
    static final String PREFS = "widget_data";
    static final String KEY_DARK = "dark";

    private WidgetTheme() {}

    static boolean isDark(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (prefs.contains(KEY_DARK)) return prefs.getBoolean(KEY_DARK, false);
        try {
            int mode = context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
            return mode == Configuration.UI_MODE_NIGHT_YES;
        } catch (Throwable ignored) {
            return false;
        }
    }

    static int ink(boolean dark) { return dark ? 0xFFF2F2F2 : 0xFF101312; }
    static int muted(boolean dark) { return dark ? 0xFF9A9A9A : 0xFF787880; }
}
