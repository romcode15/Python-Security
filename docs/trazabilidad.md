# Trazabilidad del artefacto

La matriz vincula los nueve requisitos con los issues, la implementación y las pruebas existentes. Las notas de docs/evidencias registran qué se comprobó para cada cambio. La aprobación y el estado de integración se consultan en GitHub.

| Requisito | Issues | Implementación | Pruebas |
| --- | --- | --- | --- |
| REQ-01 | [#9](https://github.com/romcode15/Python-Security/issues/9), [#10](https://github.com/romcode15/Python-Security/issues/10), [#11](https://github.com/romcode15/Python-Security/issues/11), [#23](https://github.com/romcode15/Python-Security/issues/23) | src/core/pipeline.js, python/segmenter.py | [segmentation](../test/segmentation.test.js), [coverage](../test/coverage.test.js), [selection](../test/selection.test.js) |
| REQ-02 | [#7](https://github.com/romcode15/Python-Security/issues/7), [#12](https://github.com/romcode15/Python-Security/issues/12), [#14](https://github.com/romcode15/Python-Security/issues/14) | src/controller.js, src/scheduler.js | [controller](../test/controller.test.js), [scheduler](../test/scheduler.test.js), [concurrency](../test/concurrency.test.js) |
| REQ-03 | [#5](https://github.com/romcode15/Python-Security/issues/5), [#8](https://github.com/romcode15/Python-Security/issues/8), [#11](https://github.com/romcode15/Python-Security/issues/11), [#23](https://github.com/romcode15/Python-Security/issues/23) | src/core/finding.js, src/ui.js | [finding](../test/finding.test.js), [ui](../test/ui.test.js), [selection](../test/selection.test.js) |
| REQ-04 | [#13](https://github.com/romcode15/Python-Security/issues/13), [#20](https://github.com/romcode15/Python-Security/issues/20) | src/knowledge.js, src/finding-details.js | [details](../test/details.test.js), [ui](../test/ui.test.js) |
| REQ-05 | [#15](https://github.com/romcode15/Python-Security/issues/15), [#16](https://github.com/romcode15/Python-Security/issues/16), [#20](https://github.com/romcode15/Python-Security/issues/20) | src/history.js, src/comparison.js | [versions](../test/versions.test.js), [comparison](../test/comparison.test.js) |
| REQ-06 | [#17](https://github.com/romcode15/Python-Security/issues/17), [#18](https://github.com/romcode15/Python-Security/issues/18), [#19](https://github.com/romcode15/Python-Security/issues/19) | src/dataset.js, src/evaluation.js | [dataset](../test/dataset.test.js), [evaluation](../test/evaluation.test.js), [export-evaluation](../test/export-evaluation.test.js) |
| REQ-07 | [#14](https://github.com/romcode15/Python-Security/issues/14), [#17](https://github.com/romcode15/Python-Security/issues/17), [#19](https://github.com/romcode15/Python-Security/issues/19) | src/history.js, src/evaluation-export.js | [record](../test/record.test.js), [export-evaluation](../test/export-evaluation.test.js) |
| REQ-08 | [#2](https://github.com/romcode15/Python-Security/issues/2), [#4](https://github.com/romcode15/Python-Security/issues/4), [#5](https://github.com/romcode15/Python-Security/issues/5), [#6](https://github.com/romcode15/Python-Security/issues/6) | src/analyzers, src/core/python.js | [python](../test/python.test.js), [finding](../test/finding.test.js), [bandit](../test/bandit.test.js), [integration](../test/integration.test.js) |
| REQ-09 | [#21](https://github.com/romcode15/Python-Security/issues/21), [#22](https://github.com/romcode15/Python-Security/issues/22), [#23](https://github.com/romcode15/Python-Security/issues/23), [#24](https://github.com/romcode15/Python-Security/issues/24) | src/markdown-report.js, src/export-markdown.js, src/automatic-report.js | [markdown](../test/markdown.test.js), [export-markdown](../test/export-markdown.test.js), [automatic-report](../test/automatic-report.test.js) |

## Evidencia por actividad

| Issue | Evidencia técnica |
| --- | --- |
| [#1](https://github.com/romcode15/Python-Security/issues/1) | [Catálogo de requisitos](requisitos.md) |
| [#2](https://github.com/romcode15/Python-Security/issues/2) | [Decisiones de arquitectura](arquitectura.md) |
| [#3](https://github.com/romcode15/Python-Security/issues/3) | [Nota de verificación](evidencias/issue-3.md) |
| [#4](https://github.com/romcode15/Python-Security/issues/4) | [Nota de verificación](evidencias/issue-4.md) |
| [#5](https://github.com/romcode15/Python-Security/issues/5) | [Nota de verificación](evidencias/issue-5.md) |
| [#6](https://github.com/romcode15/Python-Security/issues/6) | [Nota de verificación](evidencias/issue-6.md) |
| [#7](https://github.com/romcode15/Python-Security/issues/7) | [Nota de verificación](evidencias/issue-7.md) |
| [#8](https://github.com/romcode15/Python-Security/issues/8) | [Nota de verificación](evidencias/issue-8.md) |
| [#9](https://github.com/romcode15/Python-Security/issues/9) | [Nota de verificación](evidencias/issue-9.md) |
| [#10](https://github.com/romcode15/Python-Security/issues/10) | [Nota de verificación](evidencias/issue-10.md) |
| [#11](https://github.com/romcode15/Python-Security/issues/11) | [Nota de verificación](evidencias/issue-11.md) |
| [#12](https://github.com/romcode15/Python-Security/issues/12) | [Nota de verificación](evidencias/issue-12.md) |
| [#13](https://github.com/romcode15/Python-Security/issues/13) | [Nota de verificación](evidencias/issue-13.md) |
| [#14](https://github.com/romcode15/Python-Security/issues/14) | [Nota de verificación](evidencias/issue-14.md) |
| [#15](https://github.com/romcode15/Python-Security/issues/15) | [Nota de verificación](evidencias/issue-15.md) |
| [#16](https://github.com/romcode15/Python-Security/issues/16) | [Nota de verificación](evidencias/issue-16.md) |
| [#17](https://github.com/romcode15/Python-Security/issues/17) | [Nota de verificación](evidencias/issue-17.md) |
| [#18](https://github.com/romcode15/Python-Security/issues/18) | [Nota de verificación](evidencias/issue-18.md) |
| [#19](https://github.com/romcode15/Python-Security/issues/19) | [Nota de verificación](evidencias/issue-19.md) |
| [#20](https://github.com/romcode15/Python-Security/issues/20) | [Nota de verificación](evidencias/issue-20.md) |
| [#21](https://github.com/romcode15/Python-Security/issues/21) | [Nota de verificación](evidencias/issue-21.md) |
| [#22](https://github.com/romcode15/Python-Security/issues/22) | [Nota de verificación](evidencias/issue-22.md) |
| [#23](https://github.com/romcode15/Python-Security/issues/23) | [Nota de verificación](evidencias/issue-23.md) |
| [#24](https://github.com/romcode15/Python-Security/issues/24) | [Nota de verificación](evidencias/issue-24.md) |
| [#55](https://github.com/romcode15/Python-Security/issues/55) | Informe Markdown automático por archivo: [pruebas](../test/automatic-report.test.js) y [evidencia](evidencias/issue-55.md). |

## Reproducción

npm test ejecuta la suite completa con el intérprete indicado en PYTHON_SECURITY_PYTHON. npm run test:host comprueba la extensión en VS Code real. Las salidas de evaluación JSON y CSV conservan la fecha y la identidad del corpus. Los tiempos e identificadores de ejecución varían entre repeticiones.

El flujo de los 24 issues está dividido en tres hitos de ocho actividades. La cuenta asignada representa la responsabilidad planificada. El autor del commit, la persona que publica y la revisión de otro integrante se acreditan con sus propios registros. Las notas de prueba no se presentan como aprobaciones por pares.

Al finalizar la integración, utilizar el SHA del commit de main para congelar la versión evaluada. El texto metodológico de la construcción se actualizará a partir del historial efectivo de issues, commits, PR y pruebas.
