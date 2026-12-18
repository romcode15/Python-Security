# Verificación del issue #55

La versión 0.1.1 crea o actualiza automáticamente un informe junto a cada archivo Python analizado en el editor. El destino conserva el nombre completo: app.py genera app.py-informe-seguridad.md. Los análisis manuales, automáticos y de selecciones usan el mismo destino por archivo y el informe identifica su alcance.

## Integración

El controlador entrega únicamente resultados vigentes al escritor de informes. Las escrituras se serializan por destino, se preparan en un archivo temporal y se comprueba de nuevo la vigencia antes de reemplazar el Markdown. Las cancelaciones y los resultados descartados no sustituyen el informe anterior. Un identificador del documento en un comentario Markdown permite comprobar la pertenencia del informe antes de actualizarlo; un Markdown ajeno se conserva.

Los fallos del motor y los tiempos agotados generan un informe de error. Un fallo de escritura avisa sin transformar un resultado correcto del motor en un análisis fallido. Se mantiene la exportación manual. pythonSecurity.autoReport está habilitado de forma predeterminada. Un documento sin ruta debe guardarse antes de tener un destino automático.

## Verificación observada

npm test finalizó con código 0: 74 pruebas superadas, sin fallos ni omisiones, en 23.155,7625 ms. Ocho pruebas nuevas cubren creación, actualización con alertas y sin ellas, independencia entre archivos y carpetas, selecciones parciales, fallos y tiempo agotado, cancelación, vigencia, escrituras simultáneas, permisos, Markdown ajeno, configuración y documentos sin ruta.

El VSIX se instaló en un perfil aislado de VS Code 1.151.0. El proyecto independiente utilizó Python 3.14.3 y Bandit 1.9.4 en su propio entorno virtual. La extensión cargó desde extensions con ExtensionMode.Production. La prueba ejecutada entre 2026-12-18T00:04:56.486Z y 2026-12-18T00:05:16.776Z corresponde al 17 de diciembre de 2026 entre las 19:04:56 y las 19:05:16 en Ecuador continental.

Se superaron nueve grupos de comprobaciones, incluida la creación sin diálogo, actualización del mismo archivo al corregir el código, contenido sin guardar, selección parcial, informe de fallo, comparación de versiones e independencia de archivos homónimos en distintas carpetas. El host finalizó con código 0. El resumen portable, con fechas, versiones y hash del archivo real, está en issue-55-instalacion.json. Las rutas del entorno de prueba se sustituyen por referencias portables.

## Paquete distribuido

El instalador python-security-dsr-0.1.1.vsix contiene 29 entradas y ocupa 42.839 bytes. SHA-256: 3eed79aff3ca1424876d8b1fc3bb2f7bb7773eaed7865177c1ca5df90859d829.

El mismo paquete probado se instaló en el perfil habitual de VS Code y la CLI confirmó grupo2-dsr.python-security-dsr@0.1.1. Una ventana de VS Code que ya estaba abierta debe recargarse para activar la actualización.

La verificación técnica se realizó con asistencia de Codex y publicación de romcode15. Los resultados describen funcionamiento técnico; la evaluación con participantes sigue el protocolo de investigación.
