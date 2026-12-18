# Alcance y criterios de aceptación

El artefacto es una extensión de Visual Studio Code para revisar código Python mediante análisis estático local. El estudio se centra en código generado por IA. La procedencia se declara al incorporar cada caso al conjunto de evaluación. La extensión puede revisar el texto del editor sin conocer su origen.

El análisis abarca archivos, cambios sin guardar y fragmentos seleccionados. La extensión presenta posibles debilidades, explica los hallazgos y permite comparar versiones. Quedan fuera la detección automática de autoría, otros lenguajes y editores, la ejecución del código analizado, los ataques y la aplicación automática de correcciones.

## Cómo verificar los requisitos

Los talleres de requisitos y diseño del Grupo 2 definen REQ-01 a REQ-08. El informe Markdown amplía el alcance con REQ-09. Los criterios siguientes describen el comportamiento esperado. Para aceptar una implementación habrá que contrastar el resultado observado con el esperado en una versión identificable.

### REQ-01. Código incompleto y cobertura

**Alcance.** Revisar las partes válidas de un fragmento y conservar la numeración del documento.

**Criterio de aceptación.** Seleccionar las líneas 4 y 5 de un archivo de prueba. La primera contiene una asignación válida y la segunda, una expresión sin terminar. Debe mostrarse un análisis parcial con 50 % de cobertura, la línea 4 analizada y la 5 omitida por error de sintaxis. Si se selecciona solo la línea 5, debe indicarse que no hubo cobertura.

**En el estudio.** Medir la proporción de líneas revisadas y la detección de hallazgos esperados según el grado de completitud. Registrar las omisiones por separado.

### REQ-02. Activación, vigencia y latencia

**Alcance.** Permitir el análisis manual del texto vigente y el automático tras una pausa configurable, sin bloquear la edición.

**Criterio de aceptación.** Con una pausa de 1.000 ms, simular dos ediciones separadas por 300 ms. El análisis automático debe esperar la pausa completa desde la última edición. Si se vuelve a editar durante el análisis, la respuesta anterior no debe publicarse. El comando manual debe leer los cambios sin guardar y el registro debe distinguir espera, procesamiento y tiempo total hasta la publicación.

**En el estudio.** Comparar la distribución de la latencia hasta la publicación entre tamaños de documento y configuraciones de pausa. La duración del motor cubre solo una parte de esa latencia.

### REQ-03. Localización y procedencia de las alertas

**Alcance.** Asociar cada diagnóstico al rango original, la regla y el analizador. Mostrar el identificador CWE cuando exista una correspondencia documentada.

**Criterio de aceptación.** Usar una selección con sangría y una alerta cuya ubicación sea conocida. Comparar la línea y las columnas del editor con las del documento completo. Deben coincidir el rango, la regla, el analizador y el CWE de referencia. Repetir sin CWE en la entrada y verificar que no se invente una categoría.

**En el estudio.** Contar las coincidencias con las ubicaciones y categorías etiquetadas, distinguiendo errores de posición y de clasificación.

### REQ-04. Explicaciones y accesibilidad

**Alcance.** Facilitar la revisión con teclado, texto y señales visuales. El desarrollador decide si modifica el código.

**Criterio de aceptación.** Con al menos un diagnóstico publicado, abrir la lista y consultar su detalle usando solo el teclado. Deben estar disponibles la severidad escrita, una señal visual adicional, la explicación y una recomendación revisable. La consulta debe dejar el texto intacto.

**En el estudio.** Comparar el tiempo por caso y la proporción de interpretaciones correctas frente al flujo de referencia con los mismos casos y una pauta de corrección común.

### REQ-05. Comparación de versiones

**Alcance.** Vincular los resultados anteriores y posteriores a un cambio con la versión del documento y el hash del contenido.

**Criterio de aceptación.** Comparar dos versiones con un hallazgo común, uno exclusivo de la primera y otro exclusivo de la segunda. Deben identificarse respectivamente como persistente, resuelto y nuevo. Con instantáneas habilitadas deben recuperarse ambos textos. Si una revisión fue parcial, la comparación debe advertirlo.

**En el estudio.** Contrastar las modificaciones con otro analizador y pruebas funcionales. La desaparición de una alerta, por sí sola, no prueba que la corrección conserve el comportamiento ni que elimine la debilidad.

### REQ-06. Casos etiquetados y métricas

**Alcance.** Identificar cada caso seguro o vulnerable y producir recuentos por caso y por hallazgo. Emparejar cada alerta como máximo una vez, por ubicación y regla o CWE según la etiqueta.

**Criterio de aceptación.** Probar cuatro casos, dos vulnerables y dos seguros. Si hay alertas en uno de cada grupo, debe obtenerse un verdadero positivo, un falso positivo, un falso negativo y un verdadero negativo. Por caso, precisión, exhaustividad y F1 deben valer 0,5. Si se repite una misma alerta para un único hallazgo esperado, solo una copia cuenta como acierto por hallazgo. Distinguir los fallos de ejecución de los análisis completados sin alertas.

**En el estudio.** Calcular precisión, exhaustividad y F1 sobre el corpus de referencia. Declarar los denominadores, las exclusiones y el tratamiento de la cobertura parcial o nula antes de comparar resultados.

### REQ-07. Registro de ejecuciones

**Alcance.** Conservar por ejecución el identificador, el contexto, el tamaño del texto, la cobertura, los tiempos disponibles y el estado final.

**Criterio de aceptación.** Analizar un archivo completo y luego una selección de menor tamaño. Deben existir dos registros diferenciables con su contexto, líneas, bytes, cobertura, estado y tiempos en milisegundos. Provocar un fallo controlado del motor y comprobar que el registro identifica el fallo y distingue una medición ausente de una duración de cero.

**En el estudio.** Agrupar por tamaño y contexto para comparar el procesamiento, la latencia y la proporción de análisis completos, parciales y fallidos.

### REQ-08. Independencia del motor

**Alcance.** Separar el editor del analizador local mediante un adaptador y un formato común de hallazgos.

**Criterio de aceptación.** Pasar por el mismo publicador un resultado normalizado de Bandit y otro equivalente de un adaptador de prueba. Sin cambiar el publicador, deben conservarse rango, regla, mensaje, severidad y CWE disponible, con el origen correcto en cada ejecución. Una salida inválida debe comunicarse como error.

**En el estudio.** Comparar motores sobre los mismos casos y condiciones. El adaptador de prueba permite verificar la interfaz. La comparación empírica necesita motores independientes.

### REQ-09. Informe Markdown automático y exportación

**Alcance.** Crear y actualizar automáticamente un informe por archivo después de cada análisis vigente del documento o de una selección. Mantener la exportación manual para guardar copias adicionales.

**Criterio de aceptación.** Analizar app.py y comprobar la creación de app.py-informe-seguridad.md en su carpeta. Modificarlo y repetir el análisis: debe actualizarse el mismo informe, sin duplicados, tanto con alertas nuevas como sin hallazgos o ante un fallo. Verificar informes separados para archivos homónimos en distintas carpetas, protección de Markdown ajeno y descarte de escrituras de resultados cancelados o desactualizados. Exportar además una selección parcial y cotejar el archivo Markdown con el editor. Deben coincidir documento, versión, alcance, analizador, estado, cobertura, omisiones y hallazgos con sus rangos, reglas, severidad, CWE disponible, explicaciones y recomendaciones. Cancelar el diálogo o cambiar la versión antes de guardar debe dejar el destino intacto. Si falló la ejecución, el informe debe identificar el error.

**En el estudio.** Comprobar la concordancia del informe con el registro de la misma ejecución. Evaluar por separado si el informe facilita la revisión.

## Trazabilidad en GitHub

Cada enlace corresponde a un issue con la etiqueta del requisito. El [alcance general](https://github.com/romcode15/Python-Security/issues/1) y la [inicialización de la extensión](https://github.com/romcode15/Python-Security/issues/3) son tareas transversales.

| Requisito | M1. Base | M2. Edición y registro | M3. Evaluación e informes |
| --- | --- | --- | --- |
| REQ-01 | — | [#9](https://github.com/romcode15/Python-Security/issues/9), [#10](https://github.com/romcode15/Python-Security/issues/10), [#11](https://github.com/romcode15/Python-Security/issues/11) | [#23](https://github.com/romcode15/Python-Security/issues/23) |
| REQ-02 | [#7](https://github.com/romcode15/Python-Security/issues/7) | [#12](https://github.com/romcode15/Python-Security/issues/12), [#14](https://github.com/romcode15/Python-Security/issues/14) | — |
| REQ-03 | [#5](https://github.com/romcode15/Python-Security/issues/5), [#8](https://github.com/romcode15/Python-Security/issues/8) | [#11](https://github.com/romcode15/Python-Security/issues/11) | [#23](https://github.com/romcode15/Python-Security/issues/23) |
| REQ-04 | — | [#13](https://github.com/romcode15/Python-Security/issues/13) | [#20](https://github.com/romcode15/Python-Security/issues/20) |
| REQ-05 | — | [#15](https://github.com/romcode15/Python-Security/issues/15), [#16](https://github.com/romcode15/Python-Security/issues/16) | [#20](https://github.com/romcode15/Python-Security/issues/20) |
| REQ-06 | — | — | [#17](https://github.com/romcode15/Python-Security/issues/17), [#18](https://github.com/romcode15/Python-Security/issues/18), [#19](https://github.com/romcode15/Python-Security/issues/19) |
| REQ-07 | — | [#14](https://github.com/romcode15/Python-Security/issues/14) | [#17](https://github.com/romcode15/Python-Security/issues/17), [#19](https://github.com/romcode15/Python-Security/issues/19) |
| REQ-08 | [#2](https://github.com/romcode15/Python-Security/issues/2), [#4](https://github.com/romcode15/Python-Security/issues/4), [#5](https://github.com/romcode15/Python-Security/issues/5), [#6](https://github.com/romcode15/Python-Security/issues/6) | — | — |
| REQ-09 | — | — | [#21](https://github.com/romcode15/Python-Security/issues/21), [#22](https://github.com/romcode15/Python-Security/issues/22), [#23](https://github.com/romcode15/Python-Security/issues/23), [#24](https://github.com/romcode15/Python-Security/issues/24) |

Para documentar cada comprobación, registrar en el issue la versión o commit, el entorno, la entrada, la acción, el resultado esperado, el resultado observado y el enlace a la prueba o al informe. Distinguir la persona asignada, la autoría del cambio y la revisión efectuada. El estado del tablero refleja el avance del trabajo. La aceptación técnica y los resultados del estudio requieren sus propias evidencias.

La ampliación de REQ-09 para guardar automáticamente el informe por archivo se registra en el issue #55, después de los tres hitos iniciales.
