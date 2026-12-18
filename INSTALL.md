# Instalar y usar Python Security DSR

## Instalación local

Obtener el archivo python-security-dsr-0.1.1.vsix. En VS Code, abrir Extensiones, seleccionar «Instalar desde VSIX» y elegir el archivo. También se puede usar la terminal.

```powershell
code --install-extension "C:\ruta\python-security-dsr-0.1.1.vsix"
```

Después de instalar, abrir la carpeta del proyecto Python que se desea revisar. El proyecto puede estar en cualquier ubicación local y no necesita contener los archivos fuente de la extensión.

## Preparar Python y Bandit

La extensión utiliza un intérprete Python con Bandit. Desde la carpeta de un proyecto, se puede crear un entorno virtual propio.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install bandit==1.9.4
```

En la configuración del espacio de trabajo de VS Code, buscar pythonSecurity.pythonPath y elegir la ruta absoluta de ese intérprete. Por ejemplo, en .vscode/settings.json del proyecto independiente.

```json
{
  "pythonSecurity.pythonPath": "C:\\proyectos\\mi-api\\.venv\\Scripts\\python.exe",
  "pythonSecurity.trigger": "edicion",
  "pythonSecurity.debounceMs": 1000
}
```

Al abrir un archivo .py, la extensión se activa y analiza tras la pausa de escritura configurada. La paleta de comandos contiene las opciones bajo Python Security.

## Flujo de revisión

Consultar los diagnósticos en el editor y en el panel Problemas. Ejecutar Analizar archivo actual para una revisión manual o Analizar fragmento seleccionado para limitar el alcance. Mostrar cobertura del análisis informa qué líneas quedaron fuera y por qué.

Listar hallazgos del archivo presenta la lista accesible mediante teclado y el atajo Ctrl+Alt+Shift+H. Las explicaciones y recomendaciones sirven de apoyo a la revisión. El desarrollador aplica las modificaciones.

Comparar hallazgos con la versión anterior requiere dos contenidos distintos analizados del mismo documento. La extensión conserva hashes y, cuando saveSnapshots está habilitado, copias locales para abrir diferencias.

Después de cada análisis vigente se guarda automáticamente un Markdown junto al archivo Python. app.py genera app.py-informe-seguridad.md. Los análisis manuales, automáticos y de selecciones actualizan ese mismo informe con la versión, fecha, alcance, cobertura y hallazgos más recientes. Si se corrigen las alertas, el informe pasa a mostrar el resultado sin hallazgos; si falla el motor, identifica el error. Los archivos homónimos en distintas carpetas tienen informes separados.

Los análisis cancelados o desactualizados no reemplazan el informe. El Markdown no se abre automáticamente. Los documentos que aún no tienen una ruta necesitan guardarse primero como archivo Python. Los cambios sin guardar en un archivo que ya tiene ruta sí se incluyen.

pythonSecurity.autoReport está activado de forma predeterminada y puede deshabilitarse. Si no hay permiso de escritura o el destino contiene un Markdown ajeno, se muestra un aviso y se conserva el resultado del análisis. No se reemplaza contenido ajeno.

Exportar informe Markdown permite guardar una copia adicional en el destino elegido. El informe distingue análisis completo, parcial y fallido. La ausencia de alertas no demuestra la ausencia de vulnerabilidades.

## Datos y configuración

La extensión ejecuta el análisis localmente. Las instantáneas pueden conservar código sensible en la carpeta de registros. Configurar pythonSecurity.saveSnapshots como false evita nuevas copias. Cambiar esa opción no elimina las anteriores.

El corpus, los ejemplos y las pruebas de investigación están en el repositorio. El instalador contiene únicamente los módulos de ejecución, el segmentador Python y las instrucciones de uso.

## Lenguajes de implementación

Los módulos de src están escritos en JavaScript y se ejecutan en el host de extensiones de VS Code. python/segmenter.py recupera los bloques sintácticamente válidos. Bandit se ejecuta como otro proceso del intérprete Python configurado.

El lenguaje del código que la extensión analiza es Python. No es necesario que el proyecto del usuario contenga JavaScript.
