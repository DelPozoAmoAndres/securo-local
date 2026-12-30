package com.securolocal.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.PixelCopy;
import android.widget.Toast;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Iterator;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLServerSocket;

public class MainActivity extends Activity {
    private static final String APP_HOST = "app.local";
    private static final String CALLBACK_HOST = "localhost";
    private static final int CALLBACK_PORT = 8443;
    private static final String KEYSTORE_PASSWORD = "localcallback";
    public static final String ACTION_CASH_EXPENSE = "com.securolocal.app.ACTION_CASH_EXPENSE";

    private WebView webView;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final ExecutorService wsExecutor = Executors.newCachedThreadPool();
    private final Map<String, NativeWebSocket> wsSockets = new ConcurrentHashMap<>();
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingBankCallback = null;
    private boolean pendingCashExpense = false;
    private volatile boolean pageReady = false;
    private volatile String callbackCaptured = "";
    private volatile boolean callbackRunning = false;
    private SSLServerSocket callbackSocket = null;
    private Thread callbackThread = null;
    private final AtomicBoolean callbackServerStarted = new AtomicBoolean(false);
    private Object screenCaptureCallback = null;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 34) {
            screenCaptureCallback = ScreenCaptureHelper.register(this);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getWindow().getDecorView().setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }

        webView = new WebView(this);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(false);
        }

        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        webView.setWebViewClient(new LocalWebViewClient());
        webView.setWebChromeClient(new FileChromeClient());

        handleIntent(getIntent());
        webView.loadUrl("https://" + APP_HOST + "/index.html");
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        if (ACTION_CASH_EXPENSE.equals(intent.getAction())) {
            intent.setAction(null);
            if (pageReady) deliverCashExpense();
            else pendingCashExpense = true;
            return;
        }
        Uri data = intent.getData();
        if (data != null && "securolocal".equalsIgnoreCase(data.getScheme())) {
            String url = data.toString();
            if (pageReady) {
                deliverBankCallback(url);
            } else {
                pendingBankCallback = url;
            }
        }
    }

    private void deliverCashExpense() {
        runOnUiThread(() -> webView.evaluateJavascript("window.__openCashExpense && window.__openCashExpense();", null));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    private void deliverBankCallback(String url) {
        String js = "window.__bankCallback && window.__bankCallback(" + JSONObject.quote(url) + ");";
        runOnUiThread(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.evaluateJavascript("window.__onAppPause && window.__onAppPause();", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.evaluateJavascript("window.__onAppResume && window.__onAppResume();", null);
    }

    @Override
    protected void onDestroy() {
        stopCallbackServer();
        for (NativeWebSocket ws : wsSockets.values()) { try { ws.close(); } catch (Exception ignored) {} }
        wsSockets.clear();
        wsExecutor.shutdownNow();
        if (Build.VERSION.SDK_INT >= 34) {
            ScreenCaptureHelper.unregister(this, screenCaptureCallback);
        }
        io.shutdownNow();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        webView.evaluateJavascript(
                "(function(){try{return !!(window.__handleBack && window.__handleBack())}catch(e){return false}})()",
                value -> {
                    if (!"true".equals(value)) {
                        finish();
                    }
                });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == 1001) {
            if (filePathCallback != null) {
                Uri[] result = null;
                if (resultCode == RESULT_OK && data != null) {
                    if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                        result = new Uri[data.getClipData().getItemCount()];
                        for (int i = 0; i < result.length; i++) {
                            result[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        result = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(result);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private class LocalWebViewClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                return serveAsset(uri.getPath());
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null) return true;
            if (APP_HOST.equalsIgnoreCase(uri.getHost())) return false;
            String scheme = uri.getScheme();
            if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            pageReady = true;
            if (pendingBankCallback != null) {
                String cb = pendingBankCallback;
                pendingBankCallback = null;
                deliverBankCallback(cb);
            }
            if (pendingCashExpense) {
                pendingCashExpense = false;
                deliverCashExpense();
            }
        }
    }

    private WebResourceResponse serveAsset(String path) {
        String clean = path == null ? "" : path;
        while (clean.startsWith("/")) clean = clean.substring(1);
        if (clean.isEmpty()) clean = "index.html";
        if (clean.contains("..")) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
        String mime = "application/octet-stream";
        if (clean.endsWith(".html")) mime = "text/html";
        else if (clean.endsWith(".js")) mime = "application/javascript";
        else if (clean.endsWith(".css")) mime = "text/css";
        else if (clean.endsWith(".svg")) mime = "image/svg+xml";
        else if (clean.endsWith(".png")) mime = "image/png";
        else if (clean.endsWith(".json")) mime = "application/json";
        try {
            InputStream in = getAssets().open(clean);
            java.util.HashMap<String, String> headers = new java.util.HashMap<>();
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(mime, "utf-8", 200, "OK", headers, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private class FileChromeClient extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(null);
            }
            filePathCallback = callback;
            try {
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                if (params != null && params.getAcceptTypes() != null && params.getAcceptTypes().length > 0) {
                    String accepted = params.getAcceptTypes()[0];
                    if (accepted != null && !accepted.trim().isEmpty()) {
                        intent.setType(accepted.split(",")[0].trim());
                    }
                }
                startActivityForResult(Intent.createChooser(intent, "Elegir archivo"), 1001);
                return true;
            } catch (Exception e) {
                filePathCallback = null;
                return false;
            }
        }
    }

    private void jsWsEvent(String id, JSONObject ev) {
        String js = "window.__wsEvent && window.__wsEvent(" + JSONObject.quote(id) + "," + JSONObject.quote(ev.toString()) + ");";
        runOnUiThread(() -> webView.evaluateJavascript(js, null));
    }

    private void wsError(String id, String message) {
        try {
            JSONObject ev = new JSONObject();
            ev.put("type", "error");
            ev.put("message", message == null ? "Error WebSocket" : message);
            jsWsEvent(id, ev);
        } catch (Exception ignored) {
        }
    }

    private void jsResult(String cb, String json) {
        String js = "window.__bridgeResult && window.__bridgeResult(" + JSONObject.quote(cb) + "," + json + ");";
        runOnUiThread(() -> webView.evaluateJavascript(js, null));
    }

    private void jsBioError(String cb, String message) {
        try {
            JSONObject o = new JSONObject();
            o.put("error", message == null ? "Error biométrico" : message);
            jsResult(cb, o.toString());
        } catch (Exception ignored) {}
    }

    private class Bridge {
        @JavascriptInterface
        public void httpRequest(final String callbackId, final String method, final String urlString,
                                final String headersJson, final String bodyString) {
            io.execute(() -> {
                Exception lastError = null;
                for (int attempt = 0; attempt < 4; attempt++) {
                    HttpURLConnection conn = null;
                    try {
                        URL url = new URL(urlString);
                        String host = url.getHost();
                        if (!"https".equalsIgnoreCase(url.getProtocol())) {
                            throw new SecurityException("Solo HTTPS");
                        }
                        boolean allowed = "api.enablebanking.com".equalsIgnoreCase(host)
                                || "api.ipify.org".equalsIgnoreCase(host)
                                || "api.traderepublic.com".equalsIgnoreCase(host);
                        if (!allowed) {
                            throw new SecurityException("Host no permitido: " + host);
                        }
                        if ("api.traderepublic.com".equalsIgnoreCase(host)) {
                            java.util.Map<String, String> hdrs = new java.util.HashMap<>();
                            if (headersJson != null && !headersJson.isEmpty() && !"null".equals(headersJson)) {
                                JSONObject hobj = new JSONObject(headersJson);
                                Iterator<String> hit = hobj.keys();
                                while (hit.hasNext()) {
                                    String hk = hit.next();
                                    hdrs.put(hk, hobj.getString(hk));
                                }
                            }
                            try {
                                NativeHttps.Response r = NativeHttps.request(method, urlString, hdrs, bodyString, 20000, 45000);
                                JSONObject res = new JSONObject();
                                res.put("ok", r.status >= 200 && r.status < 300);
                                res.put("status", r.status);
                                res.put("body", r.body == null ? "" : r.body);
                                JSONArray ck = new JSONArray();
                                for (String sc : r.setCookies) ck.put(sc);
                                res.put("setCookies", ck);
                                jsResult(callbackId, res.toString());
                            } catch (Exception tre) {
                                JSONObject res = new JSONObject();
                                res.put("ok", false);
                                res.put("status", 0);
                                res.put("error", tre.getMessage() == null ? tre.getClass().getSimpleName() : tre.getMessage());
                                res.put("body", "");
                                jsResult(callbackId, res.toString());
                            }
                            return;
                        }
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setRequestMethod(method);
                        conn.setConnectTimeout(20000);
                        conn.setReadTimeout(45000);
                        conn.setInstanceFollowRedirects(false);
                        conn.setRequestProperty("Accept", "application/json");
                        if (headersJson != null && !headersJson.isEmpty() && !"null".equals(headersJson)) {
                            JSONObject headers = new JSONObject(headersJson);
                            Iterator<String> it = headers.keys();
                            while (it.hasNext()) {
                                String key = it.next();
                                String lower = key.toLowerCase();
                                if (lower.equals("host") || lower.equals("content-length")) continue;
                                conn.setRequestProperty(key, headers.getString(key));
                            }
                        }
                        if (bodyString != null && !"null".equals(bodyString) && !bodyString.isEmpty()
                                && !"GET".equalsIgnoreCase(method)) {
                            byte[] bytes = bodyString.getBytes(StandardCharsets.UTF_8);
                            conn.setDoOutput(true);
                            conn.setRequestProperty("Content-Type", "application/json");
                            conn.setFixedLengthStreamingMode(bytes.length);
                            try (OutputStream os = conn.getOutputStream()) {
                                os.write(bytes);
                            }
                        }
                        int status = conn.getResponseCode();
                        InputStream in = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                        String body = readAll(in);
                        JSONObject res = new JSONObject();
                        res.put("ok", status >= 200 && status < 300);
                        res.put("status", status);
                        res.put("body", body == null ? "" : body);
                        try {
                            JSONArray cookies = new JSONArray();
                            for (Map.Entry<String, java.util.List<String>> entry : conn.getHeaderFields().entrySet()) {
                                if (entry.getKey() != null && "Set-Cookie".equalsIgnoreCase(entry.getKey()) && entry.getValue() != null) {
                                    for (String v : entry.getValue()) cookies.put(v);
                                }
                            }
                            res.put("setCookies", cookies);
                        } catch (Exception ignored) {
                        }
                        jsResult(callbackId, res.toString());
                        return;
                    } catch (SecurityException se) {
                        lastError = se;
                        break;
                    } catch (Exception e) {
                        lastError = e;
                        boolean retryable = e instanceof java.net.UnknownHostException
                                || e instanceof java.net.ConnectException
                                || e instanceof java.net.SocketTimeoutException
                                || e instanceof java.net.NoRouteToHostException
                                || (e instanceof java.io.IOException && !(e instanceof java.net.MalformedURLException));
                        if (!retryable) break;
                        try { Thread.sleep(500L * (attempt + 1)); } catch (InterruptedException ignored) { break; }
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }
                try {
                    JSONObject res = new JSONObject();
                    res.put("ok", false);
                    res.put("status", 0);
                    res.put("error", lastError == null ? "Error de red" : (lastError.getMessage() == null ? lastError.getClass().getSimpleName() : lastError.getMessage()));
                    res.put("body", "");
                    jsResult(callbackId, res.toString());
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void openExternal(final String urlString) {
            runOnUiThread(() -> {
                try {
                    Uri uri = Uri.parse(urlString);
                    if (!"https".equalsIgnoreCase(uri.getScheme())) return;
                    Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void saveFile(final String callbackId, final String filename, final String mime,
                             final String base64Data) {
            io.execute(() -> {
                try {
                    byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                    String safeName = filename == null ? "securo-local" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
                    String where;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        android.content.ContentValues values = new android.content.ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                        values.put(MediaStore.Downloads.MIME_TYPE, mime == null ? "application/octet-stream" : mime);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, "Download/SecuroLocal");
                        values.put(MediaStore.Downloads.IS_PENDING, 1);
                        Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (uri == null) throw new Exception("No se pudo crear el archivo");
                        try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                            os.write(bytes);
                        }
                        values.clear();
                        values.put(MediaStore.Downloads.IS_PENDING, 0);
                        getContentResolver().update(uri, values, null, null);
                        where = "Descargas/SecuroLocal/" + safeName;
                    } else {
                        java.io.File dir = new java.io.File(getExternalFilesDir(null), "exports");
                        if (!dir.exists()) dir.mkdirs();
                        java.io.File out = new java.io.File(dir, safeName);
                        try (java.io.FileOutputStream fos = new java.io.FileOutputStream(out)) {
                            fos.write(bytes);
                        }
                        where = out.getAbsolutePath();
                    }
                    JSONObject res = new JSONObject();
                    res.put("ok", true);
                    res.put("path", where);
                    jsResult(callbackId, res.toString());
                } catch (Exception e) {
                    try {
                        JSONObject res = new JSONObject();
                        res.put("ok", false);
                        res.put("error", e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
                        jsResult(callbackId, res.toString());
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void takeScreenshot(final String callbackId) {
            runOnUiThread(() -> {
                try {
                    webView.invalidate();
                    new Handler(Looper.getMainLooper()).postDelayed(() -> captureWindow(callbackId), 60);
                } catch (Exception e) {
                    jsError(callbackId, e);
                }
            });
        }

        @JavascriptInterface
        public void openImage(final String uriString) {
            runOnUiThread(() -> {
                try {
                    Uri uri = Uri.parse(uriString);
                    Intent intent = new Intent(Intent.ACTION_VIEW);
                    intent.setDataAndType(uri, "image/*");
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void wsConnect(final String id, final String url, final String headersJson) {
            if (url == null || !url.startsWith("wss://api.traderepublic.com")) {
                wsError(id, "Host WebSocket no permitido");
                return;
            }
            wsExecutor.execute(() -> {
                try {
                    final Map<String, String> headers = new HashMap<>();
                    if (headersJson != null && !headersJson.isEmpty()) {
                        JSONObject obj = new JSONObject(headersJson);
                        java.util.Iterator<String> it = obj.keys();
                        while (it.hasNext()) {
                            String k = it.next();
                            headers.put(k, obj.getString(k));
                        }
                    }
                    NativeWebSocket sock = NativeWebSocket.connect(url, headers, new NativeWebSocket.Listener() {
                        @Override
                        public void onOpen() {
                            try {
                                JSONObject ev = new JSONObject();
                                ev.put("type", "open");
                                jsWsEvent(id, ev);
                            } catch (Exception ignored) {
                            }
                        }

                        @Override
                        public void onMessage(String message) {
                            try {
                                JSONObject ev = new JSONObject();
                                ev.put("type", "message");
                                ev.put("data", message);
                                jsWsEvent(id, ev);
                            } catch (Exception ignored) {
                            }
                        }

                        @Override
                        public void onError(String error) {
                            wsError(id, error);
                        }

                        @Override
                        public void onClose(int code, String reason) {
                            wsSockets.remove(id);
                            try {
                                JSONObject ev = new JSONObject();
                                ev.put("type", "close");
                                ev.put("code", code);
                                ev.put("reason", reason == null ? "" : reason);
                                jsWsEvent(id, ev);
                            } catch (Exception ignored) {
                            }
                        }
                    });
                    wsSockets.put(id, sock);
                    sock.start();
                } catch (Exception e) {
                    wsSockets.remove(id);
                    wsError(id, e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
                    try {
                        JSONObject ev = new JSONObject();
                        ev.put("type", "close");
                        ev.put("code", 1006);
                        ev.put("reason", "connect failed");
                        jsWsEvent(id, ev);
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void wsSend(final String id, final String text) {
            wsExecutor.execute(() -> {
                NativeWebSocket sock = wsSockets.get(id);
                if (sock == null) { wsError(id, "WebSocket no conectado"); return; }
                try {
                    sock.sendText(text == null ? "" : text);
                } catch (Exception e) {
                    wsError(id, e.getMessage() == null ? "Error enviando WebSocket" : e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public void wsClose(final String id) {
            wsExecutor.execute(() -> {
                NativeWebSocket sock = wsSockets.remove(id);
                if (sock != null) { try { sock.close(); } catch (Exception ignored) {} }
            });
        }

        @JavascriptInterface
        public void copyText(final String text) {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Securo Local", text == null ? "" : text));
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void setCookiesForUrl(final String url, final String cookieHeader) {
            try {
                CookieManager cm = CookieManager.getInstance();
                cm.setAcceptCookie(true);
                if (cookieHeader != null && !cookieHeader.isEmpty()) {
                    for (String part : cookieHeader.split(";")) {
                        String c = part.trim();
                        if (!c.isEmpty()) cm.setCookie(url, c);
                    }
                }
                cm.flush();
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void updateDailyWidget(final String valueText, final String hasBudget) {
            try {
                getSharedPreferences(DailyWidgetProvider.PREFS, MODE_PRIVATE).edit()
                        .putString(DailyWidgetProvider.KEY_VALUE, valueText == null ? "—" : valueText)
                        .putString(DailyWidgetProvider.KEY_HAS, hasBudget == null ? "0" : hasBudget)
                        .apply();
                runOnUiThread(() -> DailyWidgetProvider.updateAll(MainActivity.this));
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String startCallbackServer() {
            if (callbackRunning) return "OK:" + CALLBACK_PORT;
            callbackCaptured = "";
            try {
                KeyStore ks = KeyStore.getInstance("PKCS12");
                try (InputStream in = getAssets().open("callback.p12")) {
                    ks.load(in, KEYSTORE_PASSWORD.toCharArray());
                }
                KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
                kmf.init(ks, KEYSTORE_PASSWORD.toCharArray());
                SSLContext ctx = SSLContext.getInstance("TLS");
                ctx.init(kmf.getKeyManagers(), null, null);
                SSLServerSocket server = (SSLServerSocket) ctx.getServerSocketFactory().createServerSocket();
                server.setReuseAddress(true);
                server.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), CALLBACK_PORT));
                callbackSocket = server;
                callbackRunning = true;
                callbackThread = new Thread(() -> acceptLoop(server), "callback-server");
                callbackThread.setDaemon(true);
                callbackThread.start();
                return "OK:" + CALLBACK_PORT;
            } catch (Exception e) {
                callbackRunning = false;
                return "ERR:" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
            }
        }

        @JavascriptInterface
        public void stopCallbackServer() {
            MainActivity.this.stopCallbackServer();
        }

        @JavascriptInterface
        public String getCapturedCallback() {
            String c = callbackCaptured;
            callbackCaptured = "";
            return c;
        }

        @JavascriptInterface
        public String biometricStatus() {
            if (Build.VERSION.SDK_INT < 28) return "{\"available\":false,\"enabled\":false}";
            try {
                return BiometricAuth.statusJson(MainActivity.this);
            } catch (Throwable t) {
                return "{\"available\":false,\"enabled\":false}";
            }
        }

        @JavascriptInterface
        public void biometricDisable() {
            if (Build.VERSION.SDK_INT < 28) return;
            try { BiometricAuth.disable(MainActivity.this); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void biometricEnroll(final String callbackId, final String pin, final String title,
                                    final String subtitle, final String negative) {
            if (Build.VERSION.SDK_INT < 28) {
                jsBioError(callbackId, "La biometría no está disponible en este dispositivo");
                return;
            }
            runOnUiThread(() -> {
                try {
                    BiometricAuth.enroll(MainActivity.this, pin, title, subtitle, negative,
                            result -> jsResult(callbackId, result.toString()));
                } catch (Throwable t) {
                    jsBioError(callbackId, "No se pudo activar el acceso biométrico");
                }
            });
        }

        @JavascriptInterface
        public void biometricUnlock(final String callbackId, final String title,
                                    final String subtitle, final String negative) {
            if (Build.VERSION.SDK_INT < 28) {
                jsBioError(callbackId, "La biometría no está disponible en este dispositivo");
                return;
            }
            runOnUiThread(() -> {
                try {
                    BiometricAuth.unlock(MainActivity.this, title, subtitle, negative,
                            result -> jsResult(callbackId, result.toString()));
                } catch (Throwable t) {
                    jsBioError(callbackId, "No se pudo iniciar la comprobación biométrica");
                }
            });
        }

        @JavascriptInterface
        public void setStatusBarTheme(final boolean dark) {
            runOnUiThread(() -> {
                try {
                    getSharedPreferences(WidgetTheme.PREFS, MODE_PRIVATE).edit()
                            .putBoolean(WidgetTheme.KEY_DARK, dark).apply();
                    DailyWidgetProvider.updateAll(MainActivity.this);
                    CashWidgetProvider.updateAll(MainActivity.this);
                    android.view.Window window = getWindow();
                    int bg = dark ? 0xFF080808 : 0xFFFBFCFB;
                    window.setStatusBarColor(bg);
                    window.setNavigationBarColor(bg);
                    if (Build.VERSION.SDK_INT >= 30) {
                        android.view.WindowInsetsController c = window.getInsetsController();
                        if (c != null) {
                            int mask = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                            c.setSystemBarsAppearance(dark ? 0 : mask, mask);
                        }
                    } else {
                        android.view.View decor = window.getDecorView();
                        int flags = decor.getSystemUiVisibility();
                        int light = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            light |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                        }
                        if (dark) flags &= ~light;
                        else flags |= light;
                        decor.setSystemUiVisibility(flags);
                    }
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public String getAppInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("version", getPackageManager().getPackageInfo(getPackageName(), 0).versionName);
                o.put("sdk", Build.VERSION.SDK_INT);
                o.put("device", Build.MANUFACTURER + " " + Build.MODEL);
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }
    }

    private void acceptLoop(SSLServerSocket server) {
        while (callbackRunning) {
            try {
                Socket client = server.accept();
                try (Socket c = client) {
                    c.setSoTimeout(4000);
                    InputStream in = c.getInputStream();
                    ByteArrayOutputStream head = new ByteArrayOutputStream();
                    int prev = -1, b, count = 0;
                    while ((b = in.read()) != -1 && count < 16384) {
                        head.write(b);
                        count++;
                        if (b == '\n' && prev == '\n') break;
                        if (b == '\n' && prev == '\r') {
                            // check for \r\n\r\n handled below by peeking next
                        }
                        prev = b;
                        String hs = head.toString("UTF-8");
                        if (hs.endsWith("\r\n\r\n")) break;
                    }
                    String requestHead = head.toString("UTF-8");
                    String firstLine = requestHead.split("\r\n")[0];
                    String[] parts = firstLine.split(" ");
                    String target = parts.length > 1 ? parts[1] : "/";
                    String capture = "";
                    if (target.startsWith("/callback")) {
                        capture = "https://" + CALLBACK_HOST + ":" + CALLBACK_PORT + target;
                        callbackCaptured = capture;
                    }
                    String html = "<!doctype html><html><head><meta charset='utf-8'>"
                            + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                            + "<title>Securo Local</title><style>body{font-family:system-ui,sans-serif;background:#0b1220;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}div{max-width:420px}a{display:inline-block;margin-top:16px;padding:12px 20px;border-radius:12px;background:#10b981;color:#04120d;text-decoration:none;font-weight:700}</style></head><body><div><h1>Autorización recibida</h1>"
                            + (capture.isEmpty() ? "<p>No se recibió ningún código.</p>" : "<p>Ya puedes volver a Securo Local.</p><a href='securolocal://callback" + escapeHtml(target.substring(target.indexOf('?') >= 0 ? target.indexOf('?') : target.length())) + "'>Volver a la app</a><script>setTimeout(function(){location.href='securolocal://callback" + escapeJs(target.substring(target.indexOf('?') >= 0 ? target.indexOf('?') : target.length())) + "'},300);</script>")
                            + "</div></body></html>";
                    byte[] body = html.getBytes(StandardCharsets.UTF_8);
                    String resp = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + body.length
                            + "\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n";
                    OutputStream out = c.getOutputStream();
                    out.write(resp.getBytes(StandardCharsets.UTF_8));
                    out.write(body);
                    out.flush();
                }
            } catch (Exception e) {
                if (!callbackRunning) break;
            }
        }
    }

    private static String escapeHtml(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("'", "&#39;").replace("\"", "&quot;");
    }

    private static String escapeJs(String s) {
        return s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "").replace("\r", "");
    }

    private void stopCallbackServer() {
        callbackRunning = false;
        try {
            if (callbackSocket != null) callbackSocket.close();
        } catch (Exception ignored) {
        }
        callbackSocket = null;
    }

    private void jsError(String callbackId, Exception e) {
        try {
            JSONObject res = new JSONObject();
            res.put("ok", false);
            res.put("error", e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
            jsResult(callbackId, res.toString());
        } catch (Exception ignored) {
        }
    }

    private void captureWindow(final String callbackId) {
        try {
            final android.view.View decor = getWindow().getDecorView();
            final int width = decor.getWidth();
            final int height = decor.getHeight();
            if (width <= 0 || height <= 0) throw new Exception("La ventana no está lista");
            final Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
            try {
                PixelCopy.request(getWindow(), bitmap, copyResult -> {
                    if (copyResult == PixelCopy.SUCCESS) {
                        saveScreenshotBitmap(bitmap, callbackId);
                    } else {
                        // Respaldo: dibujar la vista en un bitmap.
                        try {
                            Bitmap fallback = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
                            Canvas canvas = new Canvas(fallback);
                            decor.draw(canvas);
                            saveScreenshotBitmap(fallback, callbackId);
                        } catch (Exception e) {
                            jsError(callbackId, e);
                        }
                    }
                }, new Handler(Looper.getMainLooper()));
            } catch (Exception e) {
                jsError(callbackId, e);
            }
        } catch (Exception e) {
            jsError(callbackId, e);
        }
    }

    private void saveScreenshotBitmap(final Bitmap bitmap, final String callbackId) {
        io.execute(() -> {
            try {
                String name = "SecuroLocal_" + new java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(new java.util.Date()) + ".png";
                java.io.ByteArrayOutputStream png = new java.io.ByteArrayOutputStream();
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, png);
                byte[] bytes = png.toByteArray();
                String where;
                String uriString = "";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/SecuroLocal");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);
                    Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new Exception("No se pudo crear la imagen");
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        os.write(bytes);
                    }
                    values.clear();
                    values.put(MediaStore.Images.Media.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                    where = "Pictures/SecuroLocal/" + name;
                    uriString = uri.toString();
                } else {
                    java.io.File dir = new java.io.File(getExternalFilesDir(Environment.DIRECTORY_PICTURES), "SecuroLocal");
                    if (!dir.exists()) dir.mkdirs();
                    java.io.File out = new java.io.File(dir, name);
                    try (java.io.FileOutputStream fos = new java.io.FileOutputStream(out)) {
                        fos.write(bytes);
                    }
                    where = out.getAbsolutePath();
                    uriString = Uri.fromFile(out).toString();
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Captura guardada en la galería", Toast.LENGTH_SHORT).show());
                JSONObject res = new JSONObject();
                res.put("ok", true);
                res.put("path", where);
                res.put("uri", uriString);
                jsResult(callbackId, res.toString());
            } catch (Exception e) {
                jsError(callbackId, e);
            }
        });
    }

    private static String readAll(InputStream in) throws Exception {
        if (in == null) return "";
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        return out.toString("UTF-8");
    }
}
