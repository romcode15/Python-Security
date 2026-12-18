# Python Security DSR

Extensión de investigación para revisar código Python en Visual Studio Code con Bandit local. Analiza texto sin guardar, fragmentos incompletos y selecciones, presenta explicaciones, conserva versiones y exporta informes Markdown y resultados de evaluación.

## Instalar en un proyecto independiente

La versión instalable es un archivo .vsix. Sus instrucciones de uso están en [Instalación y operación](INSTALL.md). El proyecto Python del usuario necesita Python y Bandit. Node.js se utiliza para desarrollar y empaquetar la extensión.

## Preparar el entorno de desarrollo

Se requieren Visual Studio Code 1.85 o posterior, Node.js 22 o posterior para el empaquetado y Python 3 con Bandit. La verificación registrada utiliza VS Code 1.149.1, Node.js 24.13.0, Python 3.14.3 y Bandit 1.9.4. El mínimo declarado de VS Code no implica haber probado todas las versiones intermedias.

En PowerShell, desde la carpeta del repositorio, preparar un entorno local y las dependencias de desarrollo.

```powershell
npm ci
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install bandit==1.9.4
```

Configurar pythonSecurity.pythonPath con la ruta absoluta de .venv\Scripts\python.exe. Abrir el proyecto en VS Code, elegir «Ejecutar extensión (F5)» y abrir un documento Python en la ventana de desarrollo.

## Analizar y guardar informes

Ejecutar «Python Security: Analizar archivo actual» para revisar el texto vigente. «Analizar fragmento seleccionado» amplía la selección a líneas completas y conserva sus coordenadas en el editor. El modo automático se configura con pythonSecurity.trigger y pythonSecurity.debounceMs.

«Mostrar cobertura del análisis» presenta qué líneas se revisaron y cuáles quedaron fuera. «Listar hallazgos del archivo» permite elegir con teclado una alerta y consultar su explicación y recomendación. El atajo de la lista es Ctrl+Alt+Shift+H.

Después de cada análisis vigente se crea o actualiza automáticamente un informe junto al archivo Python. Por ejemplo, app.py genera app.py-informe-seguridad.md. Los análisis posteriores del mismo archivo actualizan ese mismo Markdown, incluidos resultados sin alertas, parciales y fallidos. Los análisis cancelados o desactualizados conservan el informe anterior. Una selección actualiza el informe con su alcance explícito. Los archivos de distintas carpetas conservan informes independientes. Los documentos sin ruta necesitan guardarse como .py antes de poder crear un informe automático.

«Exportar informe Markdown» permite guardar una copia del resultado vigente del archivo o de la selección en el destino elegido. Si el contenido cambió, solicita un análisis nuevo. Cancelar el diálogo conserva el destino sin cambios. Una ejecución fallida se identifica como fallo en el informe.

«Comparar hallazgos con la versión anterior» contrasta dos contenidos distintos y abre sus instantáneas cuando existen. La desaparición de una alerta requiere comprobación independiente de la corrección.

## Evaluar un corpus

«Evaluar conjunto de casos etiquetados» permite seleccionar una carpeta con etiquetas.json. También se puede ejecutar desde la terminal.

```powershell
$env:PYTHON_SECURITY_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
npm run evaluate -- --python "$env:PYTHON_SECURITY_PYTHON" --out ".\resultados-locales"
```

Se generan JSON y CSV con una fila por caso y sus estados, cobertura, tiempos, hashes y exclusiones. Las métricas primarias usan únicamente ejecuciones completas con cobertura del 100 %. Las ejecuciones parciales, sin cobertura y fallidas permanecen identificadas fuera del denominador.

El corpus incluido contiene 16 casos sintéticos preparados con Codex. Su procedencia y etiquetas propuestas están registradas en el manifiesto. Su uso como referencia científica requiere revisión independiente. Las plantillas del protocolo no contienen respuestas de participantes.

## Configuración

| Ajuste | Valor inicial | Efecto |
| --- | --- | --- |
| pythonSecurity.pythonPath | vacío | Detecta Python automáticamente o utiliza la ruta configurada. |
| pythonSecurity.timeoutMs | 20000 | Límite de cada solicitud de análisis en milisegundos. |
| pythonSecurity.trigger | edicion | Permite edicion, guardado o manual. |
| pythonSecurity.debounceMs | 1000 | Pausa de escritura, configurable entre 100 y 10000 ms. |
| pythonSecurity.logDirectory | vacío | Utiliza el almacenamiento local de la extensión o la carpeta elegida. |
| pythonSecurity.saveSnapshots | true | Conserva copias locales del código para comparar versiones. |
| pythonSecurity.autoReport | true | Crea y actualiza el Markdown junto al archivo Python después de cada análisis vigente. |

Las instantáneas pueden contener código sensible. Desactivar saveSnapshots evita nuevas copias, sin borrar las anteriores. La extensión analiza localmente el código y no ejecuta los fragmentos durante el análisis estático.

## Verificación reproducible

```powershell
$env:PYTHON_SECURITY_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
npm test
npm run test:host
```

La suite completa requiere Bandit y el corpus. Definir PYTHON_SECURITY_PYTHON evita que una detección alternativa oculte su ausencia. El ejecutor del host descarga VS Code mediante @vscode/test-electron cuando VSCODE_EXECUTABLE no apunta a una instalación local.

La suite registrada pasó 74 pruebas sin fallos ni omisiones. La verificación de instalación de la versión 0.1.1 se documenta en el issue #55. El ensayo previo del host real terminó con código 0. Los ensayos cubren análisis, cobertura, selección, edición, versiones, métricas, exportación y diagnósticos. Los perfiles temporales del host permanecen en Windows cuando el cierre mantiene recursos ocupados.

## Documentación y evidencia

- [Alcance y criterios de aceptación](docs/requisitos.md)
- [Arquitectura modular](docs/arquitectura.md)
- [Desarrollo de M1](docs/desarrollo.md)
- [Uso de M2](docs/m2.md)
- [Corpus y evaluación](evaluation/README.md)
- [Protocolo de revisión y correcciones](docs/protocolo-evaluacion.md)
- [Trazabilidad de requisitos, issues y pruebas](docs/trazabilidad.md)
- [Evidencias por issue](docs/evidencias)
- [Milestones](https://github.com/romcode15/Python-Security/milestones)
- [Tablero Kanban](https://github.com/users/romcode15/projects/4)

El trabajo se integra por issue y se revisa mediante PR. Las asignaciones, la autoría de commits y las aprobaciones son registros distintos. Los PR acumulativos se integran en main conservando los commits individuales de cada issue.

## Empaquetar la extensión

Ejecutar npm run package:vsix para generar dist/python-security-dsr-0.1.1.vsix. El instalador excluye ejemplos, corpus, pruebas y documentación de desarrollo. Esos recursos permanecen en el repositorio.
