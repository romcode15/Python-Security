# Ejecutar y comprobar M1

Instalar Node.js 18 o posterior y ejecutar npm ci desde la carpeta del proyecto. Instalar Python 3 y Bandit con python -m pip install bandit. Si se utiliza un entorno virtual, configurar pythonSecurity.pythonPath con su ejecutable Python.

Abrir esta carpeta en VS Code y seleccionar «Ejecutar extensión (F5)». En el host de desarrollo, abrir un archivo Python o crear un documento Python sin guardar. Ejecutar «Python Security: Analizar archivo actual» desde la paleta o desde el botón del editor. El canal de salida conserva el resultado de la última solicitud publicada. Los hallazgos aparecen en el editor y en el panel Problemas, con regla, severidad, origen y CWE disponible.

Por ejemplo, analizar dos líneas con data = input() y value = eval(data). Revisar la alerta en la segunda línea. Sustituir el contenido por value = 1 y ejecutar de nuevo el comando para comprobar que se limpian los diagnósticos.

## Pruebas reproducibles

Ejecutar npm test para las pruebas unitarias y de integración. Si Bandit no está en un intérprete detectable, las pruebas reales pueden omitirse. Para exigir su ejecución, definir PYTHON_SECURITY_PYTHON con la ruta de un intérprete que tenga Bandit instalado. La suite falla si esa ruta no tiene Bandit.

Ejecutar npm run test:host para comprobar apertura de Python, activación, cambios sin guardar, rangos reales, limpieza de diagnósticos y fallo del intérprete. El ejecutor oficial descarga VS Code si no se define VSCODE_EXECUTABLE con la ruta del ejecutable instalado.

En PowerShell se puede usar la siguiente configuración antes de ejecutar las pruebas.

```powershell
$env:PYTHON_SECURITY_PYTHON = 'C:\ruta\entorno\Scripts\python.exe'
$env:VSCODE_EXECUTABLE = 'C:\ruta\Microsoft VS Code\Code.exe'
npm test
npm run test:host
```

El host usa un perfil temporal. En Windows se informa su ruta al finalizar, porque algunos recursos de VS Code pueden permanecer ocupados tras el cierre. El perfil contiene exclusivamente datos de esa prueba.

## Alcance de este incremento

M1 analiza documentos Python completos mediante una orden manual. La segmentación de código incompleto, el análisis automático y los registros históricos se incorporan en M2. Las notas de verificación de cada issue se encuentran en docs/evidencias. La ejecución satisfactoria de pruebas es evidencia técnica y la aprobación de integración se registra en los PR.
