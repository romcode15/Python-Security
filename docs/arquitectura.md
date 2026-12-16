# Arquitectura modular de Python Security

La extensión coordina el análisis de texto Python en el equipo del desarrollador. VS Code conserva el control del documento y de los diagnósticos. Los procesos Python reciben el contenido que deben revisar y devuelven datos. El adaptador aísla al resto de la extensión de los detalles de Bandit.

Este diseño desarrolla los [criterios de aceptación del issue #1](https://github.com/romcode15/Python-Security/issues/1). Describe las interfaces previstas para los tres hitos. La verificación de cada componente corresponde a su issue de implementación.

## Componentes y frontera entre procesos

```mermaid
flowchart TB
    subgraph Host["Host de extensiones de VS Code"]
        E["Editor"] -->|Texto, versión y selección| C["Controlador"]
        C -->|Solicitud cancelable| P["Coordinador del análisis"]
        P -->|Texto analizable| A["Adaptador de Bandit"]
        A -->|Hallazgos normalizados| P
        P -->|Resultado y tiempos| C
        C -->|Versión vigente| V["Diagnósticos y explicación"]
        V -->|Rangos y mensajes| E
        C -->|Ejecución y estado| R["Registro e historial"]
        C -->|Resultado vigente| M["Informe Markdown"]
    end
    subgraph Python["Procesos Python locales"]
        S["Segmentador sintáctico"]
        B["Bandit"]
    end
    P -->|Entrada estándar| S
    S -->|JSON con cobertura y texto válido| P
    A -->|Archivo temporal| B
    B -->|JSON y código de salida| A
    D["Evaluador de casos"] -->|Texto del caso| P
    P -->|Resultado por caso| D
    D -->|Métricas| F["JSON y CSV"]
```

El evaluador comparte el coordinador para ejecutar pruebas desde el editor o desde la terminal. Las etiquetas de referencia se usan al puntuar el resultado. El motor recibe únicamente el código analizable.

| Componente | Entrada | Salida y responsabilidad | Requisitos |
| --- | --- | --- | --- |
| Controlador | Evento de edición o comando, documento y selección | Captura texto y versión, aplica la pausa, cancela solicitudes y comprueba la vigencia antes de publicar. | REQ-02, REQ-07 |
| Coordinador y segmentador | Texto de la solicitud y límite de tiempo | Devuelven rangos analizados y omitidos, motivos, porcentaje y tiempos. Las líneas omitidas se sustituyen por líneas vacías para conservar posiciones. | REQ-01, REQ-07 |
| Adaptador | Texto analizable, intérprete y señal de cancelación | Ejecuta Bandit en otro proceso, distingue errores de hallazgos y convierte su JSON al contrato común. | REQ-03, REQ-08 |
| Publicador | Hallazgos y desplazamiento de la selección | Restituye los rangos del documento y ofrece diagnósticos, severidad escrita, explicación y recomendación consultables con teclado. | REQ-03, REQ-04 |
| Registro e historial | Solicitud, resultado, estado y tiempos | Asocia el análisis a una versión y un hash, conserva instantáneas opcionales y compara dos contenidos distintos. | REQ-05, REQ-07 |
| Evaluador | Casos identificados, etiquetas y resultados | Empareja hallazgos con las ubicaciones esperadas y produce métricas por caso y por hallazgo. | REQ-06, REQ-07, REQ-08 |
| Exportador | Resultado vigente, rangos del editor y destino elegido | Genera un informe Markdown con el alcance, la cobertura, los hallazgos o el fallo observado. | REQ-09 |

## Contratos y coordenadas

- **Solicitud.** Identifica documento, versión, texto capturado, alcance, disparador y desplazamientos de línea y columna. Una selección se amplía a líneas completas y se retira la sangría común para el análisis.
- **Hallazgo.** Incluye analizador, regla, rango, severidad, confianza, mensaje y CWE cuando esté documentado. El adaptador convierte las columnas en bytes UTF-8 a unidades UTF-16. El contrato usa líneas y columnas desde cero, con el extremo final excluido.
- **Resultado.** Conserva el estado, la sintaxis, las líneas de código revisadas y omitidas, los hallazgos y los tiempos por fase. El registro añade la versión y el hash del texto analizado. Los tiempos que no se pudieron medir se representan como ausentes.

Por ejemplo, una selección que empieza en la línea 10 del editor y pierde cuatro espacios de sangría tiene desplazamientos internos de 9 líneas y 4 columnas. Una alerta que comienza en la posición interna (1, 2) del fragmento se publica en (10, 6) del documento. El informe la muestra como línea 11, columna 7.

## Flujo de una solicitud

1. El controlador captura el contenido actual, aunque no esté guardado. Una orden manual inicia la revisión de inmediato. Una edición reinicia el temporizador y cancela el análisis anterior.
2. El coordinador localiza el intérprete y solicita la segmentación. Si queda código analizable, el adaptador lo escribe en un directorio temporal y llama a Bandit sin ejecutar el programa examinado. El adaptador elimina el directorio al finalizar, también ante un error.
3. El coordinador combina la cobertura con los hallazgos y los tiempos. Si no hay líneas analizables en un fragmento inválido, omite la llamada al motor e informa de la falta de cobertura.
4. El controlador verifica que la solicitud siga activa, que el documento esté abierto y que su versión coincida. Solo entonces el publicador reemplaza los diagnósticos. El registro distingue los resultados publicados de las ejecuciones canceladas o descartadas.
5. La comparación recupera versiones distintas del mismo documento. La exportación comprueba de nuevo la vigencia después de elegir el destino para evitar guardar un informe desactualizado.

| Situación | Respuesta esperada |
| --- | --- |
| El documento cambia durante el análisis | Cancelar el trabajo pendiente o descartar el resultado tardío. La edición continúa. |
| El motor falla, se agota el tiempo o el JSON no es válido | Informar el fallo y registrar su estado. No presentar la ejecución como una revisión satisfactoria sin hallazgos. |
| Solo parte del texto es válida | Mostrar los hallazgos recuperables y las líneas omitidas con su motivo. Advertir sobre la cobertura al comparar versiones. |
| El usuario cancela el guardado | Conservar el archivo de destino sin cambios. |

## Decisiones y verificación

**Análisis local desacoplado.** Un servicio remoto añadiría transferencia del código y latencia de red. Incorporar reglas directamente al editor obligaría a mantenerlas junto a la interfaz. Ejecutar un motor local separado permite cambiar el adaptador y comparar motores con los mismos casos. A cambio, hay que comprobar las dependencias, medir el coste de iniciar procesos y gestionar sus fallos.

**Lenguaje del host.** El diseño inicial proponía TypeScript. Para integrar los módulos existentes se propone conservar JavaScript en el host y Python en el segmentador. Esta decisión evita mezclar una migración de lenguaje con la verificación de los requisitos. El contrato común se comprobará con pruebas de rangos y campos opcionales en el [issue #5](https://github.com/romcode15/Python-Security/issues/5).

**Retroalimentación durante la edición.** La pausa reduce ejecuciones repetidas e introduce espera. El [issue #14](https://github.com/romcode15/Python-Security/issues/14) distingue esa espera, el procesamiento y el tiempo hasta la publicación. En el [issue #23](https://github.com/romcode15/Python-Security/issues/23) se comprobarán los rangos y estados en el host real de VS Code.
