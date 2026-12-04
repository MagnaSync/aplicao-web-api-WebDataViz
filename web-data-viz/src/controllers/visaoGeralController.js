var visaoGeralModel = require("../models/visaoGeralModel");

function ultimoIncidente(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.ultimoIncidente(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function qtdAlertas(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.qtdAlertas(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function usoCpu(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.usoCpu(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function usoRam(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.usoRam(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function usoDisco(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.usoDisco(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function trafegoRede(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.trafegoRede(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}



function listarServidores(req, res) {
    visaoGeralModel.listarServidores(req.query.hospitalId)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || { erro: "Erro ao listar servidores." });
        });
}

function alertasPorComponente(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }

    visaoGeralModel.alertasPorComponente(id_equipamento)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || { erro: "Erro ao buscar alertas por componente." });
        });
}

function gerarRelatorio(req, res) {
    const id_equipamento = Number(req.params.id_equipamento);
    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return res.status(400).json({ erro: "ID inválido" });
    }
    visaoGeralModel.gerarRelatorio(id_equipamento)
        .then(function (resultado) {
            res.status(201).json({ id: resultado.insertId, status: "PENDENTE" });
        })
        .catch(function (erro) {
            console.error(erro);
            res.status(500).json({ erro: "Não foi possível solicitar o relatório." });
        });
}

module.exports = {
    listarServidores,
    alertasPorComponente,
    gerarRelatorio,
    ultimoIncidente,
    qtdAlertas,
    usoCpu,
    usoRam,
    usoDisco,
    trafegoRede
};