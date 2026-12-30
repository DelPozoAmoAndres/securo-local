/* Securo Local - i18n (es / en) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.I18N = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LANG_KEY = 'securolocal.lang';
  const LANGS = ['es', 'en'];

  const CATS = {
    cat_food: { es: 'Alimentación', en: 'Food' },
    cat_transport: { es: 'Transporte', en: 'Transport' },
    cat_housing: { es: 'Vivienda', en: 'Housing' },
    cat_utilities: { es: 'Suministros', en: 'Utilities' },
    cat_restaurants: { es: 'Restaurantes', en: 'Restaurants' },
    cat_shopping: { es: 'Compras', en: 'Shopping' },
    cat_health: { es: 'Salud', en: 'Health' },
    cat_leisure: { es: 'Ocio', en: 'Leisure' },
    cat_subscriptions: { es: 'Suscripciones', en: 'Subscriptions' },
    cat_education: { es: 'Educación', en: 'Education' },
    cat_travel: { es: 'Viajes', en: 'Travel' },
    cat_other: { es: 'Otros gastos', en: 'Other expenses' },
    cat_salary: { es: 'Nómina', en: 'Salary' },
    cat_investment: { es: 'Inversiones', en: 'Investments' },
    cat_investment_expense: { es: 'Inversiones (compras)', en: 'Investment purchases' },
    cat_other_income: { es: 'Otros ingresos', en: 'Other income' }
  };
  const ACCOUNT_TYPES = {
    checking: { es: 'Cuenta corriente', en: 'Checking account' },
    savings: { es: 'Ahorro', en: 'Savings' },
    credit_card: { es: 'Tarjeta de crédito', en: 'Credit card' },
    cash: { es: 'Efectivo', en: 'Cash' },
    investment: { es: 'Inversión', en: 'Investment' }
  };
  const FREQS = {
    monthly: { es: 'Mensual', en: 'Monthly' },
    weekly: { es: 'Semanal', en: 'Weekly' },
    yearly: { es: 'Anual', en: 'Yearly' }
  };

  const en = {
    // Navegación y cabecera
    'Inicio': 'Home', 'Movimientos': 'Transactions', 'Presupuestos': 'Budgets', 'Metas': 'Goals',
    'Ajustes': 'Settings', 'Presupuesto diario': 'Daily budget', 'Apariencia': 'Appearance', 'Automático': 'Automatic', 'Claro': 'Light', 'Oscuro': 'Dark',
    'Datos cifrados en este dispositivo': 'Data encrypted on this device',
    'Hacer captura': 'Take screenshot', 'Bloquear': 'Lock',
    // Auth
    'Elegir idioma': 'Choose language', 'Tus finanzas, solo tuyas': 'Your finances, yours alone',
    'Crea tu PIN': 'Create your PIN', 'Repite el PIN': 'Repeat your PIN', 'Desbloquear': 'Unlock',
    'Elige un PIN de 6 dígitos para cifrar tus datos. Solo se guarda en este móvil.': 'Choose a 6-digit PIN to encrypt your data. It is stored only on this phone.',
    'Introduce otra vez el mismo PIN de 6 dígitos.': 'Enter the same 6-digit PIN again.',
    'Introduce tu PIN para descifrar tus finanzas.': 'Enter your PIN to decrypt your finances.',
    'Limpiar': 'Clear', 'Borrar': 'Delete', 'Si olvidas el PIN no podrás recuperar los datos salvo que tengas una copia de seguridad.': 'If you forget your PIN you will not be able to recover your data unless you have a backup.',
    'Datos cifrados AES-256-GCM en este dispositivo. Sin servidor ni nube.': 'AES-256-GCM encrypted data on this device. No server, no cloud.',
    'Los PIN no coinciden. Empieza de nuevo.': 'PINs do not match. Start again.',
    'PIN incorrecto. Inténtalo de nuevo.': 'Wrong PIN. Try again.',
    'No se pudo crear la bóveda: ': 'Could not create the vault: ',
    'Error al desbloquear: ': 'Could not unlock: ',
    // Inicio
    'Saldo total': 'Total balance', 'Ingresos del mes': 'Income this month', 'Gastos del mes': 'Expenses this month',
    'Empieza con tu primera cuenta': 'Start with your first account',
    'Añádela a mano o conecta tu banco europeo con Enable Banking. Todo se guarda cifrado en este móvil.': 'Add it manually or connect your European bank with Enable Banking. Everything is stored encrypted on this phone.',
    'Añadir cuenta': 'Add account', 'Conectar banco': 'Connect bank',
    'Bancos conectados': 'Connected banks', 'Última sync: ': 'Last sync: ', 'Sin sincronizar': 'Not synced yet',
    'Sincronizar': 'Sync', 'Reconectar': 'Reconnect',
    'Alguna conexión bancaria ha caducado. Entra en Ajustes → Banco para reconectarla.': 'A bank connection has expired. Go to Settings → Bank to reconnect it.',
    'Ahorro del mes': 'Saved this month', 'Presupuestos': 'Budgets', 'Sin definir': 'Not set', 'libres': 'left',
    'Presupuestos del mes': 'Monthly budgets', 'Ver todos': 'See all', 'Ver todos': 'See all',
    'Gastos por categoría': 'Spending by category', 'Movimientos recientes': 'Recent transactions',
    'Sin movimientos todavía.': 'No transactions yet.',
    'Añade uno con el botón + o importa un extracto.': 'Add one with the + button or import a statement.',
    'Recuerda hacer una copia de seguridad en Ajustes': 'Remember to make a backup in Settings',
    // Movimientos
    'Buscar concepto, comercio, nota…': 'Search concept, merchant, note…',
    'Todos': 'All', 'Gastos': 'Expenses', 'Ingresos': 'Income', 'Traspasos': 'Transfers',
    'Todas las cuentas': 'All accounts',
    'No hay movimientos con estos filtros.': 'No transactions match these filters.',
    'Hoy': 'Today', 'Ayer': 'Yesterday',
    'Traspaso': 'Transfer', 'Reembolso': 'Refund', 'Sin categoría': 'Uncategorised',
    'Transferencia': 'Transferencia',
    // Presupuestos
    'Estilo Buckwheat: cuánto puedes gastar hoy': 'Buckwheat-style: how much you can spend today',
    'Crear presupuesto diario': 'Create daily budget',
    'Periodo terminado': 'Period ended', 'Periodo finalizado': 'Period ended',
    'Disponible hoy': 'Available today', 'Gastado': 'Spent',
    'Quedan': 'Left', 'por categoría': 'by category',
    'Aún no tienes presupuestos.': 'You have no budgets yet.',
    'Crea un límite mensual por categoría para controlar tus gastos.': 'Create a monthly limit per category to control your spending.',
    'Total presupuestado': 'Total budgeted', 'de': 'of', 'Por categoría': 'By category', 'Añadir': 'Add',
    'Te quedan': 'You have', 'este mes.': 'left this month.', 'Has superado el presupuesto en': 'You are over budget by',
    'Excedido': 'Over', 'Quedan ': 'Left ', 'de ': 'of ', 'Añadir presupuesto': 'Add budget',
    // Daily
    'Al estilo Buckwheat: fijas un presupuesto total para un periodo (un mes, un viaje, unos días) y la app calcula cuánto puedes gastar cada día. Si un día gastas menos, el sobrante se reparte entre los días que quedan; si gastas más, el límite diario baja. Usa tus movimientos reales, así que no tienes que apuntar nada dos veces.': 'Buckwheat-style: set a total budget for a period (a month, a trip, a few days) and the app calculates how much you can spend each day. If you spend less one day, the leftover is shared across the remaining days; if you spend more, the daily limit goes down. It uses your real transactions, so you do not have to log anything twice.',
    'Este periodo terminó el ': 'This period ended on ',
    'Puedes revisar la analítica o crear un presupuesto nuevo.': 'You can review the analytics or create a new budget.',
    'El periodo empieza el ': 'The period starts on ',
    'Puedes gastar hoy': 'You can spend today', 'Te has pasado hoy': 'You went over today',
    'Gastado hoy': 'Spent today', 'Tope diario': 'Daily cap',
    'finalizado': 'ended', 'restantes': 'left',
    'Hoy: ': 'Today: ', 'Añadir gasto': 'Add expense', 'Recalcular': 'Recalculate', 'Editar': 'Edit',
    'Nuevo presupuesto': 'New budget',
    'Presupuesto total': 'Total budget', 'Restante': 'Remaining', 'Días restantes': 'Days left',
    'del presupuesto total usado': 'of total budget used', 'excedido en ': 'over by ',
    'Analítica del periodo': 'Period analytics', 'Gasto por día': 'Spending per day',
    'Media por día': 'Average per day', 'Día con más gasto': 'Highest spending day',
    'Días con gasto': 'Days with spending', 'Nº de gastos': 'Number of expenses',
    'Sin gastos en este periodo todavía.': 'No expenses in this period yet.',
    'Añade uno con el botón +.': 'Add one with the + button.',
    'Movimientos del periodo': 'Period transactions',
    // Metas
    'Aún no tienes metas de ahorro.': 'You have no savings goals yet.',
    'Crea un objetivo (viaje, fondo de emergencia…) y la app calcula cuánto guardar al mes.': 'Create a goal (a trip, an emergency fund…) and the app calculates how much to save each month.',
    'Objetivo: ': 'Target: ', 'Sin fecha límite': 'No deadline', 'Aportar': 'Add funds',
    '¡Meta conseguida! 🎉': 'Goal reached! 🎉', 'Añadir meta': 'Add goal', 'Faltan': 'Missing',
    // Ajustes
    'Banco · Enable Banking': 'Bank · Enable Banking',
    'Conecta tus bancos europeos': 'Connect your European banks',
    'Open Banking PSD2 · solo lectura': 'Open Banking PSD2 · read only',
    'Para leer tus movimientos necesitas tu propia aplicación de Enable Banking (gratuita en modo restringido). Configúrala una vez y sincroniza cuando quieras.': 'To read your transactions you need your own Enable Banking application (free in restricted mode). Set it up once and sync whenever you want.',
    'Configurar Enable Banking': 'Configure Enable Banking',
    'Enable Banking configurado': 'Enable Banking configured',
    'clave privada cifrada en este móvil': 'private key encrypted on this phone',
    'Editar credenciales': 'Edit credentials', 'Renovar acceso': 'Renew access', 'Desconectar': 'Disconnect',
    'Caducada': 'Expired', 'Activa': 'Active',
    'Consentimiento hasta: ': 'Consent until: ', 'Última sync: ': 'Last sync: ',
    'Aún no hay bancos conectados. Pulsa «Conectar banco» para autorizar el acceso de solo lectura en tu banco.': 'No banks connected yet. Press "Connect bank" to authorise read-only access at your bank.',
    'Cuentas': 'Accounts', 'Sin cuentas. Añade una para empezar.': 'No accounts. Add one to get started.',
    'Banco': 'Bank', 'Añadir cuenta': 'Add account',
    'Categorías': 'Categories', 'Gasto': 'Expense', 'Ingreso': 'Income', 'Añadir categoría': 'Add category',
    'Movimientos recurrentes': 'Recurring transactions',
    'Sin recurrentes. Crea nómina, alquiler, suscripciones… y se apuntarán solos.': 'No recurring transactions. Add salary, rent, subscriptions… and they will be logged automatically.',
    'Pausado': 'Paused', 'próximo ': 'next ', 'Añadir recurrente': 'Add recurring',
    'Reglas de categorización': 'Categorisation rules',
    'Crea reglas para que los movimientos importados o sincronizados se categoricen solos.': 'Create rules so imported or synced transactions are categorised automatically.',
    'Si ': 'If ', 'descripción': 'description', 'beneficiario': 'payee', 'es igual a': 'equals', 'contiene': 'contains',
    'Añadir regla': 'Add rule',
    'Importar y exportar': 'Import and export', 'Importar CSV / OFX': 'Import CSV / OFX', 'Exportar CSV': 'Export CSV',
    'Copia de seguridad': 'Backup', 'Restaurar copia': 'Restore backup',
    'La copia de seguridad se cifra con la contraseña que elijas. El CSV se exporta en claro: guárdalo con cuidado.': 'Backups are encrypted with the password you choose. CSV is exported in plain text: keep it safe.',
    'Última copia: ': 'Last backup: ',
    'Calculadoras': 'Calculators', 'Calculadora de hipoteca': 'Mortgage calculator',
    'Cuota mensual, intereses y dinero inicial': 'Monthly payment, interest and upfront cash',
    'Calculadora de ahorro': 'Savings calculator', 'Cuánto tardarás en llegar a tu meta': 'How long to reach your goal',
    'Idioma': 'Language',
    'Seguridad': 'Security', 'Cambiar PIN': 'Change PIN', 'Bloquear ahora': 'Lock now',
    'Tus datos se guardan cifrados con AES-256-GCM y una clave derivada de tu PIN (PBKDF2-SHA256, 250.000 iteraciones). La app bloquea capturas de pantalla, no permite copias de seguridad de Android y se bloquea sola tras 2 minutos en segundo plano. No hay servidor propio ni cuentas en la nube.': 'Your data is encrypted with AES-256-GCM and a key derived from your PIN (PBKDF2-SHA256, 250,000 iterations). The app disables Android backups and locks itself after 2 minutes in the background. There is no server and no cloud account.',
    'Acerca de': 'About', 'Versión': 'Version', 'Almacenamiento': 'Storage', 'Solo en este dispositivo': 'This device only',
    'Moneda': 'Currency', 'Cambiar moneda': 'Change currency',
    'Proyecto local inspirado en el gestor de finanzas open source Securo. No es la app oficial. Sin servidor desplegado: todo el backend vive dentro de esta APK y tus datos nunca salen del móvil salvo cuando tú sincronizas con tu banco a través de Enable Banking.': 'Local project inspired by the open-source finance manager Securo. Not the official app. No deployed server: the whole backend lives inside this APK and your data never leaves the phone unless you sync with your bank through Enable Banking.',
    // Modales: movimiento
    'Nuevo movimiento': 'New transaction', 'Editar movimiento': 'Edit transaction',
    'Solo una transacción': 'Single transaction', 'Varios asociados': 'Multiple linked',
    'Los traspasos entre cuentas propias no llevan categoría.': 'Transfers between your own accounts have no category.',
    'Si eliges una categoría de gasto (p. ej. Alimentación), este ingreso se restará de ese gasto y de los gastos del mes (Bizum/reembolso).': 'If you choose an expense category (e.g. Food), this income will be subtracted from that expense and from the month expenses (Bizum/refund).',
    'Cuenta': 'Account', 'Cuenta destino': 'Destination account', 'Fecha': 'Date',
    'Beneficiario o comercio': 'Payee or merchant', 'Nota': 'Note', 'Opcional': 'Optional',
    'Guardar': 'Save', 'Borrar': 'Delete', 'Cancelar': 'Cancel',
    'Selecciona al menos 2 movimientos': 'Select at least 2 transactions',
    'Selecciona al menos 2 movimientos para asociar': 'Select at least 2 transactions to link',
    'Selecciona al menos otro movimiento para asociar': 'Select at least one more transaction to link',
    'Nombre del traspaso asociado (opcional)': 'Linked transfer name (optional)',
    'Nombre del traspaso (opcional)': 'Transfer name (optional)',
    'Movimientos asociados (elige 2 o más)': 'Linked transactions (choose 2 or more)',
    'Buscar movimiento…': 'Search transaction…',
    'Cada movimiento conserva su cuenta y su efecto real en los saldos. Aquí solo se agrupan como un único traspaso desplegable.': 'Each transaction keeps its account and its real effect on balances. Here they are only grouped as a single expandable transfer.',
    'Se incluirá este movimiento en el grupo: ': 'This transaction will be included in the group: ',
    'Editar grupo': 'Edit group', 'Deshacer': 'Ungroup', 'Deshacer grupo': 'Ungroup',
    'Editar traspaso asociado': 'Edit linked transfer',
    'Los movimientos seguirán existiendo por separado, sin estar agrupados.': 'The transactions will continue to exist separately, without being grouped.',
    'Traspaso asociado creado': 'Linked transfer created', 'Traspaso asociado actualizado': 'Linked transfer updated', 'Cuenta guardada': 'Account saved', 'Cuenta borrada': 'Account deleted', 'Completa nombre y objetivo': 'Complete name and target', 'Elige una cuenta': 'Choose an account', 'Elige una cuenta destino distinta': 'Choose a different destination account', 'Elige una fecha': 'Choose a date', 'Importe no válido': 'Invalid amount', 'Introduce un importe mayor que 0': 'Enter an amount greater than 0', 'No hay conexiones bancarias activas': 'No active bank connections', 'No hay conexiones bancarias activas.': 'No active bank connections.', 'No hay bancos conectados': 'No connected banks', 'No hay conexiones': 'No connections',
    'Grupo deshecho': 'Group removed', 'Movimiento actualizado': 'Transaction updated', 'Movimiento añadido': 'Transaction added',
    'Movimiento borrado': 'Transaction deleted',
    // Elige al menos...
    'Elige al menos otro movimiento': 'choose at least one more', 'Elige al menos 2': 'choose at least 2',
    'elige al menos otro movimiento': 'choose at least one more', 'elige al menos 2': 'choose at least 2',
    'Sin movimientos disponibles para asociar': 'No transactions available to link',
    'Sin movimientos disponibles': 'No transactions available',
    // Cuenta
    'Nueva cuenta': 'New account', 'Editar cuenta': 'Edit account', 'Cuenta de efectivo': 'Cash account',
    'Nombre': 'Name', 'Tipo': 'Type', 'Saldo inicial': 'Opening balance',
    'Banco': 'Bank', 'Cuenta nómina': 'Main account',
    // Categoría
    'Nueva categoría': 'New category', 'Editar categoría': 'Edit category', 'Icono': 'Icon',
    'La categoría «Otros» no se puede borrar': 'The "Other" category cannot be deleted',
    'Se borrará': 'Will be deleted',
    'Categoría guardada': 'Category saved', 'Categoría borrada': 'Category deleted',
    'Ponle un nombre': 'Give it a name',
    // Presupuesto
    'Nuevo presupuesto': 'New budget', 'Editar presupuesto': 'Edit budget',
    'Límite mensual': 'Monthly limit',
    'El límite se aplica todos los meses a los gastos de esa categoría.': 'The limit applies every month to expenses in that category.',
    'Introduce un límite válido': 'Enter a valid limit',
    '¿Quitar este límite mensual?': 'Remove this monthly limit?',
    'Presupuesto actualizado': 'Budget updated', 'Presupuesto añadido': 'Budget added',
    // Metas
    'Nueva meta': 'New goal', 'Editar meta': 'Edit goal', 'Objetivo': 'Target', 'Ahorrado': 'Saved',
    'Fecha límite (opcional)': 'Deadline (optional)', 'Meta guardada': 'Goal saved',
    '¿Seguro que quieres borrar esta meta?': 'Delete this goal?',
    'Aportación guardada': 'Contribution saved', 'Importe a aportar': 'Amount to add',
    'Aportar a ': 'Add to ', 'Ahorrado actual: ': 'Currently saved: ',
    // Recurrente
    'Nuevo recurrente': 'New recurring', 'Editar recurrente': 'Edit recurring', 'Descripción': 'Description',
    'Importe': 'Amount', 'Frecuencia': 'Frequency', 'Próxima fecha': 'Next date', 'Activo': 'Active',
    'Completa descripción e importe': 'Complete description and amount',
    'Los movimientos ya generados se conservarán.': 'Already generated transactions will be kept.',
    'Recurrente guardado': 'Recurring saved',
    // Regla
    'Nueva regla automática': 'New automatic rule', 'Campo': 'Field', 'Coincidencia': 'Match',
    'Contiene': 'Contains', 'Es igual a': 'Equals', 'Texto a buscar': 'Text to match',
    'Se aplica a los movimientos nuevos que importes o sincronices.': 'Applies to new transactions you import or sync.',
    'Escribe el texto a buscar': 'Write the text to match', 'Guardar regla': 'Save rule',
    'Regla creada': 'Rule created', 'Regla borrada': 'Rule deleted',
    // Moneda / PIN
    'Moneda principal': 'Main currency',
    'Se usa para mostrar totales y como moneda por defecto de cuentas y movimientos nuevos.': 'Used to display totals and as the default currency for new accounts and transactions.',
    'Moneda actualizada': 'Currency updated',
    'Cambiar PIN': 'Change PIN', 'Nuevo PIN (6 dígitos)': 'New PIN (6 digits)', 'Repite el nuevo PIN': 'Repeat new PIN',
    'Los datos se vuelven a cifrar con el nuevo PIN. No se puede recuperar si lo olvidas.': 'Data will be re-encrypted with the new PIN. It cannot be recovered if you forget it.',
    'El PIN debe tener 6 dígitos': 'PIN must be 6 digits', 'Los PIN no coinciden': 'PINs do not match', 'PIN actualizado': 'PIN updated',
    // Importar/exportar
    'Importar extracto': 'Import statement', 'Cuenta de destino': 'Destination account',
    'Archivo CSV, OFX o QFX': 'CSV, OFX or QFX file',
    'CSV: detecta columnas de fecha, concepto e importe (admite coma decimal y punto y coma). OFX/QFX: importa los bloques de movimientos. Los duplicados se omiten.': 'CSV: detects date, concept and amount columns (accepts decimal comma and semicolons). OFX/QFX: imports transaction blocks. Duplicates are skipped.',
    'Importar': 'Import', 'Elige un archivo': 'Choose a file', 'Error al importar: ': 'Import error: ',
    'Crear copia de seguridad': 'Create backup', 'Contraseña de la copia': 'Backup password',
    'Repite la contraseña': 'Repeat password',
    'El archivo se cifra con AES-256-GCM usando esta contraseña (puede ser distinta de tu PIN). Sin ella no se puede restaurar.': 'The file is encrypted with AES-256-GCM using this password (it can differ from your PIN). Without it, it cannot be restored.',
    'Usa al menos 6 caracteres': 'Use at least 6 characters', 'Las contraseñas no coinciden': 'Passwords do not match',
    'Crear copia': 'Create backup',
    'Restaurar copia': 'Restore backup', 'Archivo de copia (.securobak)': 'Backup file (.securobak)',
    'Contraseña de la copia': 'Backup password',
    'Al restaurar se sustituirán todos los datos actuales por los de la copia. El PIN actual se mantiene.': 'Restoring will replace all current data with the backup. The current PIN is kept.',
    'Restaurar': 'Restore', 'Se reemplazarán tus datos actuales por los de la copia. ¿Continuar?': 'Your current data will be replaced by the backup. Continue?',
    'Copia restaurada': 'Backup restored', 'No se pudo restaurar': 'Could not restore',
    // Banco config
    'Cómo obtener tus credenciales (gratis):': 'How to get your credentials (free):',
    'Entra en ': 'Go to ', 'y crea una cuenta.': ' and create an account.',
    'Crea una aplicación en modo ': 'Create an application in ', ' con la URL de retorno exacta:': ' mode with the exact redirect URL:',
    'Descarga el archivo ': 'Download the ', ' de clave privada y copia el ': ' private key file and copy the ',
    'En modo restringido, vincula tus cuentas en el panel de Enable Banking.': 'In restricted mode, link your accounts in the Enable Banking panel.',
    'Application ID': 'Application ID', 'Clave privada PEM': 'PEM private key',
    'La clave se guarda cifrada dentro de la bóveda de la app y nunca se envía a ningún servidor nuestro (no existe).': 'The key is stored encrypted inside the app vault and is never sent to any server of ours (there is none).',
    'Probar conexión': 'Test connection', 'Probando credenciales…': 'Testing credentials…', 'Credenciales guardadas': 'Credentials saved',
    'Conexión correcta · ': 'Connection OK · ', ' bancos disponibles en España': ' banks available in Spain',
    'Rellena App ID y clave PEM': 'Fill in App ID and PEM key',
    // Conectar banco
    'País': 'Country', 'Historial inicial': 'Initial history', '90 días': '90 days', '1 año': '1 year', '2 años': '2 years',
    'Buscar bancos': 'Search banks',
    'Consultando bancos de ': 'Loading banks for ', '…': '…',
    'No hay bancos disponibles para este país.': 'No banks available for this country.',
    'Buscar banco…': 'Search bank…', 'Sin resultados': 'No results',
    'Al pulsar un banco se abrirá su página de autorización en el navegador. Al terminar, volverás a esta app. En modo restringido solo aparecen las cuentas que hayas vinculado en el panel de Enable Banking.': 'Tapping a bank opens its authorisation page in the browser. When finished, you will return to this app. In restricted mode only accounts linked in the Enable Banking panel are shown.',
    'No se pudo conectar con Enable Banking: ': 'Could not connect to Enable Banking: ', 'Revisar credenciales': 'Review credentials',
    'Autorizando en ': 'Authorising at ',
    'Esperando la autorización del banco…': 'Waiting for bank authorisation…',
    'Se ha abierto el navegador. Inicia sesión y acepta el acceso de solo lectura. Cuando termines, el banco redirigirá a ': 'The browser has opened. Log in and accept read-only access. When finished, the bank will redirect to ',
    ' y volverás aquí automáticamente. Si el navegador avisa del certificado, pulsa «Avanzado» → «Continuar».': ' and you will return here automatically. If the browser warns about the certificate, tap "Advanced" → "Proceed".',
    '¿No vuelve solo? Pega aquí la URL completa a la que llegó el navegador:': 'Did not come back automatically? Paste the full URL the browser landed on here:',
    'Continuar': 'Continue', 'Pega la URL completa de retorno': 'Paste the full callback URL',
    'No hay ninguna conexión bancaria en curso': 'There is no bank connection in progress',
    'El banco rechazó la autorización': 'The bank rejected the authorisation',
    'La URL de retorno no contiene ningún código de autorización': 'The callback URL does not contain an authorisation code',
    'El estado de autorización no coincide. Vuelve a intentarlo.': 'The authorisation state does not match. Please try again.',
    'Creando sesión bancaria con Enable Banking…': 'Creating bank session with Enable Banking…',
    'Enable Banking no devolvió session_id': 'Enable Banking did not return session_id',
    'No se pudo conectar: ': 'Could not connect: ', 'Enable Banking: ': 'Enable Banking: ',
    'No se pudo abrir el puerto local 8443: ': 'Could not open local port 8443: ',
    'Sincronizando': 'Syncing', 'Sincronizando bancos…': 'Syncing banks…', 'Sincronizando…': 'Syncing…',
    'Esto puede tardar unos segundos según el banco.': 'This may take a few seconds depending on the bank.',
    'Preparando sincronización…': 'Preparing sync…',
    'Resultado de la sincronización': 'Sync result',
    'Cuentas: ': 'Accounts: ', ' · Movimientos nuevos: ': ' · New transactions: ', ' · Omitidos: ': ' · Skipped: ',
    ' · Traspasos detectados: ': ' · Transfers detected: ', 'Entendido': 'Got it',
    'Error de sincronización: ': 'Sync error: ',
    'Desconectar banco': 'Disconnect bank',
    'Se dejará de sincronizar «': 'Syncing will stop for "', '». Las cuentas y movimientos ya guardados se conservarán en local.': '". Already saved accounts and transactions will be kept locally.',
    'Banco desconectado': 'Bank disconnected',
    // Captura
    'Sacando captura…': 'Taking screenshot…', 'Captura guardada en la galería': 'Screenshot saved to gallery',
    'No se pudo sacar la captura: ': 'Could not take the screenshot: ',
    // Buckwheat/daily modal
    'Nuevo presupuesto diario': 'New daily budget', 'Editar presupuesto diario': 'Edit daily budget',
    'Fecha inicio': 'Start date', 'Fecha fin': 'End date',
    'Al empezar un día nuevo': 'When a new day starts',
    'Repartir lo que queda entre los días restantes': 'Share what is left across the remaining days',
    'Acumular el sobrante en el día de hoy': 'Add the leftover to today',
    'Los gastos del periodo salen de tus movimientos (gastos y Bizums/reembolsos con categoría de gasto). Los traspasos entre cuentas no cuentan. Los gastos de hoy se descuentan del tope diario.': 'Period expenses come from your transactions (expenses and Bizums/refunds with an expense category). Transfers between accounts do not count. Today expenses are deducted from the daily cap.',
    'Introduce un presupuesto y un periodo para ver cuánto tocaría por día.': 'Enter a budget and a period to see the daily amount.',
    'La fecha fin no puede ser anterior al inicio.': 'The end date cannot be before the start date.',
    'Recalcular presupuesto diario': 'Recalculate daily budget', 'Presupuesto restante': 'Remaining budget',
    'Días que quedan (con hoy)': 'Days left (including today)', 'Tope diario actual': 'Current daily cap',
    'Vas por encima del presupuesto total del periodo.': 'You are over the total budget for this period.',
    'Elige cómo repartir lo que queda:': 'Choose how to share what is left:',
    'Repartir entre los días restantes': 'Share across remaining days', 'Pasar el sobrante a hoy': 'Move leftover to today',
    'Presupuesto diario guardado': 'Daily budget saved',
    'Borrar presupuesto diario': 'Delete daily budget',
    'Se borrará el presupuesto y su analítica. Los movimientos se conservan.': 'The budget and its analytics will be deleted. Transactions are kept.',
    'Presupuesto diario borrado': 'Daily budget deleted',
    'Crea tu cuenta de efectivo para usar el widget': 'Create your cash account to use the widget',
    'Cuenta de efectivo': 'Cash account',
    // Calculadoras
    'Precio de la vivienda': 'Home price', 'Entrada (%)': 'Deposit (%)', 'Plazo (años)': 'Term (years)',
    'Interés anual (%)': 'Annual interest (%)', 'Gastos de compra (%)': 'Purchase costs (%)',
    'Cuota mensual estimada': 'Estimated monthly payment', 'Importe financiado': 'Loan amount',
    'Intereses totales': 'Total interest', 'Total pagado al banco': 'Total paid to the bank', 'Entrada': 'Deposit',
    'Gastos de compra': 'Purchase costs', 'Dinero inicial necesario': 'Upfront cash needed',
    'Capital': 'Principal', 'Intereses': 'Interest', 'Cerrar': 'Close',
    'Meta de ahorro': 'Savings goal', 'Ya ahorrado': 'Already saved', 'Aportación mensual': 'Monthly contribution',
    'Rentabilidad anual (%)': 'Annual return (%)', 'Plazo en años (opcional)': 'Term in years (optional)',
    'Tiempo hasta la meta': 'Time to goal', 'Tiempo estimado hasta la meta': 'Estimated time to goal',
    'Meta conseguida': 'Goal reached', '¡Ya la tienes!': 'You already have it!', 'No llegas': 'Not reached',
    'Con estos datos nunca alcanzarías la meta. Sube la aportación mensual o el ahorro inicial.': 'With these figures you would never reach the goal. Increase the monthly contribution or initial savings.',
    'Total aportado hasta la meta': 'Total contributed to goal', 'Intereses estimados': 'Estimated interest',
    'Tendrías ahorrado': 'You would have', 'De tu bolsillo': 'From your pocket', 'Intereses generados': 'Interest earned',
    'Para llegar a ': 'To reach ', ' en ese plazo necesitas': ' in that term you need',
    // Moneda / formatos
    'Sin categoría': 'Uncategorised', 'Otros gastos': 'Other expenses', 'Otros ingresos': 'Other income',
    'Presupuestos por categoría': 'Budgets by category',
    '+ Añadir': '+ Add', 'Aceptar': 'Accept', 'Categoría': 'Category',
    'Idioma cambiado': 'Language changed', 'Efectivo': 'Cash',
    'Estilo Buckwheat · gasto diario': 'Buckwheat style · daily spending',
    'Ej. Cuenta nómina': 'e.g. Main account', 'Ej. Dinero recibido de Juan': 'e.g. Money received from Juan',
    'Ej. Viaje a Japón': 'e.g. Trip to Japan', 'Ej. Mascotas': 'e.g. Pets',
    'UUID de tu aplicación': 'Your application UUID',
    'Recurrente': 'Recurring',
    'Tus datos se guardan cifrados con AES-256-GCM y una clave derivada de tu PIN (PBKDF2-SHA256, 250.000 iteraciones). No permite copias de seguridad de Android y se bloquea sola tras 2 minutos en segundo plano. No hay servidor propio ni cuentas en la nube.': 'Your data is encrypted with AES-256-GCM and a key derived from your PIN (PBKDF2-SHA256, 250,000 iterations). Android backups are disabled and the app locks itself after 2 minutes in the background. There is no server and no cloud account.',
    'clave privada cifrada en este móvil': 'private key encrypted on this phone',
    '1. Entra en': '1. Go to', 'y crea una cuenta.': 'and create an account.',
    '2. Crea una aplicación en modo': '2. Create an application in',
    'con la URL de retorno exacta:': 'with the exact redirect URL:',
    '3. Descarga el archivo': '3. Download the',
    'de clave privada y copia el': 'private key file and copy the',
    '4. En modo restringido, vincula tus cuentas en el panel de Enable Banking.': '4. In restricted mode, link your accounts in the Enable Banking panel.',
    'Cómo obtener tus credenciales (gratis):': 'How to get your credentials (free):',
    'La app bloquea capturas de pantalla, no permite copias de seguridad de Android y se bloquea sola tras 2 minutos en segundo plano. No hay servidor propio ni cuentas en la nube.': 'Android backups are disabled and the app locks itself after 2 minutes in the background. There is no server and no cloud account.',
    'Restante del periodo': 'Remaining in period',
    'El tope diario se calcula automáticamente: presupuesto restante ÷ días que quedan (hoy incluido). Si hoy gastas mucho, el restante baja y el tope diario de hoy y de los próximos días baja contigo. Los gastos del periodo salen de tus movimientos (gastos y Bizums/reembolsos con categoría de gasto). Los traspasos entre cuentas no cuentan.': 'The daily cap is calculated automatically: remaining budget ÷ days left (including today). If you spend a lot today, the remaining budget goes down and so does the daily cap for today and the coming days. Period expenses come from your transactions (expenses and Bizums/refunds with an expense category). Transfers between accounts do not count.',
    'Mañana: ': 'Tomorrow: ', 'Tope de hoy: ': 'Today\'s cap: ',
    'Trade Republic · Inversiones': 'Trade Republic · Investments',
    'Trade Republic configurado': 'Trade Republic configured',
    'Conecta Trade Republic': 'Connect Trade Republic',
    'Conexión directa no oficial · solo lectura': 'Unofficial direct connection · read-only',
    'Sin sincronizar todavía': 'Not synced yet',
    'Configurar Trade Republic': 'Configure Trade Republic',
    'Sincronizar Trade Republic': 'Sync Trade Republic',
    'Guardar y conectar': 'Save and connect', 'Teléfono': 'Phone', 'PIN': 'PIN',
    'Valor de la cartera': 'Portfolio value', 'Invertido': 'Invested',
    'Ganancia / pérdida': 'Gain / loss', 'Posiciones': 'Positions', 'Valor actual': 'Current value',
    'Cantidad': 'Quantity', 'Precio medio': 'Average price', 'Precio actual: ': 'Current price: ',
    'Ganas': 'You gain', 'Pierdes': 'You lose', 'Datos de Trade Republic': 'Trade Republic data',
    'Desconectar Trade Republic': 'Disconnect Trade Republic', 'Trade Republic desconectado': 'Trade Republic disconnected',
    'Se borrarán las cookies de sesión de Trade Republic. Los movimientos y posiciones guardados en local se conservan.': 'Trade Republic session cookies will be deleted. Locally saved transactions and positions are kept.',
    'Trade Republic no tiene API oficial: se usa su login web (el mismo de su web) y solo lecturas de saldo, movimientos, cartera y precios. Al sincronizar tendrás que confirmar el acceso en la app de Trade Republic (la sesión dura ~24 h). Si tu cuenta usa código de autenticador en vez de confirmación en la app, no funcionará. Tus credenciales y cookies se guardan cifradas en este móvil.': 'Trade Republic has no official API: this uses its web login and read-only queries for balance, transactions, portfolio and prices. When syncing you must confirm access in the Trade Republic app (session lasts ~24 h). Authenticator-code accounts are not supported. Your credentials and cookies are stored encrypted on this phone.',
    'Usa tu teléfono y PIN de Trade Republic y confirma el acceso en su app. Descarga movimientos con su descripción real y tu cartera de inversiones. Si tenías Trade Republic por Enable Banking, desconéctalo para no duplicar.': 'Use your Trade Republic phone and PIN and confirm access in its app. Downloads transactions with their real descriptions and your investment portfolio. If you had Trade Republic via Enable Banking, disconnect it to avoid duplicates.',
    'Conecta tu cuenta de Trade Republic para ver tus posiciones, su valor actual, lo invertido y la ganancia. También descargará tus movimientos con sus descripciones reales.': 'Connect your Trade Republic account to see your positions, current value, invested amount and gain. It will also download your transactions with their real descriptions.',
    'Conexión directa no oficial, solo lectura. Teléfono, PIN y sesión se guardan cifrados en este móvil.': 'Unofficial read-only direct connection. Phone, PIN and session are stored encrypted on this phone.',
    'Si es la primera vez hoy, confirma el inicio de sesión en la app de Trade Republic. Puede tardar unos segundos.': 'If this is the first time today, confirm the login in the Trade Republic app. It may take a few seconds.',
    'Preparando conexión con Trade Republic…': 'Preparing Trade Republic connection…',
    'Esperando confirmación en la app de Trade Republic…': 'Waiting for confirmation in the Trade Republic app…',
    'Iniciando sesión en Trade Republic…': 'Logging in to Trade Republic…',
    'Leyendo cuenta de Trade Republic…': 'Reading Trade Republic account…',
    'Leyendo saldo en efectivo…': 'Reading cash balance…', 'Leyendo cartera…': 'Reading portfolio…',
    'Descargando movimientos…': 'Downloading transactions…', 'Descargando movimientos nuevos…': 'Downloading new transactions…',
    'Sincronizando conexiones…': 'Syncing connections…', 'Crear': 'Create', 'Empieza el': 'Starts', 'conexión': 'connection', 'conexiones': 'connections',
    'Anterior': 'Previous', 'Siguiente': 'Next', 'Buscar comercio, nota…': 'Search merchant, note…',
    'Presupuestado': 'Budgeted', 'Disponible': 'Available', 'Resultado': 'Result', 'Rentabilidad': 'Return', 'Tus metas': 'Your goals', 'mes': 'month', 'Meta conseguida': 'Goal reached',
    'Conexiones': 'Connections', 'Bancos': 'Banks', 'Bancos y conexiones': 'Banks & connections', 'Configurado': 'Configured', 'Configurar': 'Configure', 'solo lectura': 'read-only', 'Añadir banco': 'Add bank', 'Buscar banco': 'Search bank', 'Bancos disponibles': 'Available banks', 'Enable Banking sin configurar': 'Enable Banking not configured', 'Configura tus credenciales para buscar bancos': 'Configure your credentials to search for banks', 'Financiación': 'Financing', 'Préstamo': 'Loan', 'Compra': 'Purchase', 'Plan mensual': 'Monthly plan', 'Hasta la meta': 'To goal', 'Simulación': 'Simulation', 'Coste total de la compra': 'Total purchase cost', 'Ejecutar todas': 'Run all', 'Los intereses son el': 'Interest is', 'de lo que pagarás al banco.': 'of what you will pay the bank.', 'Añadir regla': 'Add rule', 'Organización': 'Organisation', 'Seguridad': 'Security',
    'Datos y preferencias': 'Data & preferences', 'Más': 'More',
    'Bancos y cuentas': 'Banks & accounts', 'Recurrentes y reglas': 'Recurring & rules',
    'Datos y copias': 'Data & backups', 'Idioma y moneda': 'Language & currency',
    'Registro y acerca de': 'Log & about', 'Conectado': 'Connected', 'Sin conectar': 'Not connected',
    'Sin configurar': 'Not configured', 'categorías': 'categories', 'recurrentes': 'recurring',
    'reglas': 'rules', 'cuentas': 'accounts', 'cuenta': 'account', 'Actividad': 'Activity',
    'Nueva regla': 'New rule', 'Cuenta no encontrada': 'Account not found', 'Categoría no encontrada': 'Category not found',
    'Añade primero una cuenta': 'Add an account first', 'Borrar cuenta': 'Delete account',
    'Borrar categoría': 'Delete category', 'Borrar recurrente': 'Delete recurring',
    'Configura primero Enable Banking para poder conectar tus bancos.': 'Configure Enable Banking first to connect your banks.',
    'días': 'days', 'año': 'year', 'años': 'years',
    'Entra en': 'Go to', 'Crea una aplicación en modo': 'Create an application in',
    'Descarga el archivo .pem de clave privada y copia el Application ID.': 'Download the private key .pem file and copy the Application ID.',
    'Cuenta vinculada a': 'Account linked to', 'El saldo se actualiza con cada sincronización.': 'The balance is updated on every sync.',
    'Se exportan todos los movimientos, cuentas y categorías en un CSV legible. El archivo se guarda en claro en Descargas: guárdalo con cuidado.': 'All transactions, accounts and categories are exported to a readable CSV. The file is saved in clear text in Downloads: keep it safe.',
    'Volver': 'Back',
    'Hipoteca y ahorro': 'Mortgage & savings', 'Importar, exportar y copias de seguridad': 'Import, export and backups',
    'Cuentas': 'Accounts', 'Organización': 'Organisation', 'Aportaciones': 'Contributions',
    'Sin aportaciones todavía.': 'No contributions yet.', 'Saldo inicial': 'Initial balance', 'Ajuste': 'Adjustment',
    'Aún no tienes metas de ahorro.': 'You have no savings goals yet.', 'Crea un objetivo (viaje, fondo de emergencia…) y la app calcula cuánto guardar al mes.': 'Create a goal (trip, emergency fund…) and the app calculates how much to save each month.', 'día': 'day', 'día restante': 'day left', 'días restantes': 'days left',
    'Aún no tienes presupuestos.': 'You have no budgets yet.', 'Crea un límite mensual por categoría para controlar tus gastos.': 'Create a monthly limit per category to control your spending.', 'Mañana:': 'Tomorrow:',
    'Limpiar búsqueda': 'Clear search', 'Filtrar por cuenta': 'Filter by account', 'Todas': 'All',
    'Usar huella o rostro': 'Use fingerprint or face', 'Esperando biometría…': 'Waiting for biometrics…',
    'Desbloquear Securo Local': 'Unlock Securo Local', 'Usa tu huella o rostro': 'Use your fingerprint or face',
    'Usar PIN': 'Use PIN', 'Acceso biométrico': 'Biometric unlock',
    'Huella o rostro activados': 'Fingerprint or face enabled', 'Desbloqueo con huella o rostro': 'Unlock with fingerprint or face',
    'No disponible en este dispositivo': 'Not available on this device',
    'Desactivar': 'Disable', 'Activar': 'Enable', 'PIN actual': 'Current PIN',
    'La biometría no está disponible en este dispositivo': 'Biometrics are not available on this device',
    'Acceso biométrico desactivado': 'Biometric unlock disabled',
    'Confirma tu PIN y después tu huella o rostro. Tu PIN se guardará cifrado con una clave protegida por la biometría del dispositivo.': 'Confirm your PIN and then your fingerprint or face. Your PIN will be stored encrypted with a key protected by the device biometrics.',
    'Activar acceso biométrico': 'Enable biometric unlock', 'Confirma tu huella o rostro': 'Confirm your fingerprint or face',
    'Acceso biométrico activado': 'Biometric unlock enabled', 'Actualizar acceso biométrico': 'Update biometric unlock',
    'PIN actualizado · vuelve a activar el acceso biométrico': 'PIN updated · please enable biometric unlock again',
    'El acceso biométrico ya no es válido. Usa tu PIN.': 'Biometric unlock is no longer valid. Use your PIN.',
    'No se pudo desbloquear con biometría': 'Could not unlock with biometrics',
    'No se pudo comprobar el PIN': 'Could not verify the PIN',
    'Configura el teléfono y el PIN de Trade Republic': 'Configure your Trade Republic phone and PIN',
    'El teléfono no es válido; escríbelo como +49… o 0…': 'Invalid phone number; enter it as +49… or 0…',
    'Confirma el inicio de sesión en la app de Trade Republic y vuelve a pulsar Sincronizar': 'Confirm the login in the Trade Republic app and press Sync again',
    'Introduce el PIN de Trade Republic': 'Enter your Trade Republic PIN',
    'Pago con tarjeta': 'Card payment', 'Transferencia recibida': 'Incoming transfer',
    'Transferencia enviada': 'Outgoing transfer', 'Operación ejecutada': 'Trade executed',
    'Plan de ahorro ejecutado': 'Savings plan executed', 'Dividendos': 'Dividends', 'Dividendo': 'Dividend',
    'Intereses': 'Interest', 'Optimización fiscal': 'Tax optimisation',
    'Registro de actividad': 'Activity log', 'Ver registro': 'View log', 'Copiar': 'Copy', 'Vaciar': 'Clear',
    'Registro vaciado': 'Log cleared', 'Copiado': 'Copied', 'No hay registros todavía.': 'No log entries yet.',
    'Error de Trade Republic': 'Trade Republic error', 'No hay registros': 'No log entries', 'No se pudo copiar': 'Could not copy',
    'Guarda los últimos avisos y errores (por ejemplo de Trade Republic) para poder revisarlos o copiarlos.': 'Stores recent notices and errors (for example from Trade Republic) so you can review or copy them.',
    'Ejecutar reglas': 'Run rules', 'Ningún movimiento actualizado': 'No transactions updated',
    'No hay reglas para ejecutar': 'No rules to run',
    'Precio actual': 'Current price', 'Ganancia': 'Gain', 'Pérdida': 'Loss',
    'Balance del mes': 'Monthly balance', 'Invertido este mes': 'Invested this month',
    'Recuperado este mes': 'Recovered this month', 'Neto': 'Net',
    'Inversiones (compras)': 'Investment purchases',
    'Flujo neto del mes': 'Net cash flow this month', 'Aportado neto este mes': 'Net contributed this month',
    'Retirado neto este mes': 'Net withdrawn this month',
    'Compras − ventas e intereses del mes. Positivo: dinero que has metido en inversiones; negativo: dinero que has sacado.': 'Purchases − sales and interest for the month. Positive: money you put into investments; negative: money you took out.',
    'Inversión neta aportada este mes': 'Net invested this month', 'Inversión neta retirada este mes': 'Net withdrawn from investments this month',
    'Movimientos de inversión': 'Investment transactions', 'Sin movimientos de inversión todavía.': 'No investment transactions yet.',
    'Sin posiciones sincronizadas todavía.': 'No positions synced yet.', 'posición': 'position', 'posiciones': 'positions', 'de la cartera': 'of portfolio',
    'Total invertido': 'Total invested', 'Total vendido': 'Total sold', 'Diferencia': 'Difference',
    'Ganancia / pérdida realizada': 'Realized gain / loss', 'Ganancia / pérdida del mes': 'Gain / loss this month',
    'Resultado del mes': 'Monthly result',
    'Últimos 30 días (Trade Republic)': 'Last 30 days (Trade Republic)', 'Ver detalle': 'View details', 'Vendido': 'Sold',
    'Dividendos e intereses': 'Dividends and interest', 'Variación de cartera': 'Portfolio change',
    'Pendiente de venta': 'Pending sale', 'Ninguna': 'None', 'orden(es)': 'order(s)', 'orden': 'order', 'órdenes': 'orders',
    'No cuenta en el resultado hasta que se ejecute.': 'Not counted in the result until it is executed.',
    'Sin histórico de cartera; se muestra solo lo realizado.': 'No portfolio history available; showing realized amounts only.',
    'Analizando operaciones…': 'Analysing trades…', 'Leyendo historial de la cartera…': 'Reading portfolio history…',
    'Leyendo órdenes abiertas…': 'Reading open orders…',
    'aportado neto': 'net contributed', 'retirado neto': 'net withdrawn',
    'Diferencia = invertido − vendido. Positivo: dinero aportado a inversiones este mes; negativo: dinero retirado.': 'Difference = invested − sold. Positive: money contributed to investments this month; negative: money withdrawn.',
    'Peso en cartera': 'Portfolio weight',
    'Ventas': 'Sales', 'Sin movimientos de inversión en este mes.': 'No investment transactions this month.',
    'No hay movimientos con este filtro.': 'No transactions match this filter.',
    'Se incluirá este movimiento en el grupo:': 'This transaction will be included in the group:',
    'de ': 'of ',
    // Países
    'España': 'Spain', 'Portugal': 'Portugal', 'Francia': 'France', 'Alemania': 'Germany', 'Italia': 'Italy',
    'Países Bajos': 'Netherlands', 'Bélgica': 'Belgium', 'Irlanda': 'Ireland', 'Austria': 'Austria',
    'Finlandia': 'Finland', 'Suecia': 'Sweden', 'Dinamarca': 'Denmark', 'Noruega': 'Norway',
    'Polonia': 'Poland', 'Chequia': 'Czechia', 'Grecia': 'Greece',
    // Errores núcleo
    'No hay bóveda': 'No vault', 'Error': 'Error',
    'WebCrypto no disponible': 'WebCrypto not available',
    'Archivo de copia no válido': 'Invalid backup file', 'Formato de copia no reconocido': 'Unrecognised backup format',
    'Contraseña incorrecta o copia dañada': 'Wrong password or corrupted backup',
    'Captura nativa no disponible': 'Native screenshot not available',
    'Guardado nativo no disponible': 'Native file save not available',
    'Puente nativo no disponible': 'Native bridge not available', 'Tiempo de espera agotado': 'Timed out',
    'Clave privada PEM no válida': 'Invalid PEM private key', 'La clave debe ser una clave privada PEM': 'The key must be a PEM private key',
    'Faltan App ID o clave privada de Enable Banking': 'Enable Banking App ID or private key missing',
    'Enable Banking no devolvió la URL de autorización': 'Enable Banking did not return the authorisation URL',
    'El CSV no tiene filas de datos': 'The CSV has no data rows',
    'No se reconocen las columnas de fecha e importe': 'Date and amount columns not recognised',
    'No se encontraron movimientos OFX': 'No OFX transactions found',
    'Movimiento importado': 'Imported transaction', 'Movimiento OFX': 'OFX transaction', 'Movimiento bancario': 'Bank transaction',
    'Comprobando sesión del banco…': 'Checking bank session…', 'Descargando movimientos de ': 'Downloading transactions for ',
    'Leyendo cuenta ': 'Reading account ', ' de ': ' of ', 'Sincronización terminada': 'Sync finished',
    'La sesión del banco ha caducado. Vuelve a conectar el banco.': 'The bank session has expired. Reconnect the bank.',
    'El banco no devolvió cuentas. En modo restringido debes vincular tus cuentas en el panel de Enable Banking.': 'The bank returned no accounts. In restricted mode you must link your accounts in the Enable Banking panel.',
    'El presupuesto debe ser mayor que 0': 'Budget must be greater than 0',
    'Indica las fechas del periodo': 'Enter the period dates',
    'La fecha fin no puede ser anterior al inicio': 'The end date cannot be before the start date',
    // Categorías integradas (por si aparecen como texto suelto)
    'Alimentación': 'Food', 'Transporte': 'Transport', 'Vivienda': 'Housing', 'Suministros': 'Utilities',
    'Restaurantes': 'Restaurants', 'Compras': 'Purchases', 'Salud': 'Health', 'Ocio': 'Leisure',
    'Suscripciones': 'Subscriptions', 'Educación': 'Education', 'Viajes': 'Travel', 'Nómina': 'Salary',
    'Inversiones': 'Investments', 'Cuenta corriente': 'Checking account', 'Ahorro': 'Savings',
    'Tarjeta de crédito': 'Credit card', 'Inversión': 'Invest', 'Inversiones': 'Investments', 'Mensual': 'Monthly', 'Semanal': 'Weekly', 'Anual': 'Yearly'
  };

  // Reglas para textos dinámicos (con números, nombres, importes…)
  const rules = [
    [/^(\d+) cuentas?$/, '$1 account(s)'],
    [/^(\d+) cuentas? · (.+)$/, '$1 account(s) · $2'],
    [/^(\d+) conexión(?:es)? · (.+)$/, '$1 connection(s) · $2'],
    [/^(\d+) cuenta(?:s)? vinculada(?:s)? · (.+)$/, '$1 linked account(s) · $2'],
    [/^(\d+) movimientos? asociados?(?: · (.+))?$/, (m, n, rest) => `${n} linked transaction${n === '1' ? '' : 's'}${rest ? ' · ' + rest : ''}`],
    [/^Quedan (.+) · (\d+) días?$/, '$1 left · $2 day(s)'],
    [/^Quedan (\d+) días?$/, '$1 day(s) left'],
    [/^(\d+) día(?:s)? · (\d+) días? restantes$/, (m, a, b) => `${a} day${a === '1' ? '' : 's'} · ${b} day${b === '1' ? '' : 's'} left`],
    [/^(\d+) día(?:s)? · finalizado$/, (m, a) => `${a} day${a === '1' ? '' : 's'} · ended`],
    [/^Hoy: (.+) de (.+?)(?: \(.*\))?$/, 'Today: $1 of $2'],
    [/^(\d+)% del presupuesto total usado(?: · excedido en (.+))?$/, (m, p, over) => `${p}% of total budget used${over ? ' · over by ' + over : ''}`],
    [/^(\d+) de (\d+) transcurridos$/, '$1 of $2 elapsed'],
    [/^Disponible hoy (.+) · quedan (\d+) días?$/, 'Available today $1 · $2 day(s) left'],
    [/^Empieza el (.+)$/, 'Starts $1'],
    [/^Te has pasado hoy$/, 'You went over today'],
    [/^(\d+) mensualidades · interés (.+)$/, '$1 monthly payments · interest $2'],
    [/^En (\d+) años?$/, (m, n) => `In ${n} year${n === '1' ? '' : 's'}`],
    [/^Analizando operaciones… \((\d+)\/(\d+)\)$/, 'Analysing trades… ($1/$2)'],
    [/^No se pudo activar: (.+)$/, 'Could not enable: $1'],
    [/^Se incluirá este movimiento en el grupo: /, 'This transaction will be included in the group: '],
    [/^Se incluirá este movimiento en el grupo: (.+)$/, 'This transaction will be included in the group: $1'],
    [/^(\d+) seleccionados? · elige al menos 2$/, '$1 selected · choose at least 2'],
    [/^(\d+) seleccionados? · elige al menos otro movimiento$/, '$1 selected · choose at least one more'],
    [/^(\d+) movimientos? asociados · importe (.+)$/, '$1 linked transactions · amount $2'],
    [/^(\d+) movimientos? · importe (.+)$/, '$1 transactions · amount $2'],
    [/^Importados (\d+) movimiento\(s\)(.*)$/, (m, n, rest) => `Imported ${n} transaction(s)${rest.replace(' · ', ' · ').replace(' omitido(s)', ' skipped')}`],
    [/^Sincronizado · (\d+) cuenta\(s\), (\d+) movimiento\(s\) nuevo\(s\)(?:, (\d+) traspaso\(s\))?(?: · Trade Republic: (\d+) movimiento\(s\), (\d+) posición\(es\))?$/, (m, a, b, c, d, e) => `Synced · ${a} account(s), ${b} new transaction(s)${c ? `, ${c} transfer(s)` : ''}${d != null ? ` · Trade Republic: ${d} transaction(s), ${e} position(s)` : ''}`],
    [/^(\d+) movimiento(?:s)? recurrente(?:s)? generado(?:s)?$/, '$1 recurring transaction(s) generated'],
    [/^(\d+) traspaso(?:s)? detectado(?:s)?$/, '$1 transfer(s) detected'],
    [/^(\d+) traspaso(?:s)?$/, '$1 transfer(s)'],
    [/^Se borrará «(.+)»(?: y sus (\d+) movimiento\(s\))?(?: pasarán a «Otros»)?\. No se puede deshacer\.$/, (m, name, n) => `"${name}" will be deleted${n ? ` along with its ${n} transaction(s)` : ''}. This cannot be undone.`],
    [/^Se borrará «(.+)» y sus (\d+) movimiento\(s\) pasarán a «Otros»\.$/, '"$1" will be deleted and its $2 transaction(s) will move to "Other".'],
    [/^Se borrará «(.+)»\.?$/, '"$1" will be deleted.'],
    [/^Se dejará de sincronizar «(.+)»\. Las cuentas y movimientos ya guardados se conservarán en local\.$/, 'Syncing will stop for "$1". Already saved accounts and transactions will be kept locally.'],
    [/^No se pudo crear la bóveda: (.+)$/, 'Could not create the vault: $1'],
    [/^Error al desbloquear: (.+)$/, 'Could not unlock: $1'],
    [/^No se pudo sacar la captura: (.+)$/, 'Could not take the screenshot: $1'],
    [/^Error al importar: (.+)$/, 'Import error: $1'],
    [/^No se pudo exportar: (.+)$/, 'Could not export: $1'],
    [/^No se pudo crear la copia: (.+)$/, 'Could not create the backup: $1'],
    [/^No se pudo conectar: (.+)$/, 'Could not connect: $1'],
    [/^No se pudo conectar con Enable Banking: (.+)$/, 'Could not connect to Enable Banking: $1'],
    [/^Enable Banking: (.+)$/, 'Enable Banking: $1'],
    [/^No se pudo abrir el puerto local 8443: (.+)$/, 'Could not open local port 8443: $1'],
    [/^Error de sincronización: (.+)$/, 'Sync error: $1'],
    [/^CSV guardado en (.+)$/, 'CSV saved to $1'],
    [/^Copia guardada en (.+)$/, 'Backup saved to $1'],
    [/^No se pudo cambiar: (.+)$/, 'Could not change: $1'],
    [/^(\d+) reglas automáticas de Trade Republic creadas$/, (m, n) => `${n} automatic Trade Republic rules created`],
    [/^Trade Republic · (\d+) movimiento\(s\), (\d+) posición\(es\)$/, 'Trade Republic · $1 transaction(s), $2 position(s)'],
    [/^Recurrente guardado · (\d+) movimiento\(s\) generado\(s\)$/, 'Recurring saved · $1 transaction(s) generated'],
    [/^Traspaso asociado creado \((\d+) movimientos?\)$/, (m, n) => `Linked transfer created (${n} transaction${n === '1' ? '' : 's'})`],
    [/^Sincronizado · (.+)$/, 'Synced · $1'],
    [/^(\d+) cuenta\(s\), (\d+) movimiento\(s\) nuevo\(s\)(?:, (\d+) traspaso\(s\))?$/, (m, a, b, c) => `${a} account(s), ${b} new transaction(s)${c ? `, ${c} transfer(s)` : ''}`],
    [/^Trade Republic: (\d+) movimiento\(s\), (\d+) posición\(es\)$/, 'Trade Republic: $1 transaction(s), $2 position(s)'],
    [/^Trade Republic: (.+)$/, 'Trade Republic: $1'],
    [/^(.+): Comprobando sesión del banco…$/, '$1: Checking bank session…'],
    [/^(.+): Leyendo cuenta (\d+) de (\d+)…$/, '$1: Reading account $2 of $3…'],
    [/^(.+): Descargando movimientos de (.+)…$/, '$1: Downloading transactions for $2…'],
    [/^Leyendo cuenta (\d+) de (\d+)…$/, 'Reading account $1 of $2…'],
    [/^Descargando movimientos de (.+)…$/, 'Downloading transactions for $1…'],
    [/^Trade Republic: Descargando movimientos… \((\d+)\)$/, 'Trade Republic: Downloading transactions… ($1)'],
    [/^Trade Republic: Descargando movimientos nuevos… \((\d+)\)$/, 'Trade Republic: Downloading new transactions… ($1)'],
    [/^Descargando movimientos… \((\d+)\)$/, 'Downloading transactions… ($1)'],
    [/^Descargando movimientos nuevos… \((\d+)\)$/, 'Downloading new transactions… ($1)'],
    [/^Conexión correcta · (\d+) bancos disponibles en España$/, 'Connection OK · $1 banks available in Spain'],
    [/^Última sync: (.+)$/, 'Last sync: $1'],
    [/^Consentimiento hasta: (.+)$/, 'Consent until: $1'],
    [/^Última copia: (.+)$/, 'Last backup: $1'],
    [/^(\d+) día(?:s)? → unos (.+) por día\.$/, (m, d, amt) => `${d} day(s) → about ${amt} per day.`],
    [/^(.+) en (\d+) días? → unos (.+) por día\.$/, (m, amt, d, daily) => `${amt} over ${d} day(s) → about ${daily} per day.`],
    [/^Los intereses son el (.+) % de lo que pagarás al banco\. Coste total de la compra \(precio \+ gastos\): (.+)$/, 'Interest is $1% of what you will pay the bank. Total purchase cost (price + costs): $2'],
    [/^Llegarías alrededor de (.+) \((\d+) meses?\)\.$/, 'You would get there around $1 ($2 month(s)).'],
    [/^Tienes (.+) de (.+)\.$/, 'You have $1 of $2.'],
    [/^Periodo: /, 'Period: '],
    [/^Sincronizando bancos…$/, 'Syncing banks…'],
    [/^Editando /, 'Editing '],
    [/^(\d+) movimiento(?:s)? actualizado(?:s)?$/, '$1 transaction(s) updated'],
    [/^Tope diario = restante ÷ días que quedan/, 'Daily cap = remaining ÷ days left'],
    [/^Hoy has gastado (.+); el reparto diario se ha ajustado a (.+) para hoy y los próximos días\.$/, 'Today you spent $1; the daily share has been adjusted to $2 for today and the coming days.'],
    [/Mañana: /g, 'Tomorrow: '],
    [/Tope de hoy: /g, 'Today\'s cap: '],
    [/^Hoy has gastado (.+); has superado el tope de hoy \((.+)\)\. Mañana tendrás (.+)\/día\.$/, 'Today you spent $1; you went over today\'s cap ($2). Tomorrow you will have $3/day.'],
    [/^Has superado el presupuesto en (.+)\.$/, 'You are over budget by $1.'],
    [/^Si (descripción|beneficiario) (contiene|es igual a) → (.+)$/, (m, f, match, cat) => `If ${f === 'descripción' ? 'description' : 'payee'} ${match === 'contiene' ? 'contains' : 'equals'} → ${cat}`],
    [/^Para llegar a (.+) en ese plazo necesitas$/, 'To reach $1 in that term you need'],
    [/^Objetivo: /, 'Target: '],
    [/^Pendiente de primera sincronización$/, 'Pending first sync'],
    [/\/mes\b/g, '/month'],
    [/\/día\b/g, '/day'],
    [/^(.+) libres$/, '$1 left'],
    [/ libres\b/g, ' left'],
    [/próximo /g, 'next '],
    [/^(\d+) días?\b/g, '$1 days'],
    [/^de (.+)$/, 'of $1'],
    [/Datos de Trade Republic · última sync: /g, 'Trade Republic data · last sync: '],
    [/^Cuenta: (.+) · (\d+) posición(?:es)? · cartera (.+)$/, 'Account: $1 · $2 position(s) · portfolio $3'],
    [/^Se incluirá este movimiento en el grupo:/g, 'This transaction will be included in the group:'],
    [/Flujo neto del mes · /g, 'Net cash flow this month · '],
    [/Balance del mes · /g, 'Monthly balance · '],
    [/Tope diario = restante ÷ días que quedan/g, 'Daily cap = remaining ÷ days left'],
    [/Última sync: /g, 'Last sync: '],
    [/\bSin sincronizar\b/g, 'Not synced yet'],
    [/\bPeriodo finalizado\b/g, 'Period ended'],
    [/\bPeriodo terminado\b/g, 'Period ended'],
    [/\bDías restantes\b/g, 'Days left'],
    [/\bDisponible hoy\b/g, 'Available today'],
    [/\bGastado hoy\b/g, 'Spent today'],
    [/\bTope diario\b/g, 'Daily cap'],
    [/\bMedia por día\b/g, 'Average per day'],
    [/\bDía con más gasto\b/g, 'Highest spending day'],
    [/\bDías con gasto\b/g, 'Days with spending'],
    [/\bNº de gastos\b/g, 'Number of expenses'],
    [/\bPresupuesto total\b/g, 'Total budget'],
    [/\bDinero inicial necesario\b/g, 'Upfront cash needed'],
    [/\bGastos de compra\b/g, 'Purchase costs'],
    [/\bIntereses totales\b/g, 'Total interest'],
    [/\bTotal pagado al banco\b/g, 'Total paid to the bank'],
    [/\bImporte financiado\b/g, 'Loan amount'],
    [/\bCuota mensual estimada\b/g, 'Estimated monthly payment'],
    [/\bTotal aportado hasta la meta\b/g, 'Total contributed to goal'],
    [/\bIntereses estimados\b/g, 'Estimated interest'],
    [/\bTiempo estimado hasta la meta\b/g, 'Estimated time to goal'],
    [/\bTiempo hasta la meta\b/g, 'Time to goal'],
    [/\bTendrías ahorrado\b/g, 'You would have'],
    [/\bDe tu bolsillo\b/g, 'From your pocket'],
    [/\bIntereses generados\b/g, 'Interest earned'],
    [/\bFaltan\b/g, 'Missing'],
    [/\bQuedan\b/g, 'Left'],
    [/\bExcedido\b/g, 'Over'],
  ];

  let lang = 'es';
  function loadLang() {
    try {
      const v = localStorage.getItem(LANG_KEY);
      if (LANGS.includes(v)) lang = v;
    } catch (e) { /* sin localStorage */ }
    return lang;
  }
  loadLang();
  function getLang() { return lang; }
  function setLang(l) {
    lang = LANGS.includes(l) ? l : 'es';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* sin localStorage */ }
    return lang;
  }
  function tr(text) {
    if (lang !== 'en' || text == null) return text;
    const s = String(text);
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return s;
    const lead = m[1], core = m[2], tail = m[3];
    if (!core) return s;
    const norm = core.replace(/\s+/g, ' ');
    let out = null;
    if (Object.prototype.hasOwnProperty.call(en, norm)) out = en[norm];
    else if (Object.prototype.hasOwnProperty.call(en, core)) out = en[core];
    if (out == null) {
      out = core;
      for (let pass = 0; pass < 3; pass++) {
        let changed = false;
        for (const [re, rep] of rules) {
          if (re.test(out)) {
            const next = out.replace(re, rep);
            if (next !== out) { out = next; changed = true; }
          }
        }
        if (!changed) break;
      }
      if (out === core) return s;
    }
    return lead + out + tail;
  }
  function translateDom(root) {
    if (lang !== 'en' || !root || typeof document === 'undefined') return;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const n of nodes) {
        const t = tr(n.nodeValue);
        if (t !== n.nodeValue) n.nodeValue = t;
      }
      const els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
      for (const el of els) {
        if (el.closest && el.closest('[data-no-i18n]')) continue;
        for (const attr of ['placeholder', 'title', 'aria-label']) {
          const v = el.getAttribute(attr);
          if (v) { const t = tr(v); if (t !== v) el.setAttribute(attr, t); }
        }
      }
    } catch (e) { /* no romper la UI si falla la traducción */ }
  }
  function catName(cat) {
    if (!cat) return '';
    const def = CATS[cat.id];
    if (!def) return cat.name || '';
    if (cat.name === def.es || cat.name === def.en || !cat.name) return def[lang] || cat.name;
    return cat.name;
  }
  function accountType(type) {
    const def = ACCOUNT_TYPES[type];
    return def ? (def[lang] || def.es) : type;
  }
  function frequency(freq) {
    const def = FREQS[freq];
    return def ? (def[lang] || def.es) : freq;
  }
  function locale() { return lang === 'en' ? 'en-GB' : 'es-ES'; }
  return { LANG_KEY, LANGS, CATS, ACCOUNT_TYPES, FREQS, en, getLang, setLang, tr, translateDom, catName, accountType, frequency, locale };
});
