'use strict';
/**
 * Explicaciones y recomendaciones revisables por regla (REQ-04).
 * Las recomendaciones orientan la corrección; el desarrollador decide si y cómo aplicarlas
 * (el prototipo no aplica correcciones automáticas).
 */
const K = (title, explanation, recommendation) => ({title, explanation, recommendation});

const SUBPROCESS_IMPORT = K(
  'Importación de módulo con riesgo de ejecución de comandos',
  'El módulo permite ejecutar procesos del sistema. Importarlo no es una vulnerabilidad por sí mismo, pero obliga a revisar cómo se construyen los comandos.',
  'Verifica que los comandos se pasen como lista de argumentos, sin shell=True, y que ningún argumento provenga sin validar de la entrada del usuario.');

const XML_PARSER = K(
  'Analizador XML vulnerable a entidades externas',
  'Los analizadores XML de la biblioteca estándar pueden procesar entidades externas o expansiones masivas (XXE, «billion laughs») si reciben XML no confiable.',
  'Usa el paquete defusedxml (por ejemplo, defusedxml.ElementTree.fromstring) para procesar XML de origen externo.');

const INSECURE_PROTOCOL = K(
  'Protocolo de red sin cifrado',
  'El protocolo transmite credenciales y datos en texto claro, por lo que pueden ser interceptados.',
  'Sustitúyelo por una alternativa cifrada (SSH/SFTP con paramiko, FTPS con ftplib.FTP_TLS o HTTPS).');

const HARDCODED_PASSWORD = K(
  'Credencial escrita en el código',
  'Una contraseña, clave o token incluido en el código queda expuesto en el repositorio, en copias y en el historial de versiones.',
  'Lee el secreto desde una variable de entorno o un gestor de secretos (por ejemplo, os.environ["APP_PASSWORD"]) y revoca la credencial si ya se publicó.');

const SHELL_TRUE = K(
  'Ejecución de comandos mediante el shell',
  'Con shell=True el comando lo interpreta el shell del sistema; si contiene datos externos, un atacante puede inyectar comandos adicionales (CWE-78).',
  'Pasa el comando como lista de argumentos sin shell, por ejemplo subprocess.run(["ls", ruta], check=True), y valida los argumentos que provengan del usuario.');

const RULES = {
  B101: K('Uso de assert para validar condiciones',
    'Las sentencias assert se eliminan al ejecutar Python con optimización (-O), por lo que una validación de seguridad basada en assert puede desaparecer.',
    'Sustituye assert por una comprobación explícita que lance una excepción, por ejemplo: if not condicion: raise PermissionError(...).'),
  B102: K('Uso de exec()',
    'exec() ejecuta código arbitrario; si el texto proviene del usuario o de una fuente externa, permite ejecutar código malicioso.',
    'Elimina exec() y resuelve el caso con estructuras explícitas (diccionarios de funciones, importlib, analizadores dedicados).'),
  B103: K('Permisos de archivo demasiado amplios',
    'Asignar permisos como 0o777 permite que otros usuarios del sistema lean o modifiquen el archivo.',
    'Usa los permisos mínimos necesarios, por ejemplo 0o600 para archivos privados o 0o644 para archivos de solo lectura públicos.'),
  B104: K('Servicio escuchando en todas las interfaces',
    'Enlazar a 0.0.0.0 expone el servicio a cualquier red accesible, no solo a la máquina local.',
    'Enlaza a 127.0.0.1 durante el desarrollo y define la dirección de producción mediante configuración.'),
  B105: HARDCODED_PASSWORD,
  B106: HARDCODED_PASSWORD,
  B107: HARDCODED_PASSWORD,
  B108: K('Uso de un directorio temporal predecible',
    'Rutas fijas como /tmp/archivo pueden ser creadas o sustituidas por otro usuario (condición de carrera, enlace simbólico).',
    'Usa tempfile.NamedTemporaryFile() o tempfile.mkdtemp(), que crean nombres únicos con permisos restringidos.'),
  B110: K('Excepción ignorada con pass',
    'Un bloque except que solo contiene pass oculta errores, incluidos fallos de seguridad, y dificulta el diagnóstico.',
    'Captura excepciones específicas y regístralas o trátalas explícitamente.'),
  B112: K('Excepción ignorada con continue',
    'Un bloque except que solo contiene continue oculta errores dentro de un bucle.',
    'Captura excepciones específicas y registra el error antes de continuar.'),
  B113: K('Petición HTTP sin tiempo límite',
    'Sin timeout, una petición puede quedar bloqueada indefinidamente y agotar los recursos de la aplicación (denegación de servicio).',
    'Indica siempre un tiempo límite, por ejemplo requests.get(url, timeout=10).'),
  B201: K('Flask con depuración activada',
    'El modo debug de Flask expone una consola interactiva que permite ejecutar código arbitrario en el servidor.',
    'Desactiva debug en cualquier despliegue (app.run(debug=False)) y contrólalo mediante una variable de entorno solo para desarrollo local.'),
  B202: K('Extracción de archivos tar sin validar',
    'tarfile.extractall() puede escribir fuera del directorio de destino si el archivo contiene rutas como ../ (path traversal).',
    'Valida cada miembro antes de extraerlo o usa extractall(filter="data") en Python 3.12 o superior.'),
  B301: K('Deserialización insegura con pickle',
    'pickle puede ejecutar código arbitrario al deserializar datos; si los datos provienen de una fuente no confiable, el atacante controla la ejecución (CWE-502).',
    'Usa un formato de datos sin ejecución de código, como json, para datos externos; reserva pickle para datos generados y firmados por la propia aplicación.'),
  B302: K('Deserialización con marshal',
    'marshal no está diseñado para datos no confiables y puede provocar comportamientos inesperados al cargarlos.',
    'Usa json u otro formato seguro para intercambiar datos.'),
  B303: K('Función hash criptográficamente débil',
    'MD5 y SHA-1 tienen colisiones conocidas y no deben usarse con fines de seguridad.',
    'Usa hashlib.sha256() para integridad y hashlib.scrypt(), bcrypt o argon2 para contraseñas.'),
  B304: K('Algoritmo de cifrado inseguro',
    'Algoritmos como DES, RC4 o Blowfish se consideran rotos o insuficientes.',
    'Usa AES-GCM o ChaCha20-Poly1305 mediante la biblioteca cryptography.'),
  B305: K('Modo de cifrado inseguro',
    'El modo ECB cifra bloques iguales de la misma forma y revela patrones de los datos.',
    'Usa un modo autenticado como GCM.'),
  B306: K('Uso de tempfile.mktemp()',
    'mktemp() devuelve un nombre que otro proceso puede ocupar antes de que se cree el archivo (condición de carrera).',
    'Usa tempfile.mkstemp() o tempfile.NamedTemporaryFile().'),
  B307: K('Uso de eval()',
    'eval() ejecuta el texto como código Python; con datos del usuario permite ejecutar código arbitrario.',
    'Si solo necesitas convertir literales, usa ast.literal_eval(); en otro caso, interpreta la entrada de forma explícita sin ejecutar código.'),
  B308: K('Marcado de contenido como seguro (mark_safe)',
    'mark_safe desactiva el escape automático de HTML y puede introducir XSS si el contenido incluye datos del usuario.',
    'Evita mark_safe con datos externos; usa format_html() o deja que la plantilla escape el contenido.'),
  B310: K('Apertura de URL sin restringir el esquema',
    'urllib.request.urlopen acepta esquemas como file://, lo que puede permitir leer archivos locales si la URL proviene del usuario.',
    'Valida que el esquema sea http o https antes de abrir la URL, o usa requests con validación explícita.'),
  B311: K('Generador aleatorio no criptográfico',
    'El módulo random es predecible y no debe usarse para tokens, contraseñas o claves.',
    'Usa el módulo secrets, por ejemplo secrets.token_urlsafe(32) o secrets.randbelow(n).'),
  B312: INSECURE_PROTOCOL,
  B313: XML_PARSER, B314: XML_PARSER, B315: XML_PARSER, B316: XML_PARSER, B317: XML_PARSER,
  B318: XML_PARSER, B319: XML_PARSER, B320: XML_PARSER,
  B321: INSECURE_PROTOCOL,
  B323: K('Conexión HTTPS sin verificación de certificado',
    'ssl._create_unverified_context desactiva la verificación del certificado y permite ataques de intermediario.',
    'Usa ssl.create_default_context() y mantén la verificación activada.'),
  B324: K('Función hash débil con fines de seguridad',
    'MD5 y SHA-1 tienen colisiones conocidas; usarlos para contraseñas o firmas permite falsificarlas (CWE-327).',
    'Usa hashlib.sha256() para integridad y una función de derivación lenta (hashlib.scrypt, bcrypt o argon2) para contraseñas. Si el hash no es de seguridad, indícalo con usedforsecurity=False.'),
  B401: INSECURE_PROTOCOL,
  B402: INSECURE_PROTOCOL,
  B403: K('Importación de pickle',
    'Importar pickle no es inseguro por sí mismo, pero su uso con datos no confiables permite ejecutar código.',
    'Comprueba que pickle solo cargue datos generados por la propia aplicación; para datos externos usa json.'),
  B404: SUBPROCESS_IMPORT,
  B405: XML_PARSER, B406: XML_PARSER, B407: XML_PARSER, B408: XML_PARSER, B409: XML_PARSER, B410: XML_PARSER,
  B411: K('Importación de xmlrpc',
    'xmlrpc es vulnerable a ataques con XML malicioso.',
    'Usa defusedxml.xmlrpc.monkey_patch() o evita exponer servicios XML-RPC.'),
  B413: K('Importación de pyCrypto',
    'pyCrypto está abandonado y tiene vulnerabilidades conocidas.',
    'Usa la biblioteca cryptography o pycryptodome.'),
  B415: K('Importación de pyghmi (IPMI)',
    'IPMI transmite información sensible con protecciones débiles.',
    'Usa un protocolo de administración cifrado.'),
  B501: K('Petición sin verificación de certificado',
    'verify=False desactiva la validación TLS y permite que un intermediario lea o modifique el tráfico (CWE-295).',
    'Elimina verify=False; si usas una CA propia, indica su ruta con verify="/ruta/ca.pem".'),
  B502: K('Versión de SSL/TLS insegura', 'Las versiones antiguas de SSL/TLS tienen vulnerabilidades conocidas.', 'Usa ssl.create_default_context() y exige TLS 1.2 o superior.'),
  B503: K('Versión de SSL/TLS insegura por defecto', 'La función usa por defecto una versión de protocolo insegura.', 'Indica explícitamente TLS 1.2 o superior.'),
  B504: K('SSL sin versión especificada', 'Sin versión explícita puede negociarse un protocolo inseguro.', 'Usa ssl.create_default_context().'),
  B505: K('Clave criptográfica demasiado corta', 'Las claves cortas pueden romperse por fuerza bruta.', 'Usa al menos 2048 bits para RSA/DSA y 224 bits para curvas elípticas.'),
  B506: K('Carga insegura de YAML',
    'yaml.load con el cargador por defecto puede construir objetos Python arbitrarios y ejecutar código.',
    'Usa yaml.safe_load() o yaml.load(datos, Loader=yaml.SafeLoader).'),
  B507: K('SSH sin verificación de la clave del host',
    'Aceptar automáticamente claves desconocidas permite ataques de intermediario.',
    'Usa RejectPolicy y carga las claves conocidas con load_system_host_keys().'),
  B508: K('Versión insegura de SNMP', 'SNMP v1/v2 no cifra la comunicación.', 'Usa SNMPv3 con autenticación y cifrado.'),
  B509: K('SNMP con criptografía débil', 'La configuración SNMP no usa cifrado robusto.', 'Configura SNMPv3 con authPriv.'),
  B601: K('Comando remoto con posible inyección (paramiko)',
    'exec_command ejecuta el texto en un shell remoto; si incluye datos externos, permite inyectar comandos.',
    'Valida estrictamente los argumentos y escápalos con shlex.quote().'),
  B602: SHELL_TRUE,
  B603: K('Ejecución de proceso sin shell',
    'La llamada no usa shell, lo cual es correcto; Bandit lo señala para que revises si algún argumento proviene de datos no confiables.',
    'Confirma que el ejecutable y sus argumentos están validados o provienen de valores fijos.'),
  B604: SHELL_TRUE,
  B605: K('Ejecución de comandos con shell (os.system / os.popen)',
    'Estas funciones siempre pasan el comando al shell; cualquier dato externo concatenado permite inyección de comandos.',
    'Sustitúyelas por subprocess.run([...], check=True) con una lista de argumentos.'),
  B606: K('Inicio de proceso sin shell',
    'La llamada inicia un proceso; Bandit la señala para revisar el origen de sus argumentos.',
    'Valida el ejecutable y los argumentos antes de lanzar el proceso.'),
  B607: K('Ejecutable con ruta parcial',
    'Invocar un programa sin ruta absoluta depende del PATH; un atacante con control del PATH puede sustituirlo.',
    'Usa la ruta absoluta del ejecutable o resuélvela con shutil.which() y valida el resultado.'),
  B608: K('Consulta SQL construida con texto',
    'Construir SQL concatenando o formateando cadenas permite inyección SQL si algún valor proviene del usuario (CWE-89).',
    'Usa consultas parametrizadas, por ejemplo cursor.execute("SELECT * FROM t WHERE id = ?", (id_usuario,)).'),
  B609: K('Comodín en comando del sistema', 'Los comodines (*) en comandos pueden interpretarse como opciones si existen archivos con nombres maliciosos.', 'Evita comodines; enumera los archivos explícitamente.'),
  B610: K('Uso de extra() en Django', 'extra() inserta SQL sin parametrizar.', 'Usa expresiones del ORM o params= para los valores.'),
  B611: K('Uso de RawSQL en Django', 'RawSQL con valores concatenados permite inyección SQL.', 'Pasa los valores mediante el argumento params.'),
  B612: K('logging.config.listen()', 'Permite recibir configuración por red que puede ejecutar código.', 'Evita listen() o restrínjelo con el parámetro verify.'),
  B613: K('Caracteres de control bidireccional (Trojan Source)', 'El código contiene caracteres Unicode que hacen que se vea distinto de como se ejecuta.', 'Elimina los caracteres de control bidireccional.'),
  B614: K('Carga insegura de modelos PyTorch', 'torch.load usa pickle y puede ejecutar código al cargar un modelo no confiable.', 'Usa torch.load(..., weights_only=True) o el formato safetensors.'),
  B701: K('Plantillas Jinja2 sin escape automático',
    'Con autoescape=False, los datos del usuario se insertan como HTML y permiten XSS (CWE-79).',
    'Crea el entorno con autoescape=select_autoescape() o autoescape=True.'),
  B702: K('Plantillas Mako sin escape', 'Mako no escapa HTML por defecto, lo que puede provocar XSS.', 'Aplica el filtro h o configura default_filters=["h"].'),
  B703: K('mark_safe en Django', 'Desactiva el escape de HTML y puede introducir XSS.', 'Usa format_html() con los datos como argumentos.'),
  B704: K('Markup de markupsafe con datos externos', 'Markup() marca el texto como seguro sin escaparlo, lo que puede introducir XSS.', 'Usa markupsafe.escape() con los datos del usuario.')
};

const DEFAULT = (finding) => K(
  finding.message,
  `El analizador ${finding.analyzer} señala esta operación como potencialmente insegura: ${finding.message}`,
  finding.documentation
    ? 'Revisa la documentación de la regla (enlace en el código del diagnóstico) y aplica la alternativa segura que corresponda antes de aceptar el código.'
    : 'Revisa la operación señalada y aplica una alternativa segura antes de aceptar el código.');

/** Devuelve {title, explanation, recommendation} para un hallazgo en el formato común. */
function describeFinding(finding) {
  return RULES[finding.rule] || DEFAULT(finding);
}

const SEVERITY_LABEL = {HIGH: 'ALTA', MEDIUM: 'MEDIA', LOW: 'BAJA', UNDEFINED: 'NO DEFINIDA'};

module.exports = {describeFinding, SEVERITY_LABEL};
