# Verificación del issue #18

Seis pruebas de corpus y métricas superadas. Se corrigió F1 con cero aciertos y la mediana de muestras pares. El emparejamiento de hallazgos es uno a uno con máximo número de correspondencias, incluidas tolerancias. Las métricas primarias excluyen ejecuciones parciales, sin cobertura o fallidas y conservan sus casos, estados y motivos. Las pruebas contrastan explícitamente los denominadores y el percentil 95.

La rama depende del issue #17. La verificación técnica se realizó con asistencia de Codex y publicación de romcode15. La revisión por otro integrante queda pendiente en el PR.
