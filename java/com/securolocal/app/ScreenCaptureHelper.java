package com.securolocal.app;

import android.annotation.TargetApi;
import android.app.Activity;
import android.widget.Toast;

/** Detección de capturas del sistema en Android 14+ (API 34). */
@TargetApi(34)
final class ScreenCaptureHelper {
    private ScreenCaptureHelper() {}

    static Object register(final Activity activity) {
        Activity.ScreenCaptureCallback callback = new Activity.ScreenCaptureCallback() {
            @Override
            public void onScreenCaptured() {
                Toast.makeText(activity, "Captura guardada en la galería", Toast.LENGTH_SHORT).show();
            }
        };
        activity.registerScreenCaptureCallback(activity.getMainExecutor(), callback);
        return callback;
    }

    static void unregister(Activity activity, Object callback) {
        if (callback instanceof Activity.ScreenCaptureCallback) {
            activity.unregisterScreenCaptureCallback((Activity.ScreenCaptureCallback) callback);
        }
    }
}
