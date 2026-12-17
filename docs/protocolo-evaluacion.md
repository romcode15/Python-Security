# Protocolo de revisión y comprobación de correcciones

Este protocolo distingue la verificación técnica de la extensión de su evaluación empírica con participantes. Los ensayos automatizados ya disponibles comprueban su funcionamiento. La recogida de datos del estudio se realizará después de fijar el corpus, los motores, las condiciones y la pauta de evaluación.

## Preparación y control de versiones

Congelar un commit del artefacto, el manifiesto del corpus y sus hashes. Registrar sistema operativo, hardware, VS Code, Node.js, Python, Bandit, configuración de pausa y límites de tiempo. Las ejecuciones de práctica se separan de las mediciones del estudio.

El corpus actual contiene 16 casos sintéticos generados con Codex durante su preparación. Sus etiquetas son propuestas de referencia. Dos revisores deberán comprobar por separado la condición segura o vulnerable, las ubicaciones esperadas, la completitud y la procedencia. Resolver desacuerdos y registrar la decisión antes de medir. Si cambia una etiqueta o un archivo, generar otra versión del manifiesto.

El tamaño de la muestra y la selección de participantes se fijarán antes de recoger datos. Documentar experiencia con Python y análisis estático mediante categorías declaradas por los participantes. Usar identificadores seudónimos y obtener consentimiento para registrar respuestas y tiempos. No recoger contraseñas ni datos personales dentro de los casos.

## Condiciones de revisión

La condición de referencia consiste en VS Code y la salida JSON de Bandit, con la documentación de sus reglas. La condición del artefacto utiliza VS Code con Python Security, las mismas reglas de Bandit y sus explicaciones, lista e informe. Ambas usan los mismos límites y versiones del motor.

Cada participante realizará una práctica que no entrará en las métricas. Asignar condiciones y casos en un orden contrabalanceado, de modo que cada caso aparezca en ambas condiciones entre participantes. Evitar que una persona revise el mismo caso en las dos condiciones para reducir el efecto de memoria. Conservar la asignación de orden antes de iniciar la sesión y el tiempo de exposición.

Iniciar el cronómetro cuando el caso y la salida de la condición estén disponibles. Detenerlo al enviar la respuesta final. Registrar pausas e incidencias por separado y conservar el tiempo bruto. Definir antes de la sesión un límite común de revisión por caso, registrar su valor y marcar los casos interrumpidos. No sustituirlos por tiempos observados completos.

## Comprensión y esfuerzo

Solicitar que el participante explique la debilidad o la ausencia de ella, identifique la ubicación, describa el posible efecto y proponga una acción justificable. La pauta asigna un punto a cada uno de estos cuatro elementos.

Una interpretación se contará como correcta si satisface los cuatro elementos según la etiqueta revisada. En casos seguros, la pauta exige localizar el patrón señalado o revisado, justificar por qué no demuestra una debilidad en ese contexto, explicar el efecto esperado y justificar mantener el código o realizar un cambio funcionalmente equivalente.

La persona que puntúe las respuestas deberá aplicar la pauta sin conocer la condición experimental cuando el material lo permita. Un segundo revisor resolverá las respuestas ambiguas. Conservar tanto los puntos por elemento como el indicador final, junto con la justificación del desacuerdo.

Medir tiempo de revisión por caso en segundos y proporción de interpretaciones correctas, con el número de observaciones de cada denominador. Comparar por condición, participante y grupo de casos. Informar mediana y distribución de tiempos y separar interrupciones, pausas y respuestas ausentes. Un resultado técnico favorable no demuestra por sí solo una reducción del esfuerzo humano.

## Comprobación de correcciones

El desarrollador aplica las modificaciones. Conservar los hashes y las instantáneas antes y después, junto con sus resultados de Bandit y la cobertura. El informe Markdown puede utilizarse para proponer cambios, manteniendo identificable qué persona o herramienta los propuso.

Usar un analizador independiente con un motor distinto de Bandit. Antes de ejecutar el estudio, fijar su nombre, versión, conjunto de reglas, configuración y correspondencias con las debilidades etiquetadas. Registrar estos campos en la ficha de corrección. Volver a ejecutar Bandit con otra interfaz no constituye un contraste independiente.

Aplicar los dos motores al mismo contenido antes y después. Conservar también sus errores y omisiones. Si el segundo motor no tiene cobertura de la debilidad, el contraste se declara no concluyente y se requiere revisión experta documentada.

Preparar pruebas funcionales que expresen el comportamiento esperado antes de modificar el código. Ejecutarlas antes y después y conservar comando, entorno, salida y código de terminación. Las pruebas se realizarán sobre casos aislados y controlados, dado que el análisis estático no ejecuta los fragmentos.

Clasificar la corrección como verificada únicamente cuando la comprobación independiente o revisión documentada confirme la atención de la debilidad y las pruebas funcionales mantengan el comportamiento requerido. En los demás casos, declarar regresión funcional, debilidad persistente o resultado no concluyente y explicar el motivo.

## Métricas técnicas y exclusiones

Las métricas primarias por caso y hallazgo usan exclusivamente ejecuciones completas con cobertura del 100 %. Los resultados parciales, sin cobertura y fallidos se conservan con su identificador y motivo de exclusión. Informar su frecuencia y cobertura por grupo, junto con el número de casos puntuados. No generalizar las métricas de los casos completos al conjunto de fragmentos.

Por caso se usan VP, FP, FN y VN según etiqueta y presencia de alertas. Por hallazgo se emparejan las ubicaciones y regla o CWE, una alerta por esperado como máximo. Las alertas sobrantes son FP y los esperados no encontrados son FN. Se emplea el emparejamiento que recupera más correspondencias válidas.

Precisión = VP / (VP + FP). Exhaustividad = VP / (VP + FN). F1 = 2 VP / (2 VP + FP + FN). Un denominador nulo se informa como no definido. Cuando existen FP o FN y ningún VP, F1 vale cero. La mediana par promedia los dos valores centrales y el percentil 95 usa el rango entero superior.

Los tiempos del evaluador por lotes miden procesamiento. La latencia hasta publicar en el editor incluye además la espera configurada y la publicación. Registrar ambas magnitudes por separado, con sus unidades, sin tratarlas como intercambiables.

## Evidencia y estado de ejecución

Las plantillas de evaluation/protocolo se completan únicamente con observaciones reales. Las celdas de nombre y versión del motor independiente, reglas, límite de revisión, orden y número de participantes deben fijarse antes de iniciar el estudio.

Los PR y movimientos de Kanban documentan la construcción. La asignación de una tarjeta, la autoría de un commit y la revisión por otra persona se registran como hechos distintos. Las pruebas automatizadas no sustituyen respuestas de participantes ni aprobaciones de revisores.

Al publicar resultados, indicar el commit, hashes, corpus, exclusiones, tamaños de muestra, configuración y limitaciones. La publicación de datos de participantes dependerá de su consentimiento y del procedimiento de custodia acordado.
