const fs = require("fs");
const path = require("path");

/**
 * Resolve o executável Python dando preferência à variável PYTHON_PATH,
 * depois à virtualenv local (.venv) conforme o sistema operacional e,
 * por último, ao comando global python/python3.
 */
function resolverPython() {
    if (process.env.PYTHON_PATH && process.env.PYTHON_PATH.trim()) {
        return process.env.PYTHON_PATH.trim();
    }

    const candidatos = process.platform === "win32"
        ? [
            path.resolve(".venv/Scripts/python.exe"),
            path.resolve("venv/Scripts/python.exe"),
            path.resolve("scripts/.venv/Scripts/python.exe"),
            path.resolve("monitoramento-python-hardware/.venv/Scripts/python.exe")
        ]
        : [
            path.resolve(".venv/bin/python"),
            path.resolve(".venv/bin/python3"),
            path.resolve("venv/bin/python"),
            path.resolve("scripts/.venv/bin/python"),
            path.resolve("monitoramento-python-hardware/.venv/bin/python"),
            path.resolve("../monitoramento-python-hardware/.venv/bin/python")
        ];

    for (const candidato of candidatos) {
        if (fs.existsSync(candidato)) {
            return candidato;
        }
    }

    return process.platform === "win32" ? "python" : "python3";
}

module.exports = { resolverPython };
