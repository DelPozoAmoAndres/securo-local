# Securo Local (APK todo en uno, sin servidor)

App Android de finanzas personales inspirada en [Securo](https://github.com/securo-finance/securo) (open source, AGPL-3.0). No es la app oficial: aquí **todo el "backend" vive dentro de la APK**, los datos se guardan cifrados en el propio móvil y no hay ningún servidor desplegado.

APK lista para instalar: **`/root/projects/SecuroLocal.apk`** (también en `dist/SecuroLocal.apk`).

- Paquete: `com.securolocal.app`
- Versión: `1.0.0` (versionCode 1)
- Android mínimo: 8.0 (API 26). Compilada contra API 35.
- Tamaño: ~70 KB
- Firma: incluida en `keystore/release.p12` (clave `securolocal2026`), para que las actualizaciones futuras instalen encima sin desinstalar.

## Qué incluye

- PIN de 6 dígitos; bóveda cifrada con **AES-256-GCM** y clave derivada con **PBKDF2-SHA256 (250.000 iteraciones)**.
- Cuentas (corriente, ahorro, tarjeta, efectivo, inversión) con saldo calculado o sincronizado.
- Movimientos: gastos, ingresos y traspasos; editar, borrar, buscar, filtrar por mes/tipo/cuenta.
- **Detección de traspasos internos**: si al sincronizar o importar aparecen un gasto en una cuenta y un ingreso en otra del mismo importe, fecha cercana (≤ 3 días) y concepto similar (p. ej. «Ahorro para Hucha»), se fusionan en una sola entrada tipo traspaso, sin signo ni efecto en ingresos/gastos, conservando ambos IDs externos para no duplicar en futuras sincronizaciones.
- **Traspasos con varios movimientos asociados**: al crear un Traspaso se puede elegir «Solo una transacción» o «Varios asociados» y seleccionar 2 o más movimientos existentes (p. ej. un Bizum recibido de 80 € y los gastos pagados con ese dinero). Se muestran como una sola entrada tipo Traspaso desplegable con el detalle, se pueden editar los miembros o deshacer el grupo, y cada cuenta conserva su saldo real.
- **Ingresos como reembolso**: un ingreso puede asignarse a una categoría de gasto (p. ej. Bizum de 14 € en Alimentación). Ese ingreso resta del gasto de esa categoría, del total de gastos del mes y del presupuesto correspondiente; no suma a «Ingresos del mes» y se etiqueta como «Reembolso».
- Categorías editables (icono, tipo, color) y **reglas automáticas** de categorización + reglas integradas para comercios españoles habituales.
- Presupuestos mensuales por categoría con avisos visuales (80 % / 100 %).
- **Widget de pantalla de inicio «Gasto en efectivo»**: al tocarlo abre la app en el formulario de nuevo gasto con la cuenta de tipo Efectivo seleccionada (si no existe, pide crearla primero). El botón flotante **+** abre el formulario de nuevo movimiento.
- **Presupuesto diario estilo Buckwheat**: presupuesto total para un periodo (mes, viaje, días sueltos), tope diario calculado automáticamente, disponible hoy, recálculo diario del sobrante (repartir entre días restantes o acumular en hoy), botón de recálculo manual, barra de progreso, analítica por día/categoría/media/máximo y listado de movimientos del periodo. Usa los gastos y reembolsos reales de la app (los traspasos no cuentan). Incluye tarjeta accesible desde Inicio y Presupuestos.
- Metas de ahorro con progreso, aportaciones y cálculo de cuánto guardar al mes según fecha límite.
- Movimientos recurrentes (semanal, mensual, anual) que se generan solos al abrir la app.
- Informe mensual (ingresos, gastos, ahorro, gastos por categoría) y saldo total.
- Importar **CSV**, **OFX** y **QFX** (detección de columnas, coma decimal, punto y coma, sin duplicados).
- Exportar movimientos a CSV.
- Copia de seguridad **cifrada** (`.securobak`, con contraseña propia) y restauración.
- **Calculadoras** en Ajustes:
  - **Hipoteca**: cuota mensual (sistema francés), importe financiado, intereses totales, total pagado al banco, entrada, gastos de compra y dinero inicial necesario.
  - **Ahorro**: tiempo estimado hasta la meta, fecha aproximada, total aportado, intereses generados, cuánto tendrías en X años y aportación mensual necesaria para llegar en ese plazo.
- **Conexión bancaria europea (PSD2) con Enable Banking**, solo lectura: listar bancos por país, autorización OAuth en el navegador, sincronización de cuentas, saldos y movimientos, deduplicación y categorización automática.

## Qué NO incluye (de momento)

- Pluggy (Brasil) ni SimpleFIN (EE. UU.): solo Enable Banking (España/Europa), que es lo elegido.
- Multi-usuario / espacios de trabajo, panel de administración, plugins, agentes IA, cartera de inversiones con benchmarks, ni proveedores de banco adicionales.
- No es una copia literal de Securo: reimplementa en local lo principal para una sola persona.

## Cómo conectar tus bancos (Enable Banking)

1. Crea una cuenta gratuita en <https://enablebanking.com/sign-in/>.
2. En el panel de control, crea una **aplicación**:
   - Entorno: **Production** (Sandbox solo devuelve bancos falsos).
   - Nombre: el que quieras.
   - URL de retorno permitida, **exactamente**: `https://localhost:8443/callback`
   - Descripción, email de privacidad, URL de privacidad y términos: para uso personal puedes poner una descripción breve y enlaces a tu web/repositorio o a la propia web de Enable Banking según te pida el formulario.
3. Descarga el archivo **`.pem` de clave privada** (solo se ofrece una vez) y copia el **Application ID**.
4. Los individuos empiezan en **modo restringido**: en el panel de Enable Banking vincula tú mismo las cuentas de tus bancos a la aplicación. Solo esas cuentas serán visibles.
5. En la app: **Ajustes → Banco → Configurar Enable Banking**, pega el Application ID y el contenido completo del `.pem`, pulsa **Probar conexión** y guarda.
6. Pulsa **Conectar banco**, elige país e historial inicial (90 días / 1 año / 2 años), pulsa tu banco y autoriza en el navegador.
7. El banco vuelve a `https://localhost:8443/callback`. La app levanta un pequeño servidor HTTPS local **solo durante la autorización** en `127.0.0.1:8443` con un certificado autofirmado. Chrome mostrará un aviso de certificado: **Avanzado → Continuar**. Si el navegador no vuelve solo a la app, copia la URL completa de la barra de direcciones y pégala en el campo «¿No vuelve solo?».
8. La app crea la sesión, importa las cuentas y los movimientos, y ya puedes usar **Sincronizar** cuando quieras.

Notas de la sincronización:

- Primera sincronización: intenta el historial más largo disponible (`strategy=longest`, hasta 2 años); si el banco lo rechaza, reintenta con 90 días.
- Sincronizaciones siguientes: desde 7 días antes de la última + hasta hoy (así se cubren retrasos de contabilización).
- Los movimientos pendientes/cancelados no se importan; se deduplican por referencia + importe + fechas + concepto.
- El saldo de la cuenta se toma del banco y se ajusta el saldo inicial para que lo calculado coincida.
- El consentimiento PSD2 suele durar 90–180 días; cuando caduca, la conexión pasa a **Caducada** y hay que pulsar **Reconectar**.
- Algunos bancos limitan las llamadas en segundo plano (HTTP 429) o exigen cabeceras PSU (`Psu-Ip-Address`, `Psu-User-Agent`). Si el banco las exige, la app consulta tu IP pública a `api.ipify.org` solo en ese momento y las envía; si falla, el error se muestra en el resultado de la sincronización.
- Código de autorización: es de un solo uso y su canje exige la clave privada RSA guardada cifrada en el móvil.

## Seguridad y privacidad

- Datos en `localStorage` del WebView dentro del directorio privado de la app, cifrados en reposo. La clave nunca se guarda.
- Las capturas de pantalla están permitidas. En Android 14+ la app detecta la captura del sistema y muestra un toast «Captura guardada en la galería»; en versiones anteriores el sistema la guarda y notifica por su cuenta. El botón de cámara de la barra superior saca una captura de la ventana en cualquier versión, la guarda en `Pictures/SecuroLocal` y muestra el mismo toast. Ya no se usa `FLAG_SECURE`.
- `allowBackup=false` y reglas de extracción de datos vacías: Android no copia la bóveda a la nube.
- Sin tráfico en claro (`usesCleartextTraffic=false`, `networkSecurityConfig`).
- El contenido de la app se sirve desde los assets de la APK interceptando `https://app.local`; no se carga nada de CDNs ni de internet.
- Permiso de internet solo para sincronización bancaria: conexiones salientes a `https://api.enablebanking.com` (y `https://api.ipify.org` si el banco exige cabecera de IP PSU). No hay servidor entrante permanente; el servidor de callback local se abre solo durante la autorización, escucha en `127.0.0.1` y se cierra al terminar o cancelar.
- Bloqueo automático tras 2 minutos en segundo plano (salvo mientras hay una autorización bancaria en curso).
- **Límites honestos**: no es una auditoría de seguridad; un móvil con root, malware con accesibilidad o alguien que conozca tu PIN puede acceder mientras está desbloqueado. Enable Banking (y tu banco) ven las peticiones de sincronización, como en cualquier Open Banking. Si olvidas el PIN, no se puede recuperar la bóveda sin una copia de seguridad.
- Antes de conectar un banco real, haz una copia de seguridad y prueba primero en modo Sandbox si quieres validar el flujo.

## Compilar

Requisitos ya instalados en este entorno (no en la APK): JDK 17 en `/opt/jdk`, Android SDK en `/opt/android-sdk` (platform android-35, build-tools 35.0.0), `qemu-x86_64-static`, `zipalign` y `aapt2` de Android se ejecutan con qemu porque son binarios x86_64 y el móvil es aarch64.

```bash
cd /root/projects/securo-local
./build.sh
# genera dist/SecuroLocal.apk firmada
```

Tests usados durante el desarrollo (no van en la APK):

- `node /tmp/opencode/test-core.js`: cifrado, bóveda, finanzas, recurrentes, CSV/OFX, JWT RS256 y sincronización bancaria simulada.
- `cd /tmp/opencode/ui-test && node test-ui.js`: prueba de humo de la UI con jsdom (alta de PIN, cuentas, movimientos, presupuestos, metas, recurrentes, reglas, flujo bancario completo simulado y bloqueo).

## Estructura

```
securo-local/
├── AndroidManifest.xml
├── build.sh
├── dist/SecuroLocal.apk
├── java/com/securolocal/app/MainActivity.java   # WebView aislado + puente nativo + callback HTTPS local
├── assets/
│   ├── index.html
│   ├── styles.css
│   ├── core.js     # cifrado, estado, finanzas, CSV/OFX, Enable Banking
│   ├── app.js      # interfaz
│   └── callback.p12 # certificado autofirmado para localhost:8443 (solo TLS local del callback)
├── res/            # tema, icono, red/backup
└── keystore/release.p12
```
