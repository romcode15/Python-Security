"""Determina qué partes de un fragmento Python pueden analizarse (REQ-01).

Lee el código fuente por la entrada estándar (UTF-8) y escribe un objeto JSON:

    {
      "complete": bool,              # True si todo el código es sintácticamente válido
      "totalLines": int, "codeLines": int, "analyzedCodeLines": int,
      "analyzedSource": str | null,  # código con las partes no analizables en blanco
      "analyzed": [{"start", "end"}],                       # rangos 1-based inclusivos
      "skipped":  [{"start", "end", "reason", "errorLine"}]
    }

Las líneas que no pueden analizarse se sustituyen por líneas vacías para que los
números de línea del resultado coincidan con los del documento original.
"""
import ast
import json
import sys
import warnings

CONTINUATION_KEYWORDS = {"else", "elif", "except", "finally"}
MAX_SALVAGE_LINES = 400


def try_parse(text):
    """Devuelve None si el texto es válido o el error de sintaxis en caso contrario."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            ast.parse(text)
        return None
    except SyntaxError as error:  # incluye IndentationError
        return error
    except (ValueError, RecursionError, MemoryError) as error:
        return SyntaxError(str(error))


def is_code(line):
    stripped = line.strip()
    return bool(stripped) and not stripped.startswith("#")


def block_starts(lines):
    """Índices de las líneas que inician una sentencia de nivel superior."""
    starts = []
    previous_code = ""
    for index, line in enumerate(lines):
        if not is_code(line):
            continue
        stripped = line.lstrip()
        top_level = line[0] not in " \t"
        keyword = stripped.split(None, 1)[0].rstrip(":")
        if (
            top_level
            and keyword not in CONTINUATION_KEYWORDS
            and stripped[0] not in ")]}"
            and not previous_code.startswith("@")
        ):
            starts.append(index)
        if top_level:
            previous_code = stripped
    if not starts or starts[0] != 0:
        starts.insert(0, 0)
    return starts


def join(lines):
    return "\n".join(lines)


def masked(lines, start, end):
    """Copia del documento donde solo se conservan las líneas [start, end)."""
    return join(line if start <= i < end else "" for i, line in enumerate(lines))


def describe(error):
    """Mensaje y línea (1-based) del error; las copias enmascaradas conservan la numeración."""
    message = getattr(error, "msg", None) or str(error)
    return message, getattr(error, "lineno", None)


def trim(lines, start, end):
    """Reduce [start, end) para excluir líneas vacías o comentarios en los extremos."""
    while start < end and not is_code(lines[start]):
        start += 1
    while end > start and not is_code(lines[end - 1]):
        end -= 1
    return start, end


def segment(source):
    lines = source.split("\n")
    total = len(lines)
    if try_parse(source) is None:
        s, e = trim(lines, 0, total)
        code = sum(1 for line in lines if is_code(line))
        return {"complete": True, "totalLines": total, "codeLines": code, "analyzedCodeLines": code,
                "analyzedSource": None, "skipped": [],
                "analyzed": [{"start": s + 1, "end": e}] if s < e else []}

    starts = block_starts(lines) + [total]
    good, bad = [], []
    for start, end in zip(starts, starts[1:]):
        error = try_parse(masked(lines, start, end))
        if error is None:
            good.append((start, end))
            continue
        message, error_line = describe(error)
        # Intenta conservar el prefijo válido más largo del bloque (código que se está escribiendo).
        salvaged = None
        if end - start <= MAX_SALVAGE_LINES:
            for cut in range(end - 1, start, -1):
                if not is_code(lines[cut - 1]):
                    continue
                if try_parse(masked(lines, start, cut)) is None:
                    salvaged = cut
                    break
        if salvaged:
            good.append((start, salvaged))
            bad.append((salvaged, end, message, error_line))
        else:
            bad.append((start, end, message, error_line))

    # Combina los bloques válidos y comprueba que el conjunto siga siendo analizable.
    kept = [False] * total
    for start, end in good:
        candidate = kept[:]
        for i in range(start, end):
            candidate[i] = True
        if try_parse(join(l if candidate[i] else "" for i, l in enumerate(lines))) is None:
            kept = candidate
        else:
            bad.append((start, end, "el bloque no es compatible con el resto del código", None))

    analyzed_source = join(l if kept[i] else "" for i, l in enumerate(lines))
    analyzed = []
    i = 0
    while i < total:
        if kept[i]:
            j = i
            while j < total and kept[j]:
                j += 1
            s, e = trim(lines, i, j)
            if s < e:
                analyzed.append({"start": s + 1, "end": e})
            i = j
        else:
            i += 1

    skipped = []
    for start, end, message, error_line in sorted(bad):
        s, e = trim(lines, start, end)
        if s < e:
            skipped.append({"start": s + 1, "end": e, "errorLine": error_line,
                            "reason": "Error de sintaxis: " + message})
    return {"complete": False, "totalLines": total,
            "codeLines": sum(1 for line in lines if is_code(line)),
            "analyzedCodeLines": sum(1 for i, line in enumerate(lines) if kept[i] and is_code(line)),
            "analyzedSource": analyzed_source,
            "analyzed": analyzed, "skipped": skipped}


def main():
    source = sys.stdin.buffer.read().decode("utf-8", errors="replace")
    sys.stdout.write(json.dumps(segment(source)))


if __name__ == "__main__":
    main()
