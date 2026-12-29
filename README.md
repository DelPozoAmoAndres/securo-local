<p align="center">
  <img src="docs/banner.svg" alt="Securo Local" width="100%">
</p>

<p align="center">
  <a href="https://github.com/DelPozoAmoAndres/securo-local/releases"><img alt="Android 8+" src="https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=for-the-badge&logo=android&logoColor=white"></a>
  <img alt="Versión" src="https://img.shields.io/badge/versi%C3%B3n-1.2.0-0f9d7a?style=for-the-badge">
  <img alt="Local-first" src="https://img.shields.io/badge/local--first-sin%20servidor-0b3d2e?style=for-the-badge">
  <img alt="Licencia" src="https://img.shields.io/badge/licencia-AGPL--3.0-blue?style=for-the-badge">
</p>

<p align="center">
  <b>Gestor de finanzas personales todo-en-uno para Android.</b><br>
  El backend vive dentro de la APK, los datos se cifran en tu móvil y puedes conectar tus bancos europeos por Open Banking (PSD2) cuando tú quieras.
</p>

<p align="center">
  <a href="#-qué-hace"><b>Qué hace</b></a> ·
  <a href="#-cómo-se-instala"><b>Instalación</b></a> ·
  <a href="#-conectar-bancos-enable-banking"><b>Bancos</b></a> ·
  <a href="#-seguridad"><b>Seguridad</b></a> ·
  <a href="#-compilar"><b>Compilar</b></a>
</p>

<p align="center">
  <img src="docs/preview.svg" alt="Vista previa de Securo Local" width="100%">
</p>

---

## ✨ Qué hace

<table>
<tr>
<td valign="top" width="50%">

### 🔐 Privacidad primero
- **Sin servidor, sin cuentas, sin nube.** Todo corre en tu móvil.
- Bóveda cifrada con **AES-256-GCM** y clave derivada de tu PIN con **PBKDF2-SHA256** (250.000 iteraciones).
- PIN de 6 dígitos, bloqueo automático tras 2 minutos en segundo plano.
- Sin publicidad, sin analítica, sin telemetría.
- Copias de seguridad **cifradas** (`.securobak`) y exportación CSV.

### 💸 Finanzas del día a día
- Cuentas corrientes, ahorro, tarjetas, efectivo e inversión.
- Gastos, ingresos y **traspasos** entre cuentas.
- Categorías editables y reglas automáticas de categorización.
- Presupuestos mensuales por categoría con avisos.
- Metas de ahorro con progreso y cálculo mensual.
- Movimientos recurrentes automáticos.
- Importación de **CSV, OFX y QFX** (sin duplicados).

</td>
<td valign="top" width="50%">

### 🏦 Bancos europeos (Enable Banking)
- Sincronización **PSD2 solo lectura** con bancos de España y Europa.
- Autorización en el navegador del banco; consentimiento con el límite real de cada banco (90–180 días).
- Importa cuentas, saldos y movimientos, los deduplica y los categoriza solo.
- Respeta el límite de validez de cada banco (p. ej. 90 días en Trade Republic) y caduca la conexión cuando toca.
- Extrae el **remitente del Bizum** desde la contraparte o el concepto.
- Detección automática de traspasos internos y **grupos de movimientos asociados** desplegables.

### 🌾 Presupuesto diario estilo Buckwheat
- Presupuesto total para un periodo (mes, viaje, unos días).
- Calcula automáticamente **cuánto puedes gastar hoy**.
- Reparte el sobrante entre los días restantes o lo acumula en el día de hoy.
- Analítica por día, media, día máximo y categorías.

### 🧮 Calculadoras y widget
- **Calculadora de hipoteca**: cuota, intereses, entrada, gastos y dinero inicial.
- **Calculadora de ahorro**: tiempo hasta la meta, interés compuesto y aportación necesaria.
- **Widget 1×1** «Securo · Gasto en efectivo» para apuntar un gasto en efectivo desde el escritorio.
- Capturas de pantalla permitidas con aviso tipo toast (detección nativa en Android 14+).

</td>
</tr>
</table>

### 🧾 Reembolsos y traspasos, bien hechos

- **Un Bizum de 14 € para Alimentación** puede marcarse con la categoría *Alimentación*: resta del gasto de esa categoría, del total de gastos del mes y del presupuesto. Se muestra como **Reembolso**.
- **Traspasos internos**: si al sincronizar aparecen un gasto y un ingreso del mismo importe en cuentas distintas con concepto parecido, se fusionan en una sola entrada **Traspaso**, sin `+`/`−`.
- **Grupos de traspasos**: al crear o editar un movimiento y elegir *Traspaso → Varios asociados*, puedes agrupar 2 o más movimientos (p. ej. un ingreso de 80 €, una transferencia entre cuentas y el gasto de 79,99 €). Se ven como una sola entrada desplegable y cada cuenta conserva su saldo real.

---

## 📱 Cómo se instala

1. Descarga la última APK desde **[Releases](https://github.com/DelPozoAmoAndres/securo-local/releases)** o compílala tú mismo (ver [Compilar](#-compilar)).
2. En Android, permite instalar apps de fuentes desconocidas para tu navegador/gestor de archivos.
3. Abre la APK e instálala. Requiere **Android 8.0 o superior**.
4. Al abrirla por primera vez, crea tu **PIN de 6 dígitos**. No se puede recuperar: si lo olvidas necesitarás una copia de seguridad.

> La app está firmada con una clave propia. Las actualizaciones futuras deben firmarse con la misma clave para instalarse encima (el `build.sh` genera una si no existe).

---

## 🏦 Conectar bancos (Enable Banking)

La sincronización bancaria es **opcional** y usa tu propia aplicación de [Enable Banking](https://enablebanking.com) (gratuita para uso personal en modo restringido). No hay credenciales compartidas ni servidores intermedios.

1. Crea una cuenta en [enablebanking.com](https://enablebanking.com/sign-in/) y una aplicación en modo **Production**.
2. Configura como URL de retorno permitida exactamente:

   ```text
   https://localhost:8443/callback
   ```

3. Descarga el archivo **`.pem`** de clave privada (solo se muestra una vez) y copia el **Application ID**.
4. En modo restringido, vincula tus cuentas desde el panel de Enable Banking.
5. En la app: **Ajustes → Banco → Configurar Enable Banking**. Pega el Application ID y el contenido del `.pem` y pulsa **Probar conexión**.
6. **Conectar banco** → elige país e historial → selecciona tu banco → autoriza en el navegador.
7. Al volver a `https://localhost:8443/callback`, la app levanta un servidor TLS local **solo durante la autorización** en `127.0.0.1:8443`. Acepta el aviso de certificado («Avanzado → Continuar») o pega la URL de retorno a mano en el campo de la app.

### Notas sobre la sincronización

- Primera sync: intenta el historial más largo disponible (hasta 2 años); si el banco lo rechaza, reintenta con 90 días.
- Sincronizaciones siguientes: desde 7 días antes de la última + hasta hoy.
- Los movimientos pendientes/cancelados no se importan; se deduplican por referencia, importe, fechas y concepto.
- El saldo de cada cuenta se toma del banco y se ajusta el saldo inicial para que los cálculos coincidan.
- Algunos bancos exigen cabeceras PSU (`Psu-Ip-Address`, `Psu-User-Agent`); si es el caso, la app consulta tu IP pública a `api.ipify.org` solo en ese momento.
- **Trade Republic**: su API PSD2 a través de Enable Banking devuelve solo fecha, importe y dirección, sin concepto ni comercio. Por eso sus movimientos aparecen como «Movimiento bancario»; puedes renombrarlos a mano en la app. No es un fallo de la app.
- Solo conexiones salientes a `api.enablebanking.com` (y `api.ipify.org` si el banco lo exige). No hay servidor entrante permanente.

---

## 🔐 Seguridad

| Medida | Detalle |
| --- | --- |
| Cifrado en reposo | AES-256-GCM; clave derivada del PIN con PBKDF2-SHA256 (250.000 iteraciones) |
| Almacenamiento | `localStorage` del WebView, dentro del directorio privado de la app |
| Bloqueo | PIN de 6 dígitos + bloqueo automático tras 2 min en segundo plano |
| Copias de Android | Desactivadas (`allowBackup=false`, reglas de extracción vacías) |
| Red | Sin tráfico en claro (`usesCleartextTraffic=false`); solo HTTPS a los hosts permitidos |
| Contenido | Todo se sirve desde los assets de la APK; nada de CDNs ni recursos remotos |
| Capturas | Permitidas; toast al hacer una captura (detección nativa en Android 14+) |
| Permisos | `INTERNET`, `DETECT_SCREEN_CAPTURE` |

**Límites honestos:** no es una auditoría de seguridad. Un móvil con root, malware con accesibilidad o alguien que conozca tu PIN puede acceder mientras está desbloqueado. Con la banca conectada, Enable Banking y tu banco ven las peticiones de sincronización, como en cualquier Open Banking. Si olvidas el PIN, la bóveda no se puede recuperar sin una copia de seguridad.

---

## 🛠️ Compilar

Requisitos: JDK 17, Android SDK con `platforms;android-35` y `build-tools;35.0.0`, `openssl`, `keytool`, `aapt2`, `d8`, `apksigner`, `zipalign`. En el `build.sh` se usan las rutas `/opt/jdk` y `/opt/android-sdk` por defecto (puedes cambiarlas con las variables `JAVA_HOME` y `ANDROID_SDK`).

```bash
git clone https://github.com/DelPozoAmoAndres/securo-local.git
cd securo-local
./build.sh
# genera dist/SecuroLocal.apk firmada
```

El script genera automáticamente si faltan:

- `assets/callback.p12`: certificado autofirmado para el callback HTTPS local.
- `keystore/release.p12`: clave de firma local (contraseña por defecto `securolocal2026`, configurable con `KEYSTORE_PASS`).

> Si compilas en un móvil ARM64 (como el mío), `aapt2` y `zipalign` de Android son binarios x86_64; se pueden ejecutar con `qemu-x86_64-static -L /usr/x86_64-linux-gnu`. El `build.sh` ya lo hace así.

---

## 📂 Estructura

```text
securo-local/
├── AndroidManifest.xml
├── build.sh                         # compila recursos, Java, dex, alinea y firma la APK
├── docs/                            # banner y vista previa del README
├── java/com/securolocal/app/
│   ├── MainActivity.java            # WebView aislado, puente nativo, callback HTTPS local, capturas
│   ├── CashWidgetProvider.java      # widget 1×1 de gasto en efectivo
│   ├── ScreenCaptureHelper.java     # detección de capturas del sistema (Android 14+)
│   └── App.java
├── assets/
│   ├── index.html
│   ├── styles.css
│   ├── core.js                      # cifrado, estado, finanzas, CSV/OFX, Enable Banking, Buckwheat, calculadoras
│   └── app.js                       # interfaz
└── res/                             # tema, iconos, layout del widget, configuración de red
```

---

## 🗺️ Ideas para seguir

- Conector directo no oficial de Trade Republic (teléfono + PIN + confirmación) para tener comercios reales.
- Widget del presupuesto diario y notificaciones de gasto.
- Más agregadores bancarios (Pluggy para Brasil, SimpleFIN).
- Gráficas históricas y patrimonio neto.

---

## ⚖️ Licencia y descargo

Publicado bajo **GNU AGPL-3.0**. Ver [LICENSE](LICENSE).

Proyecto independiente inspirado en el gestor de finanzas open source [Securo](https://github.com/securo-finance/securo). **No es la app oficial de Securo** ni está afiliado a ella.
