"""Comprueba el contenido del instalador con la biblioteca estándar de Python."""
import hashlib
import json
import pathlib
import sys
import zipfile

package = pathlib.Path(sys.argv[1])
with zipfile.ZipFile(package) as archive:
    names = set(archive.namelist())
    assert archive.testzip() is None
    runtime = {name for name in names if name.startswith("extension/") and not name.endswith("/")}
    allowed = {"extension/package.json", "extension/readme.md", "extension/INSTALL.md", "extension/python/segmenter.py"}
    assert "extension/python/segmenter.py" in runtime
    assert "extension/src/extension.js" in runtime
    assert all(name in allowed or (name.startswith("extension/src/") and name.endswith(".js")) for name in runtime), runtime
    assert not any(name.startswith(("extension/examples/", "extension/test/", "extension/evaluation/", "extension/docs/", "extension/node_modules/")) for name in names)
    manifest = json.loads(archive.read("extension/package.json"))
    assert manifest["main"] == "./src/extension.js"
print(json.dumps({"package": package.name, "sha256": hashlib.sha256(package.read_bytes()).hexdigest(), "bytes": package.stat().st_size, "runtime_files": sorted(runtime)}, indent=2))
