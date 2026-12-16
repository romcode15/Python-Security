# Corpus y salidas de evaluación

casos/etiquetas.json contiene 16 casos sintéticos, distribuidos en cuatro grupos de cuatro casos seguros y vulnerables, completos e incompletos. Los casos se generaron con Codex durante la preparación del issue #17. El manifiesto registra su especificación, fecha, contexto, condición, procedencia, SHA-256 y hallazgos esperados. Las etiquetas están pendientes de revisión independiente.

## Incorporar casos

Asignar un identificador único y una ruta relativa a un archivo .py dentro del corpus. Declarar etiqueta seguro o vulnerable, contexto archivo o fragmento, completitud completo o incompleto, procedencia y esperados. Para una debilidad propuesta, indicar línea desde uno y regla o CWE. La tolerancia predeterminada es cero.

El cargador rechaza duplicados, rutas externas, referencias mal formadas y hashes distintos del contenido. Los archivos del corpus mantienen finales de línea LF mediante .gitattributes para reproducir sus hashes también en Windows. Una modificación del caso exige actualizar el hash y revisar su etiqueta.

## Interpretar resultados

El JSON conserva todos los casos, la política y el hash del manifiesto. El CSV contiene identificador, condición, completitud, elegibilidad, motivo de exclusión, resultado, recuentos, estado, cobertura, tamaño, tiempos, reglas, error, hash y procedencia.

Las métricas primarias cuentan solo análisis completos con cobertura del 100 %. En el corpus actual, ocho casos completos entran en ese denominador y ocho incompletos quedan identificados aparte. Informar siempre ambos recuentos. Esta política impide contar una ejecución sin cobertura como prueba de que un caso es seguro.

El emparejamiento por hallazgo es uno a uno, por ubicación y regla o CWE, con la tolerancia declarada. Las alertas sobrantes se cuentan como falsos positivos. No existe un recuento de verdaderos negativos por hallazgo porque el corpus no enumera todas las posiciones sin debilidades.

La mediana de un número par de tiempos promedia los dos valores centrales. Los tiempos de procesamiento por lotes y la latencia del editor miden magnitudes distintas.

## Antes de recoger datos del estudio

Revisar de forma independiente las etiquetas, congelar el corpus y el commit, completar los campos de sesión del protocolo y conservar la asignación de condiciones. Definir el motor de contraste, su versión y reglas antes de ejecutar las correcciones. Las plantillas revision.csv y correcciones.csv se completan con observaciones reales.

Los resultados de prueba y las etiquetas propuestas no constituyen una validación independiente ni evidencia de una mejora de comprensión en participantes.
