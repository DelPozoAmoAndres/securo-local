package com.securolocal.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SNIHostName;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLPeerUnverifiedException;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** HTTPS y resolución DNS con caché + fallback DoH para Trade Republic. */
class NativeHttps {
    static class Response {
        int status;
        String body;
        List<String> setCookies = new ArrayList<>();
    }

    private static volatile String cachedIp = null;
    private static volatile long cachedAt = 0L;

    static synchronized String resolve(String host) throws Exception {
        try {
            InetAddress[] addrs = InetAddress.getAllByName(host);
            if (addrs != null && addrs.length > 0) {
                cachedIp = addrs[0].getHostAddress();
                cachedAt = System.currentTimeMillis();
                return cachedIp;
            }
        } catch (Exception ignored) {
        }
        if (cachedIp != null && System.currentTimeMillis() - cachedAt < 10 * 60 * 1000L) {
            return cachedIp;
        }
        String ip = resolveDoh(host);
        if (ip != null) {
            cachedIp = ip;
            cachedAt = System.currentTimeMillis();
            return ip;
        }
        throw new java.net.UnknownHostException("No se pudo resolver " + host + " (DNS y DoH fallaron)");
    }

    private static String resolveDoh(String host) {
        String[] endpoints = {
                "https://1.1.1.1/dns-query?name=" + host + "&type=A",
                "https://8.8.8.8/resolve?name=" + host + "&type=A"
        };
        for (String endpoint : endpoints) {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(endpoint);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("Accept", "application/dns-json");
                conn.setRequestProperty("User-Agent", "SecuroLocal/1.0");
                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) continue;
                InputStream in = conn.getInputStream();
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                JSONObject obj = new JSONObject(out.toString("UTF-8"));
                JSONArray answers = obj.optJSONArray("Answer");
                if (answers == null) continue;
                for (int i = 0; i < answers.length(); i++) {
                    JSONObject a = answers.optJSONObject(i);
                    if (a == null) continue;
                    int type = a.optInt("type", 0);
                    String data = a.optString("data", "");
                    if (type == 1 && data.matches("\\d{1,3}(\\.\\d{1,3}){3}")) return data;
                }
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return null;
    }

    static SSLSocket openTls(String host, int port, int timeout) throws Exception {
        String ip = resolve(host);
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        SSLSocket s = (SSLSocket) factory.createSocket();
        s.connect(new InetSocketAddress(ip, port), timeout);
        SSLParameters params = s.getSSLParameters();
        params.setServerNames(Collections.singletonList(new SNIHostName(host)));
        s.setSSLParameters(params);
        s.setSoTimeout(Math.max(timeout, 1000));
        s.startHandshake();
        if (!HttpsURLConnection.getDefaultHostnameVerifier().verify(host, s.getSession())) {
            try { s.close(); } catch (Exception ignored) {}
            throw new SSLPeerUnverifiedException("Certificado TLS no válido para " + host);
        }
        return s;
    }

    private static String readLine(InputStream in) throws Exception {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int b, count = 0;
        while ((b = in.read()) != -1 && count < 65536) {
            count++;
            if (b == '\n') {
                byte[] bytes = buf.toByteArray();
                int len = bytes.length;
                if (len > 0 && bytes[len - 1] == '\r') len--;
                return new String(bytes, 0, len, StandardCharsets.UTF_8);
            }
            buf.write(b);
        }
        return buf.size() > 0 ? buf.toString("UTF-8") : null;
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        return out.toByteArray();
    }

    private static byte[] decodeChunked(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        while (true) {
            String sizeLine = readLine(in);
            if (sizeLine == null) break;
            int semi = sizeLine.indexOf(';');
            if (semi >= 0) sizeLine = sizeLine.substring(0, semi);
            sizeLine = sizeLine.trim();
            if (sizeLine.isEmpty()) continue;
            int size = Integer.parseInt(sizeLine, 16);
            if (size == 0) break;
            byte[] chunk = new byte[size];
            int off = 0;
            while (off < size) {
                int n = in.read(chunk, off, size - off);
                if (n == -1) break;
                off += n;
            }
            out.write(chunk, 0, off);
            readLine(in); // CRLF tras el chunk
        }
        return out.toByteArray();
    }

    static Response request(String method, String urlString, Map<String, String> headers, String body,
                            int connectTimeout, int readTimeout) throws Exception {
        URI uri = URI.create(urlString);
        String host = uri.getHost();
        if (host == null) throw new Exception("URL no válida");
        int port = uri.getPort() > 0 ? uri.getPort() : 443;
        String path = uri.getRawPath();
        if (path == null || path.isEmpty()) path = "/";
        if (uri.getRawQuery() != null) path += "?" + uri.getRawQuery();
        SSLSocket socket = openTls(host, port, connectTimeout);
        try {
            socket.setSoTimeout(readTimeout);
            OutputStream out = socket.getOutputStream();
            InputStream in = socket.getInputStream();
            StringBuilder req = new StringBuilder();
            req.append(method).append(" ").append(path).append(" HTTP/1.1\r\n");
            req.append("Host: ").append(host).append("\r\n");
            req.append("Connection: close\r\n");
            req.append("Accept: application/json\r\n");
            boolean hasContentType = false;
            if (headers != null) {
                for (Map.Entry<String, String> e : headers.entrySet()) {
                    String k = e.getKey();
                    if (k == null || e.getValue() == null) continue;
                    String lower = k.toLowerCase();
                    if (lower.equals("host") || lower.equals("connection") || lower.equals("content-length")
                            || lower.equals("accept-encoding")) continue;
                    if (lower.equals("content-type")) hasContentType = true;
                    req.append(k).append(": ").append(e.getValue().replace("\r", "").replace("\n", "")).append("\r\n");
                }
            }
            byte[] bodyBytes = null;
            if (body != null && !body.isEmpty() && !"GET".equalsIgnoreCase(method) && !"HEAD".equalsIgnoreCase(method)) {
                bodyBytes = body.getBytes(StandardCharsets.UTF_8);
                if (!hasContentType) req.append("Content-Type: application/json\r\n");
                req.append("Content-Length: ").append(bodyBytes.length).append("\r\n");
            }
            req.append("\r\n");
            out.write(req.toString().getBytes(StandardCharsets.UTF_8));
            if (bodyBytes != null) out.write(bodyBytes);
            out.flush();

            String statusLine = readLine(in);
            if (statusLine == null) throw new Exception("Respuesta vacía de " + host);
            String[] parts = statusLine.split(" ");
            int status = parts.length > 1 ? Integer.parseInt(parts[1]) : 0;
            boolean chunked = false;
            Response res = new Response();
            res.status = status;
            String line;
            int guard = 0;
            while ((line = readLine(in)) != null && !line.isEmpty() && guard++ < 200) {
                int idx = line.indexOf(':');
                if (idx <= 0) continue;
                String key = line.substring(0, idx).trim();
                String value = line.substring(idx + 1).trim();
                if (key.equalsIgnoreCase("Set-Cookie")) res.setCookies.add(value);
                else if (key.equalsIgnoreCase("Transfer-Encoding") && value.toLowerCase().contains("chunked")) chunked = true;
            }
            byte[] bodyResp = chunked ? decodeChunked(in) : readAll(in);
            res.body = new String(bodyResp, StandardCharsets.UTF_8);
            return res;
        } finally {
            try { socket.close(); } catch (Exception ignored) {}
        }
    }
}
