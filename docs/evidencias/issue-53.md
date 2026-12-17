# Corrección de integridad del corpus

Al repetir la suite sobre main durante la actividad #52, 62 pruebas pasaron y 4 fallaron. El cargador rechazó el primer caso por discrepancia de hash. La comprobación posterior mostró que los 16 valores del manifiesto diferían de los bytes de sus archivos versionados.

La configuración .gitattributes ya fijaba LF y los archivos locales coincidían con los objetos de Git. Por tanto, no se atribuye el defecto exclusivamente a una conversión de saltos de línea. La causa exacta de los valores anteriores no se ha determinado.

En el issue #53 se recalculan los SHA-256 directamente desde los objetos de Git y se verifica que sus bytes coincidan con los archivos locales. No cambian los archivos Python, etiquetas, ubicaciones esperadas ni procedencias. Se conserva el rechazo de un hash alterado en las pruebas existentes.

integridad-corpus.json conserva el commit de referencia, el hash del manifiesto anterior y la correspondencia entre cada hash anterior y el verificado. Esta corrección permite repetir la evaluación técnica; las etiquetas siguen pendientes de revisión independiente.

La repetición final de npm test terminó con código 0: 66 pruebas superadas, 0 fallos y 0 omisiones. Duración registrada: 23.272,2509 ms.