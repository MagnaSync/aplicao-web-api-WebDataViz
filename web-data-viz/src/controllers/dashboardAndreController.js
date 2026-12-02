var dashBoardAndreModel = require("../models/dashBoardAndreModel");

/**
 * Garante que apenas usuários com perfil Gerente acessem as rotas desta dashboard.
 */
function ehGerenteAutorizado(req, res) {
    var cargo = req.headers["x-cargo-usuario"];
    if (!cargo || !cargo.trim().toLowerCase().includes("gerente")) {
        res.status(403).json({ erro: "Acesso restrito ao perfil Gerente." });
        return false;
    }
    return true;
}

/**
 * Executa a consulta do model com validação de acesso e tratamento uniforme de erros.
 */
function responderConsulta(req, res, buscarNoBanco, formatarResposta) {
    if (!ehGerenteAutorizado(req, res)) return;

    buscarNoBanco()
        .then(function (resultado) {
            var payload = formatarResposta ? formatarResposta(resultado) : resultado;
            res.json(payload);
        })
        .catch(function (erro) {
            console.error("Erro em dashboardAndreController:", erro);
            res.status(500).json(erro.sqlMessage || { erro: "Erro interno ao consultar alertas." });
        });
}

function indiceCriticidade(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarResumoCriticidade, function (resultado) {
        var linha = resultado[0] || {};
        var total = Number(linha.total) || 0;
        var graves = Number(linha.graves) || 0;
        var indice = total > 0 ? Number(((graves / total) * 100).toFixed(1)) : 0;
        return { total: total, graves: graves, indice: indice };
    });
}

function componenteCritico(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarComponenteCritico, function (resultado) {
        var linha = resultado[0];
        if (!linha) {
            return { componente: "—", total_alertas: 0, graves: 0 };
        }
        return {
            componente: linha.componente,
            total_alertas: Number(linha.total_alertas) || 0,
            graves: Number(linha.graves) || 0
        };
    });
}

function taxaReincidencia(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarTaxaReincidencia, function (resultado) {
        var linha = resultado[0] || {};
        var total = Number(linha.total) || 0;
        var reincidentes = Number(linha.reincidentes) || 0;
        var taxa = total > 0 ? Number(((reincidentes / total) * 100).toFixed(1)) : 0;
        return { total: total, reincidentes: reincidentes, taxa: taxa };
    });
}

function topOfensor(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarServidorTopOfensor, function (resultado) {
        var linha = resultado[0];
        if (!linha) {
            return { servidor: "—", total_alertas: 0 };
        }
        return {
            servidor: linha.servidor,
            total_alertas: Number(linha.total_alertas) || 0
        };
    });
}

function alertasPorTurno(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.listarAlertasPorTurno);
}

function alertasPorComponente(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.listarAlertasPorComponente);
}

function filaIncidentes(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.listarIncidentesRecentes);
}

module.exports = {
    indiceCriticidade,
    componenteCritico,
    taxaReincidencia,
    topOfensor,
    alertasPorTurno,
    alertasPorComponente,
    filaIncidentes
};
