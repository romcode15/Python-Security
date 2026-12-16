'use strict';

/** Divide el texto en líneas igual que el editor (\r\n, \n o \r). */
function splitLines(text) {
  return String(text ?? '').split(/\r\n|\r|\n/);
}

/** Cuenta las líneas con código (ni vacías ni solo comentario). */
function countCodeLines(text) {
  return splitLines(text).filter(line => line.trim() && !line.trim().startsWith('#')).length;
}

/** Elimina la sangría común para poder analizar un fragmento seleccionado dentro de un bloque. */
function dedent(text) {
  const lines = splitLines(text);
  const indents = lines.filter(line => line.trim()).map(line => /^[ \t]*/.exec(line)[0]);
  if (!indents.length) return {text, indent: 0};
  let common = indents[0];
  for (const indent of indents) {
    let i = 0;
    while (i < common.length && i < indent.length && common[i] === indent[i]) i++;
    common = common.slice(0, i);
  }
  return {text: lines.map(line => line.slice(Math.min(common.length, line.length))).join('\n'), indent: common.length};
}

module.exports = {splitLines, countCodeLines, dedent};
