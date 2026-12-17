# Verificación de la extensión instalada

La actividad de operación se registra en el issue #52, después de los tres incrementos de construcción. Su objetivo es comprobar la instalación y el uso desde un proyecto Python independiente.

## Alcance del instalador

npm run package:vsix genera dist/python-security-dsr-0.1.0.vsix con el empaquetador oficial @vscode/vsce 4.1.1. El empaquetado requiere Node.js 22 o posterior. El uso de la extensión instalada requiere VS Code y un intérprete Python con Bandit.

.vscodeignore mantiene una lista explícita de archivos de ejecución. El paquete inspeccionado contiene 28 entradas, incluidos los metadatos del formato VSIX. Los módulos JavaScript de src, el segmentador Python y las instrucciones de instalación están incluidos. Los ejemplos, corpus, pruebas, documentación de desarrollo y node_modules quedan fuera del paquete.

Los ejemplos y casos etiquetados se conservan en el repositorio para reproducir la investigación. No es necesario copiarlos al proyecto del usuario.

## Procedimiento reproducible

Desde el repositorio, ejecutar npm ci y npm run package:vsix. Inspeccionar el paquete con el intérprete Python mediante scripts/inspect-vsix.py y conservar su SHA-256. El hash identifica el archivo exacto ensayado y debe verificarse al generar otra distribución.

Preparar un proyecto Python en otra carpeta, con un archivo .py y un entorno que tenga Bandit. Configurar pythonSecurity.pythonPath y los demás ajustes en .vscode/settings.json de ese proyecto.

Para reproducir la prueba automatizada de instalación, definir PYSEC_WORKSPACE con la carpeta independiente y VSCODE_EXECUTABLE con el ejecutable de VS Code. Ejecutar npm run test:installed.

El ejecutor instala el VSIX en un perfil aislado. Un arnés separado ejecuta las comprobaciones mediante la API de VS Code. La extensión objeto de prueba se carga desde la carpeta extensions del perfil y su contexto se comprueba como ExtensionMode.Production. El arnés no contiene los módulos de Python Security y el proyecto abierto no contiene su código fuente.

La ejecución conserva el resultado JSON y la salida completa del host en una carpeta temporal identificada en la consola. El resumen portable se guarda en dist/installed-evidence.json cuando se repite el ensayo. El perfil de prueba se conserva en Windows para evitar eliminar recursos aún ocupados y para permitir inspeccionar su evidencia.

## Resultado observado

La ejecución realizada entre el 17 de diciembre de 2026 a las 01:06:13 y las 01:06:33 UTC corresponde al 16 de diciembre entre las 20:06:13 y las 20:06:33 en Ecuador continental.

Se utilizó Windows, VS Code 1.149.1, Python 3.14.3 y Bandit 1.9.4. La versión instalada fue grupo2-dsr.python-security-dsr 0.1.0.

Se comprobaron la activación automática, el análisis del proyecto independiente, cambios sin guardar, diagnósticos, comparación entre versiones, instantáneas, fragmentos incompletos con sangría, cobertura, informes Markdown y un fallo por intérprete inexistente. La ejecución del host finalizó con código 0.

El mismo paquete se instaló posteriormente mediante la CLI en el perfil habitual de VS Code y su identificador y versión aparecieron en la lista de extensiones instaladas. El proyecto de demostración conserva una función con eval de forma intencional para provocar una alerta al abrir app.py.

## Identidad del paquete

El archivo probado tiene 40.649 bytes. Su SHA-256 es 636d2d4b5c8cef45be3d5b265057d87158a76c5598dbfa82e55d2b95e5b3b9f0.

El resultado portable está en evidencias/operacion-instalado.json. Las rutas del equipo se sustituyen por referencias del entorno aislado. Las fechas, versiones, comprobaciones y hash del paquete proceden de la ejecución real.

Esta evidencia acredita instalación y operación en el escenario controlado. La evaluación con participantes y el contraste independiente de las correcciones requieren el procedimiento definido en el protocolo de investigación.

## Regresión del repositorio

La comprobación posterior del repositorio detectó una discrepancia entre los hashes almacenados en el manifiesto y los archivos versionados del corpus. El issue #53 documenta su corrección y conserva los valores anteriores. Tras corregir el manifiesto, npm test terminó con 66 pruebas superadas, 0 fallos y 0 omisiones. Los archivos Python del corpus y el paquete VSIX ensayado no cambiaron.