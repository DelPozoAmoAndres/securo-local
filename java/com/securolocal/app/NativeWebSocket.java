package com.securolocal.app;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Map;

import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** Cliente WebSocket mínimo sobre TLS para hablar con Trade Republic con cabeceras propias. */
class NativeWebSocket {
    interface Listener {
        void onOpen();
        void onMessage(String message);
        void onError(String error);
        void onClose(int code, String reason);
    }

    private final SSLSocket socket;
    private final InputStream in;
    private final OutputStream out;
    private final Listener listener;
    private final Object writeLock = new Object();
    private volatile boolean closed = false;
    private final SecureRandom random = new SecureRandom();

    static NativeWebSocket connect(String url, Map<String, String> headers, Listener listener) throws Exception {
        URI uri = URI.create(url);
        String host = uri.getHost();
        if (host == null) throw new Exception("URL WebSocket no válida");
        int port = uri.getPort() > 0 ? uri.getPort() : 443;
        String path = uri.getRawPath();
        if (path == null || path.isEmpty()) path = "/";
        if (uri.getRawQuery() != null) path += "?" + uri.getRawQuery();
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        SSLSocket s = (SSLSocket) factory.createSocket();
        s.connect(new InetSocketAddress(host, port), 15000);
        s.setSoTimeout(0);
        s.startHandshake();
        byte[] keyBytes = new byte[16];
        new SecureRandom().nextBytes(keyBytes);
        String key = android.util.Base64.encodeToString(keyBytes, android.util.Base64.NO_WRAP);
        StringBuilder req = new StringBuilder();
        req.append("GET ").append(path).append(" HTTP/1.1\r\n");
        req.append("Host: ").append(host).append("\r\n");
        req.append("Upgrade: websocket\r\n");
        req.append("Connection: Upgrade\r\n");
        req.append("Sec-WebSocket-Key: ").append(key).append("\r\n");
        req.append("Sec-WebSocket-Version: 13\r\n");
        if (headers != null) {
            for (Map.Entry<String, String> e : headers.entrySet()) {
                String k = e.getKey();
                if (k == null || e.getValue() == null) continue;
                String lower = k.toLowerCase();
                if (lower.equals("host") || lower.equals("upgrade") || lower.equals("connection")
                        || lower.startsWith("sec-websocket-") || lower.equals("content-length")) continue;
                req.append(k).append(": ").append(e.getValue().replace("\r", "").replace("\n", "")).append("\r\n");
            }
        }
        req.append("\r\n");
        InputStream in = s.getInputStream();
        OutputStream out = s.getOutputStream();
        out.write(req.toString().getBytes(StandardCharsets.UTF_8));
        out.flush();
        String statusLine = readLine(in);
        if (statusLine == null || !statusLine.contains(" 101")) {
            throw new Exception("WebSocket rechazado: " + (statusLine == null ? "sin respuesta" : statusLine));
        }
        String line;
        int guard = 0;
        while ((line = readLine(in)) != null && !line.isEmpty() && guard++ < 200) {
            // cabeceras de respuesta
        }
        if (line == null) throw new Exception("WebSocket cerrado durante el handshake");
        return new NativeWebSocket(s, in, out, listener);
    }

    void start() {
        Thread t = new Thread(this::readLoop, "native-ws");
        t.setDaemon(true);
        t.start();
    }

    private NativeWebSocket(SSLSocket socket, InputStream in, OutputStream out, Listener listener) {
        this.socket = socket;
        this.in = in;
        this.out = out;
        this.listener = listener;
    }

    private static String readLine(InputStream in) throws Exception {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int prev = -1, b, count = 0;
        while ((b = in.read()) != -1 && count < 65536) {
            count++;
            if (b == '\n') {
                byte[] bytes = buf.toByteArray();
                int len = bytes.length;
                if (len > 0 && bytes[len - 1] == '\r') len--;
                return new String(bytes, 0, len, StandardCharsets.UTF_8);
            }
            buf.write(b);
            prev = b;
        }
        return buf.size() > 0 ? buf.toString("UTF-8") : null;
    }

    void sendText(String text) throws Exception {
        sendFrame(0x1, text.getBytes(StandardCharsets.UTF_8));
    }

    private void sendFrame(int opcode, byte[] payload) throws Exception {
        synchronized (writeLock) {
            if (closed) throw new Exception("WebSocket cerrado");
            ByteArrayOutputStream frame = new ByteArrayOutputStream();
            frame.write(0x80 | (opcode & 0x0f));
            int len = payload.length;
            if (len < 126) {
                frame.write(0x80 | len);
            } else if (len <= 0xffff) {
                frame.write(0x80 | 126);
                frame.write((len >> 8) & 0xff);
                frame.write(len & 0xff);
            } else {
                frame.write(0x80 | 127);
                long l = len;
                for (int i = 7; i >= 0; i--) frame.write((int) ((l >> (8 * i)) & 0xff));
            }
            byte[] mask = new byte[4];
            random.nextBytes(mask);
            frame.write(mask);
            for (int i = 0; i < payload.length; i++) {
                frame.write(payload[i] ^ mask[i & 3]);
            }
            out.write(frame.toByteArray());
            out.flush();
        }
    }

    void close() {
        if (closed) return;
        closed = true;
        try { sendCloseQuietly(); } catch (Exception ignored) {}
        try { socket.close(); } catch (Exception ignored) {}
    }

    private void sendCloseQuietly() throws Exception {
        synchronized (writeLock) {
            byte[] payload = new byte[]{0x03, (byte) 0xe8};
            ByteArrayOutputStream frame = new ByteArrayOutputStream();
            frame.write(0x88);
            frame.write(0x80 | payload.length);
            byte[] mask = new byte[4];
            random.nextBytes(mask);
            frame.write(mask);
            for (int i = 0; i < payload.length; i++) frame.write(payload[i] ^ mask[i & 3]);
            out.write(frame.toByteArray());
            out.flush();
        }
    }

    private void readLoop() {
        try {
            if (listener != null) listener.onOpen();
            ByteArrayOutputStream fragments = null;
            int fragmentOpcode = 0;
            while (!closed) {
                int b1 = in.read();
                if (b1 == -1) break;
                int b2 = in.read();
                if (b2 == -1) break;
                boolean fin = (b1 & 0x80) != 0;
                int opcode = b1 & 0x0f;
                boolean masked = (b2 & 0x80) != 0;
                long len = b2 & 0x7f;
                if (len == 126) {
                    len = ((long) in.read() << 8) | in.read();
                } else if (len == 127) {
                    len = 0;
                    for (int i = 0; i < 8; i++) len = (len << 8) | in.read();
                }
                if (len < 0 || len > 8 * 1024 * 1024) throw new Exception("Frame WebSocket demasiado grande");
                byte[] mask = null;
                if (masked) {
                    mask = new byte[4];
                    readFully(mask);
                }
                byte[] payload = new byte[(int) len];
                readFully(payload);
                if (masked) {
                    for (int i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
                }
                if (opcode == 0x9) { // ping
                    try { sendFrame(0xA, payload); } catch (Exception ignored) {}
                } else if (opcode == 0xA) { // pong
                    // ignorar
                } else if (opcode == 0x8) { // close
                    int code = 1000;
                    String reason = "";
                    if (payload.length >= 2) {
                        code = ((payload[0] & 0xff) << 8) | (payload[1] & 0xff);
                        if (payload.length > 2) reason = new String(payload, 2, payload.length - 2, StandardCharsets.UTF_8);
                    }
                    closed = true;
                    if (listener != null) listener.onClose(code, reason);
                    try { socket.close(); } catch (Exception ignored) {}
                    return;
                } else if (opcode == 0x1 || opcode == 0x2) {
                    if (fin) {
                        if (listener != null) listener.onMessage(new String(payload, StandardCharsets.UTF_8));
                    } else {
                        fragments = new ByteArrayOutputStream();
                        fragmentOpcode = opcode;
                        fragments.write(payload);
                    }
                } else if (opcode == 0x0 && fragments != null) {
                    fragments.write(payload);
                    if (fin) {
                        if (listener != null) listener.onMessage(new String(fragments.toByteArray(), StandardCharsets.UTF_8));
                        fragments = null;
                        fragmentOpcode = 0;
                    }
                }
            }
            if (!closed) {
                closed = true;
                if (listener != null) listener.onClose(1006, "conexión cerrada");
            }
        } catch (Exception e) {
            if (!closed) {
                closed = true;
                if (listener != null) {
                    listener.onError(e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
                    listener.onClose(1006, "error");
                }
            }
        }
    }

    private void readFully(byte[] buf) throws Exception {
        int off = 0;
        while (off < buf.length) {
            int n = in.read(buf, off, buf.length - off);
            if (n == -1) throw new Exception("Conexión cerrada");
            off += n;
        }
    }
}
