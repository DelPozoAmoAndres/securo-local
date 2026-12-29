package com.securolocal.app;

import android.annotation.TargetApi;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.atomic.AtomicBoolean;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Biometric unlock helper. The app PIN is encrypted with a non-exportable
 * Android Keystore AES-GCM key that requires a strong biometric confirmation
 * for every use. The PIN never leaves the encrypted local storage.
 */
@TargetApi(28)
final class BiometricAuth {
    private static final String PREFS = "securolocal_biometric";
    private static final String KEY_CIPHER = "pin_cipher";
    private static final String KEY_IV = "pin_iv";
    private static final String KEY_ALIAS = "securolocal_biometric_key";
    private static final AtomicBoolean PROMPT_ACTIVE = new AtomicBoolean(false);

    interface Callback {
        void onResult(JSONObject result);
    }

    private BiometricAuth() {}

    static boolean isAvailable(Context ctx) {
        if (ctx == null || Build.VERSION.SDK_INT < 28) return false;
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                BiometricManager bm = ctx.getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                BiometricManager bm = ctx.getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
            }
            KeyguardManager km = (KeyguardManager) ctx.getSystemService(Context.KEYGUARD_SERVICE);
            if (km == null || !km.isDeviceSecure()) return false;
            FingerprintManager fm = (FingerprintManager) ctx.getSystemService(Context.FINGERPRINT_SERVICE);
            return fm != null && fm.isHardwareDetected() && fm.hasEnrolledFingerprints();
        } catch (Throwable t) {
            return false;
        }
    }

    private static boolean hasKeyAlias() {
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            return ks.containsAlias(KEY_ALIAS);
        } catch (Throwable t) {
            return false;
        }
    }

    private static boolean isEnabled(Context ctx) {
        if (!isAvailable(ctx)) return false;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return prefs.getString(KEY_CIPHER, null) != null
                && prefs.getString(KEY_IV, null) != null
                && hasKeyAlias();
    }

    static String statusJson(Context ctx) {
        JSONObject o = new JSONObject();
        try {
            boolean available = isAvailable(ctx);
            boolean enabled = available && isEnabled(ctx);
            o.put("available", available);
            o.put("enabled", enabled);
        } catch (Exception ignored) {
            return "{\"available\":false,\"enabled\":false}";
        }
        return o.toString();
    }

    static void disable(Context ctx) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .remove(KEY_CIPHER).remove(KEY_IV).apply();
        } catch (Throwable ignored) {}
        deleteKey();
    }

    private static void deleteKey() {
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            if (ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS);
        } catch (Throwable ignored) {}
    }

    private static SecretKey getOrCreateKey(boolean recreate) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (recreate && ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS);
        if (!ks.containsAlias(KEY_ALIAS)) {
            KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            KeyGenParameterSpec.Builder builder = new KeyGenParameterSpec.Builder(
                    KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256)
                    .setUserAuthenticationRequired(true)
                    .setInvalidatedByBiometricEnrollment(true);
            if (Build.VERSION.SDK_INT >= 30) {
                builder.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
            }
            kg.init(builder.build());
            kg.generateKey();
        }
        KeyStore.Entry entry = ks.getEntry(KEY_ALIAS, null);
        if (entry instanceof KeyStore.SecretKeyEntry) {
            return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
        }
        return null;
    }

    private static SecretKey getExistingKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias(KEY_ALIAS)) return null;
        KeyStore.Entry entry = ks.getEntry(KEY_ALIAS, null);
        return entry instanceof KeyStore.SecretKeyEntry ? ((KeyStore.SecretKeyEntry) entry).getSecretKey() : null;
    }

    private static JSONObject error(String message) {
        JSONObject o = new JSONObject();
        try { o.put("error", message == null ? "Error biométrico" : message); } catch (Exception ignored) {}
        return o;
    }

    static void enroll(final Activity activity, final String pin, final String title,
                       final String subtitle, final String negative, final Callback callback) {
        if (!isAvailable(activity)) {
            callback.onResult(error("La biometría no está disponible en este dispositivo"));
            return;
        }
        if (pin == null || !pin.matches("\\d{6}")) {
            callback.onResult(error("PIN no válido"));
            return;
        }
        if (!PROMPT_ACTIVE.compareAndSet(false, true)) {
            callback.onResult(error("Ya hay una comprobación biométrica en curso"));
            return;
        }
        try {
            SecretKey key = getOrCreateKey(true);
            if (key == null) throw new Exception("No se pudo crear la clave biométrica");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            showPrompt(activity, cipher, true, pin, iv, title, subtitle, negative, callback);
        } catch (Throwable t) {
            PROMPT_ACTIVE.set(false);
            callback.onResult(error("No se pudo preparar el acceso biométrico"));
        }
    }

    static void unlock(final Activity activity, final String title,
                       final String subtitle, final String negative, final Callback callback) {
        if (!isAvailable(activity)) {
            callback.onResult(error("La biometría no está disponible en este dispositivo"));
            return;
        }
        if (!isEnabled(activity)) {
            callback.onResult(error("El acceso biométrico no está activado"));
            return;
        }
        if (!PROMPT_ACTIVE.compareAndSet(false, true)) {
            callback.onResult(error("Ya hay una comprobación biométrica en curso"));
            return;
        }
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String cipherB64 = prefs.getString(KEY_CIPHER, null);
        String ivB64 = prefs.getString(KEY_IV, null);
        if (cipherB64 == null || ivB64 == null) {
            PROMPT_ACTIVE.set(false);
            callback.onResult(error("Falta la credencial biométrica"));
            return;
        }
        try {
            SecretKey key = getExistingKey();
            if (key == null) {
                PROMPT_ACTIVE.set(false);
                disable(activity);
                callback.onResult(error("La credencial biométrica ya no es válida; activa de nuevo el acceso biométrico"));
                return;
            }
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(ivB64, Base64.NO_WRAP)));
            showPrompt(activity, cipher, false, null, null, title, subtitle, negative, callback);
        } catch (KeyPermanentlyInvalidatedException e) {
            PROMPT_ACTIVE.set(false);
            disable(activity);
            callback.onResult(error("La biometría del dispositivo ha cambiado; activa de nuevo el acceso biométrico"));
        } catch (Throwable t) {
            PROMPT_ACTIVE.set(false);
            callback.onResult(error("No se pudo iniciar la comprobación biométrica"));
        }
    }

    private static void showPrompt(final Activity activity, final Cipher cipher, final boolean enrolling,
                                   final String pin, final byte[] iv, final String title,
                                   final String subtitle, final String negative, final Callback callback) {
        final AtomicBoolean finished = new AtomicBoolean(false);
        final Handler main = new Handler(Looper.getMainLooper());
        final Callback finish = result -> {
            if (finished.compareAndSet(false, true)) {
                PROMPT_ACTIVE.set(false);
                main.post(() -> callback.onResult(result));
            }
        };
        try {
            String t = title == null || title.trim().isEmpty() ? "Securo Local" : title;
            String sub = subtitle == null ? "" : subtitle;
            String neg = negative == null || negative.trim().isEmpty() ? "Use PIN" : negative;
            BiometricPrompt.Builder builder = new BiometricPrompt.Builder(activity)
                    .setTitle(t)
                    .setSubtitle(sub)
                    .setNegativeButton(neg, activity.getMainExecutor(), new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface dialog, int which) {
                            finish.onResult(error("cancelado"));
                        }
                    });
            BiometricPrompt prompt = builder.build();
            CancellationSignal cancellationSignal = new CancellationSignal();
            prompt.authenticate(new BiometricPrompt.CryptoObject(cipher), cancellationSignal, activity.getMainExecutor(),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            boolean cancel = errorCode == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                                    || errorCode == BiometricPrompt.BIOMETRIC_ERROR_CANCELED;
                            finish.onResult(error(cancel ? "cancelado" : (errString == null ? "Error biométrico" : errString.toString())));
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            // Keep the prompt open so the user can retry.
                        }

                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            try {
                                Cipher c = result.getCryptoObject() != null && result.getCryptoObject().getCipher() != null
                                        ? result.getCryptoObject().getCipher() : cipher;
                                if (enrolling) {
                                    byte[] encrypted = c.doFinal(pin.getBytes(StandardCharsets.UTF_8));
                                    SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                                    prefs.edit()
                                            .putString(KEY_CIPHER, Base64.encodeToString(encrypted, Base64.NO_WRAP))
                                            .putString(KEY_IV, Base64.encodeToString(iv, Base64.NO_WRAP))
                                            .apply();
                                    JSONObject o = new JSONObject();
                                    o.put("ok", true);
                                    finish.onResult(o);
                                } else {
                                    SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                                    String cipherB64 = prefs.getString(KEY_CIPHER, null);
                                    byte[] plain = c.doFinal(Base64.decode(cipherB64, Base64.NO_WRAP));
                                    String storedPin = new String(plain, StandardCharsets.UTF_8);
                                    JSONObject o = new JSONObject();
                                    o.put("ok", true);
                                    o.put("pin", storedPin);
                                    finish.onResult(o);
                                }
                            } catch (Throwable t) {
                                if (!enrolling) disable(activity);
                                finish.onResult(error(enrolling ? "No se pudo guardar el acceso biométrico" : "No se pudo leer la credencial biométrica"));
                            }
                        }
                    });
        } catch (Throwable t) {
            finish.onResult(error("No se pudo mostrar el diálogo biométrico" + (t.getMessage() != null ? ": " + t.getMessage() : "")));
        }
    }
}
