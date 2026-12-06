var discoModel = require("../models/discoModel");

const { execFile } = require("child_process");
const path = require("path");
const { resolverPython } = require("../utils/pythonPath");

function calcularMetricasPreditivas(servidor, historico, leiturasRecentes = []) {
    const capacidadeTotalGb = Number(servidor.capacidadeTotalGb) || 1000;
    const limiteCriticoPct = Number(servidor.limiteCriticoPct) > 0 && Number(servidor.limiteCriticoPct) <= 100
        ? Number(servidor.limiteCriticoPct)
        : 90;

    let historicoPct = historico.map((item) => Number(item.ocupacaoPct));
    const ocupacaoAtualPct = servidor.ocupacaoAtualPct !== null
        ? Number(servidor.ocupacaoAtualPct)
        : (historicoPct.length > 0 ? historicoPct[historicoPct.length - 1] : 0);

    if (historicoPct.length === 0) {
        historicoPct = [ocupacaoAtualPct];
    }

    const utilizadoAtualGb = Number(((ocupacaoAtualPct / 100) * capacidadeTotalGb).toFixed(1));
    const limiteGb = (limiteCriticoPct / 100) * capacidadeTotalGb;
    const margemGb = Math.max(0, limiteGb - utilizadoAtualGb);

    const labelsConsumo14d = [];
    const consumoDiario14dGb = [];

    if (historico.length > 1) {
        // Caso padrão: vários dias coletados no banco
        for (let i = 0; i < historico.length; i++) {
            labelsConsumo14d.push(historico[i].dataFormatada);
            if (i === 0) {
                consumoDiario14dGb.push(0);
            } else {
                const gbAtual = (Number(historico[i].ocupacaoPct) / 100) * capacidadeTotalGb;
                const gbAnterior = (Number(historico[i - 1].ocupacaoPct) / 100) * capacidadeTotalGb;
                const variacao = Math.max(0, Number((gbAtual - gbAnterior).toFixed(2)));
                consumoDiario14dGb.push(variacao);
            }
        }
    } else if (leiturasRecentes.length > 1) {
        // Caso de captura no mesmo dia: usa a variação entre as últimas leituras do Python
        const ordenadas = [...leiturasRecentes].reverse();
        for (let i = 0; i < ordenadas.length; i++) {
            labelsConsumo14d.push(ordenadas[i].horaFormatada);
            if (i === 0) {
                consumoDiario14dGb.push(0);
            } else {
                const gbAtual = (Number(ordenadas[i].ocupacaoPct) / 100) * capacidadeTotalGb;
                const gbAnterior = (Number(ordenadas[i - 1].ocupacaoPct) / 100) * capacidadeTotalGb;
                const variacao = Math.max(0, Number((gbAtual - gbAnterior).toFixed(3)));
                consumoDiario14dGb.push(variacao);
            }
        }
    } else if (historico.length === 1) {
        labelsConsumo14d.push(historico[0].dataFormatada);
        consumoDiario14dGb.push(0);
    }

    // Taxa média de crescimento (GB/dia)
    const variacoesPositivas = consumoDiario14dGb.slice(-7).filter((v) => v > 0);
    const taxaCrescimentoGbDia = variacoesPositivas.length > 0
        ? Number((variacoesPositivas.reduce((acc, val) => acc + val, 0) / variacoesPositivas.length).toFixed(2))
        : 0;

    // Previsão de dias restantes até o limite crítico
    let diasRestantes = 999;
    if (ocupacaoAtualPct >= limiteCriticoPct) {
        diasRestantes = 0;
    } else if (taxaCrescimentoGbDia > 0) {
        diasRestantes = Number((margemGb / taxaCrescimentoGbDia).toFixed(1));
    }

    const dataEstimada = new Date();
    dataEstimada.setDate(dataEstimada.getDate() + Math.round(diasRestantes));
    const dataEstimadaSaturacao = diasRestantes >= 999
        ? "Sem tendência de alta"
        : dataEstimada.toLocaleDateString("pt-BR");

    // Projeção linear para os próximos 15 dias (%)
    const taxaCrescimentoPctDia = (taxaCrescimentoGbDia / capacidadeTotalGb) * 100;
    const projecao15dPct = [];
    for (let dia = 1; dia <= 15; dia++) {
        const valorProjetado = Math.min(100, Number((ocupacaoAtualPct + taxaCrescimentoPctDia * dia).toFixed(2)));
        projecao15dPct.push(valorProjetado);
    }

    return {
        id: servidor.idEquipamento,
        hospital: servidor.hospital,
        hostname: servidor.nomeServidor || `PACS-SRV-${String(servidor.idEquipamento).padStart(2, "0")}`,
        nomeExibicao: servidor.nomeServidor || `PACS-SRV-${String(servidor.idEquipamento).padStart(2, "0")} – ${servidor.fabricante}`,
        macAddress: servidor.macAddress,
        capacidadeTotalGb,
        utilizadoAtualGb,
        ocupacaoAtualPct: Number(ocupacaoAtualPct.toFixed(1)),
        limiteCriticoPct,
        taxaCrescimentoGbDia,
        diasRestantes,
        dataEstimadaSaturacao,
        historico30dPct: historicoPct.slice(-30),
        projecao15dPct,
        labelsConsumo14d: labelsConsumo14d.slice(-14),
        consumoDiario14dGb: consumoDiario14dGb.slice(-14)
    };
}

async function listarResumoServidores(req, res) {
    try {
        const hospitalId = req.query.hospitalId || null;
        const servidores = await discoModel.listarServidoresDisco(hospitalId);

        if (servidores.length === 0) {
            return res.status(204).send();
        }

        const listaCompleta = await Promise.all(
            servidores.map(async (srv) => {
                const historico = await discoModel.buscarHistoricoDiarioDisco(srv.idEquipamento, 30);
                const leiturasRecentes = await discoModel.buscarLeiturasRecentesDisco(srv.idEquipamento, 15);
                return calcularMetricasPreditivas(srv, historico, leiturasRecentes);
            })
        );

        // Ordena pelo menor prazo até o limite crítico (priorização da Bianca)
        listaCompleta.sort((a, b) => a.diasRestantes - b.diasRestantes);

        return res.status(200).json(listaCompleta);
    } catch (erro) {
        console.error("Erro ao listar resumo de disco:", erro);
        return res.status(500).json({ erro: "Erro interno ao consultar capacidade de disco.", detalhe: erro.sqlMessage || erro.message });
    }
}

async function obterDetalhesServidor(req, res) {
    const idEquipamento = req.params.idEquipamento;

    if (!idEquipamento || isNaN(Number(idEquipamento))) {
        return res.status(400).json({ erro: "ID do equipamento inválido." });
    }

    try {
        const servidores = await discoModel.listarServidoresDisco(null);
        const servidorAlvo = servidores.find((s) => Number(s.idEquipamento) === Number(idEquipamento));

        if (!servidorAlvo) {
            return res.status(404).json({ erro: "Servidor PACS não encontrado ou sem monitoramento de disco." });
        }

        const historico = await discoModel.buscarHistoricoDiarioDisco(idEquipamento, 30);
        const leiturasRecentes = await discoModel.buscarLeiturasRecentesDisco(idEquipamento, 15);
        const payload = calcularMetricasPreditivas(servidorAlvo, historico, leiturasRecentes);

        return res.status(200).json(payload);
    } catch (erro) {
        console.error("Erro ao obter detalhes do servidor:", erro);
        return res.status(500).json({ erro: "Erro ao processar projeção de disco.", detalhe: erro.sqlMessage || erro.message });
    }
}

async function exportarRelatorioSlack(req, res) {
    const dadosRelatorio = req.body;

    if (!dadosRelatorio || !dadosRelatorio.hostname) {
        return res.status(400).json({ erro: "Dados do servidor ausentes para exportação." });
    }

    const botToken = process.env.SLACK_BOT || process.env.SLACK_BOT_TOKEN;
    const channelId = process.env.SLACK_CHANNEL || process.env.SLACK_CHANNEL_ID || process.env.SLACK_CHANNEL_RELATORIO_ID;

    if (!botToken || !channelId) {
        return res.status(400).json({
            erro: "SLACK_BOT ou SLACK_CHANNEL não configurados no .env."
        });
    }

    const caminhoScript = path.join(__dirname, "..", "..", "scripts", "relatorio_slack.py");
    const comandoPython = resolverPython();

    execFile(comandoPython, [caminhoScript, JSON.stringify(dadosRelatorio)], (erro, stdout, stderr) => {
        if (erro) {
            console.error("Erro ao gerar/enviar PDF via Python:", stderr || erro.message);
            return res.status(502).json({
                erro: "Falha ao gerar ou enviar o PDF para o Slack.",
                detalhe: stderr || erro.message
            });
        }

        return res.status(200).json({
            enviadoSlack: true,
            mensagem: "Relatório em PDF gerado e anexado com sucesso no canal #relatorios-dicom!"
        });
    });
}

module.exports = {
    listarResumoServidores,
    obterDetalhesServidor,
    exportarRelatorioSlack
};