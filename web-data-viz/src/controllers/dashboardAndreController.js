var dashBoardAndreModel = require("../models/dashBoardAndreModel");
var relatorioAlertasPdf = require("../services/relatorioAlertasPdf");
var slackService = require("../services/slackService");

/**
 * Garante que apenas usuários com perfil Técnico, Analista ou Gerente acessem as rotas desta dashboard.
 */
function ehGerenteAutorizado(req, res) {
    var cargo = String(req.headers["x-cargo-usuario"] || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

    var autorizado =
        cargo.includes("gerente") ||
        cargo.includes("gestor") ||
        cargo.includes("analista") ||
        cargo.includes("tecnico");

    if (!autorizado) {
        res.status(403).json({ erro: "Acesso restrito aos perfis Técnico, Analista e Gerente." });
        return false;
    }
    return true;
}

function lerFiltros(req) {
    return {
        hospitalId: req.query.hospitalId,
        equipamentoId: req.query.equipamentoId
    };
}

/**
 * Executa a consulta do model com validação de acesso e tratamento uniforme de erros.
 */
function responderConsulta(req, res, buscarNoBanco, formatarResposta) {
    if (!ehGerenteAutorizado(req, res)) return;

    buscarNoBanco(lerFiltros(req))
        .then(function (resultado) {
            var payload = formatarResposta ? formatarResposta(resultado) : resultado;
            res.json(payload);
        })
        .catch(function (erro) {
            console.error("Erro em dashboardAndreController:", erro);
            res.status(500).json(erro.sqlMessage || { erro: "Erro interno ao consultar alertas." });
        });
}

function formatarCriticidade(resultado) {
    var linha = resultado[0] || {};
    var total = Number(linha.total) || 0;
    var graves = Number(linha.graves) || 0;
    var indice = total > 0 ? Number(((graves / total) * 100).toFixed(1)) : 0;
    return { total: total, graves: graves, indice: indice };
}

function formatarComponenteCritico(resultado) {
    var linha = resultado[0];
    if (!linha) {
        return { componente: "—", total_alertas: 0, graves: 0 };
    }
    return {
        componente: linha.componente,
        total_alertas: Number(linha.total_alertas) || 0,
        graves: Number(linha.graves) || 0
    };
}

function formatarReincidencia(resultado) {
    var linha = resultado[0] || {};
    var total = Number(linha.total) || 0;
    var reincidentes = Number(linha.reincidentes) || 0;
    var taxa = total > 0 ? Number(((reincidentes / total) * 100).toFixed(1)) : 0;
    return { total: total, reincidentes: reincidentes, taxa: taxa };
}

function formatarTopOfensor(resultado) {
    var linha = resultado[0];
    if (!linha) {
        return { servidor: "—", total_alertas: 0 };
    }
    return {
        servidor: linha.servidor,
        total_alertas: Number(linha.total_alertas) || 0
    };
}

function indiceCriticidade(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarResumoCriticidade, formatarCriticidade);
}

function componenteCritico(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarComponenteCritico, formatarComponenteCritico);
}

function taxaReincidencia(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarTaxaReincidencia, formatarReincidencia);
}

function topOfensor(req, res) {
    responderConsulta(req, res, dashBoardAndreModel.buscarServidorTopOfensor, formatarTopOfensor);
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

function pad2(n) {
    return String(n).padStart(2, "0");
}

function formatarDataHoraPtBr(data) {
    return pad2(data.getDate()) + "/" + pad2(data.getMonth() + 1) + "/" + data.getFullYear() +
        " " + pad2(data.getHours()) + ":" + pad2(data.getMinutes());
}

function nomeArquivoPdf(data) {
    return "relatorio-gestao-alertas-" +
        data.getFullYear() + "-" + pad2(data.getMonth() + 1) + "-" + pad2(data.getDate()) + ".pdf";
}

function lerCabecalhoTexto(req, nome, padrao) {
    var valor = req.headers[nome];
    if (!valor) return padrao;
    try {
        return decodeURIComponent(String(valor)).trim() || padrao;
    } catch (erro) {
        return String(valor).trim() || padrao;
    }
}

async function coletarDadosRelatorio(req) {
    var agora = new Date();
    var filtros = lerFiltros(req);
    var resultados = await Promise.all([
        dashBoardAndreModel.buscarResumoCriticidade(filtros),
        dashBoardAndreModel.buscarComponenteCritico(filtros),
        dashBoardAndreModel.buscarTaxaReincidencia(filtros),
        dashBoardAndreModel.buscarServidorTopOfensor(filtros),
        dashBoardAndreModel.listarAlertasPorTurno(filtros),
        dashBoardAndreModel.listarAlertasPorComponente(filtros),
        dashBoardAndreModel.listarIncidentesRecentes(filtros)
    ]);

    return {
        agora: agora,
        hospital: lerCabecalhoTexto(req, "x-hospital-nome", "Unidade Hospitalar Monitorada"),
        usuario: lerCabecalhoTexto(req, "x-nome-usuario", "Gerente"),
        emitidoEm: formatarDataHoraPtBr(agora),
        kpis: {
            criticidade: formatarCriticidade(resultados[0]),
            componenteCritico: formatarComponenteCritico(resultados[1]),
            reincidencia: formatarReincidencia(resultados[2]),
            topOfensor: formatarTopOfensor(resultados[3])
        },
        porTurno: resultados[4] || [],
        porComponente: resultados[5] || [],
        incidentes: resultados[6] || []
    };
}

/**
 * Gera o PDF consolidado da Gestão de Alertas e envia para download direto.
 */
async function baixarRelatorioPdf(req, res) {
    if (!ehGerenteAutorizado(req, res)) return;

    try {
        var dados = await coletarDadosRelatorio(req);
        var buffer = await relatorioAlertasPdf.gerarPdf(dados);
        var arquivo = nomeArquivoPdf(dados.agora);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", 'attachment; filename="' + arquivo + '"');
        res.send(buffer);
    } catch (erro) {
        console.error("Erro ao gerar PDF de alertas:", erro);
        res.status(500).json({ erro: "Não foi possível gerar o relatório em PDF." });
    }
}

/**
 * Gera o PDF consolidado da Gestão de Alertas e envia para o canal configurado no Slack.
 */
async function enviarRelatorioSlack(req, res) {
    if (!ehGerenteAutorizado(req, res)) return;

    if (!slackService.configurado()) {
        return res.status(503).json({
            erro: "Integração com o Slack não configurada. Defina " +
                slackService.variaveisFaltando().join(" e ") + " no arquivo .env.dev ou .env.slack."
        });
    }

    try {
        var dados = await coletarDadosRelatorio(req);
        var buffer = await relatorioAlertasPdf.gerarPdf(dados);
        var arquivo = nomeArquivoPdf(dados.agora);
        var k = dados.kpis;

        var comentario = "*Relatório de Gestão de Alertas PACS — " + dados.hospital + "*\n" +
            "• Índice de Criticidade: " + k.criticidade.indice + "% (" + k.criticidade.graves + " graves de " + k.criticidade.total + ")\n" +
            "• Componente Mais Crítico: " + k.componenteCritico.componente + " (" + k.componenteCritico.graves + " graves)\n" +
            "• Taxa de Reincidência: " + k.reincidencia.taxa + "%\n" +
            "• Servidor Top Ofensor: " + k.topOfensor.servidor + " (" + k.topOfensor.total_alertas + " alertas)\n" +
            "• Incidentes Pendentes: " + dados.incidentes.length + "\n" +
            "_Emitido por " + dados.usuario + " em " + dados.emitidoEm + "_";

        var envio = await slackService.enviarPdf({
            buffer: buffer,
            nomeArquivo: arquivo,
            titulo: "Relatório de Gestão de Alertas PACS (" + dados.emitidoEm + ")",
            comentario: comentario
        });
        var canalUrl = await slackService.urlDoCanal();

        res.json({
            ok: true,
            mensagem: "Relatório PDF enviado com sucesso para o Slack!",
            permalink: envio.permalink,
            canal_url: canalUrl
        });
    } catch (erro) {
        if (erro instanceof slackService.SlackErro) {
            return res.status(502).json({ erro: slackService.mensagemAmigavel(erro) });
        }
        console.error("Erro ao enviar relatório de alertas ao Slack:", erro);
        res.status(500).json({ erro: "Não foi possível enviar o relatório para o Slack." });
    }
}

module.exports = {
    indiceCriticidade,
    componenteCritico,
    taxaReincidencia,
    topOfensor,
    alertasPorTurno,
    alertasPorComponente,
    filaIncidentes,
    baixarRelatorioPdf,
    enviarRelatorioSlack
};
