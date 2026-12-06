const dashboardRedeModel = require("../models/dashboardRedeModel");

const PONTOS_MEDIDOS = 15;   // últimos 15 pontos aparecem como "medido"
const PONTOS_PREVISAO = 10;  // próximos 10 pontos previstos
const PONTOS_REGRESSAO = 20; // quantos pontos recentes entram no cálculo

const fs = require("fs");
const { execFile } = require("child_process");
const path = require("path");
const { resolverPython } = require("../utils/pythonPath");
// ---------------------------------------------------------------
// Vazão atual de recepção (Rx)
// O Java já grava o valor em Mbps, então aqui só arredondamos.
// ---------------------------------------------------------------
function recepcao(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.recepcao(idEquipamento)
        .then(linhas => {
            if (linhas.length === 0) {
                return res.status(200).json({ rxMbps: null });
            }

            const mbps = Number(linhas[0].valor_captura);

            res.status(200).json({
                rxMbps: Math.round(mbps * 10) / 10
            });
        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

// Vazão atual de envio (Tx)

function envio(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.envio(idEquipamento)
        .then(linhas => {
            if (linhas.length === 0) {
                return res.status(200).json({ txMbps: null });
            }

            const mbps = Number(linhas[0].valor_captura);

            res.status(200).json({
                txMbps: Math.round(mbps * 10) / 10
            });
        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function utilizacaoBanda(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.utilizacaoBanda(idEquipamento)
        .then(linhas => {
            if (linhas.length === 0) {
                return res.status(200).json({
                    utilizacaoBandaPct: null
                });
            }

            const valores = linhas.map(linha =>
                Number(linha.valor_captura)
            );

            const percentual = Math.max(...valores);

            res.status(200).json({
                utilizacaoBandaPct: Math.round(percentual)
            });
        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

// alertas de Rede

function alertasAtivosRede(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.alertasAtivosRede(idEquipamento)
        .then(linhas => {

            const quantidade = Number(linhas[0].quantidade_alertas);

            res.status(200).json({
                alertasAtivos24h: quantidade
            });

        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function historicoTrafego(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.historicoTrafego(idEquipamento)
        .then(linhas => {

            const horarios = new Map();

            linhas.forEach(linha => {

                const data = new Date(linha.data_hora);

                const minuto = Math.floor(
                    data.getTime() / 60000
                ) * 60000;

                if (!horarios.has(minuto)) {
                    horarios.set(minuto, {
                        rx: null,
                        tx: null
                    });
                }

                const registro = horarios.get(minuto);

                const comp = String(linha.componente || '').trim().toLowerCase();

                if (comp === 'rede - download') {
                    registro.rx = Number(linha.valor_captura);
                }

                if (comp === 'rede - upload') {
                    registro.tx = Number(linha.valor_captura);
                }
            });

            const labels = [];
            const rxMbps = [];
            const txMbps = [];

            horarios.forEach((registro, minuto) => {

                labels.push(
                    new Date(minuto).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'America/Sao_Paulo'
                    })
                );

                rxMbps.push(registro.rx);
                txMbps.push(registro.tx);
            });

            res.status(200).json({
                labels,
                rxMbps,
                txMbps,
                capacidadeMbps: null
            });

        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}
// ---------------------------------------------------------------
// Previsão de latência
// ---------------------------------------------------------------

// Regressão linear simples: y = a + b*x
function regressaoLinear(valores) {
    const n = valores.length;
    let somaX = 0, somaY = 0, somaXY = 0, somaXX = 0;
    valores.forEach((y, x) => {
        somaX += x; somaY += y; somaXY += x * y; somaXX += x * x;
    });
    const den = n * somaXX - somaX * somaX;
    const b = den === 0 ? 0 : (n * somaXY - somaX * somaY) / den;
    const a = (somaY - b * somaX) / n;
    return { a, b };
}

const formatarHora = (data) =>
    data.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo"
    });

function previsaoLatencia(req, res) {
    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
    return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.previsaoLatencia(idEquipamento)
        .then(linhas => {
            // sem dados: devolve arrays vazios para o front não quebrar
            if (linhas.length < 2) {
                return res.status(200).json({
                    historicoLabels: [], historicoMs: [],
                    previsaoLabels: [], previsaoMs: []
                });
            }

            const valores = linhas.map(l => Number(l.valor_captura));
            const datas = linhas.map(l => new Date(l.data_hora));

            // histórico exibido: últimos 15 pontos
            const historicoMs = valores.slice(-PONTOS_MEDIDOS);
            const historicoDatas = datas.slice(-PONTOS_MEDIDOS);

            // intervalo médio entre leituras (fallback: 1 minuto)
            const intervaloMs = (datas[datas.length - 1] - datas[0]) / (datas.length - 1) || 60000;

            // previsão por regressão linear nos pontos mais recentes
            const base = valores.slice(-PONTOS_REGRESSAO);
            const { a, b } = regressaoLinear(base);

            const previsaoMs = [];
            const previsaoLabels = [];
            const ultimaData = datas[datas.length - 1];

            for (let i = 1; i <= PONTOS_PREVISAO; i++) {
                const x = base.length - 1 + i;
                previsaoMs.push(Math.max(0, Math.round(a + b * x)));
                previsaoLabels.push(formatarHora(new Date(ultimaData.getTime() + i * intervaloMs)));
            }

            res.status(200).json({
                historicoLabels: historicoDatas.map(formatarHora),
                historicoMs: historicoMs.map(v => Math.round(v)),
                previsaoLabels,
                previsaoMs
            });
        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function rankingLatencia(req, res) {

    const idEquipamento = Number(req.params.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
        return res.status(400).json("ID do equipamento inválido");
    }

    dashboardRedeModel.rankingLatencia(idEquipamento)
        .then(linhas => {

            const picos = linhas.map(linha => {

                const inicio = new Date(
                    linha.intervalo_60_min.replace(' ', 'T') + '-03:00'
                );

                const fim = new Date(
                    inicio.getTime() + 3600000
                );

                return {
                    inicio: inicio.toISOString(),
                    fim: fim.toISOString(),
                    latenciaMs: Number(linha.pico_latencia)
                };
            });

            res.status(200).json({ picos });

        })
        .catch(erro => {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

function gerarRelatorio(req, res) {

    const idEquipamento = Number(req.body.id_equipamento);

    if (!Number.isSafeInteger(idEquipamento) ||
        idEquipamento <= 0) {

        return res.status(400).json({
            sucesso: false,
            mensagem: "Equipamento inválido."
        });

    }

    const pythonPath = resolverPython();
    const scriptPath = process.env.RELATORIO_SCRIPT || path.resolve("monitoramento-python-hardware/relatorio-rede.py");

    if (!fs.existsSync(scriptPath)) {

        return res.status(500).json({
            sucesso: false,
            mensagem: "Script do relatório de rede não encontrado."
        });

    }

    console.log("Gerando relatório do equipamento:", idEquipamento);

    execFile(
        pythonPath,

        [
            scriptPath,
            "--equipamento",
            String(idEquipamento)
        ],

        {
            cwd: path.dirname(scriptPath),
            timeout: 120000,
            maxBuffer: 1024 * 1024
        },

        function (erro, stdout, stderr) {

            if (erro) {

    console.error("========== ERRO PYTHON ==========");
    console.error("Código:", erro.code);
    console.error("Mensagem:", erro.message);
    console.error("STDOUT:", stdout);
    console.error("STDERR:", stderr);
    console.error("=================================");

    return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar ou enviar o relatório."
    });

            }

            const linhas = stdout.trim().split(/\r?\n/);

            const slackUrl = linhas.reverse().find(
                linha => linha.trim().startsWith("https://")
            )?.trim();

            if (!slackUrl) {
                return res.status(500).json({
                    sucesso: false,
                    mensagem: "Link do Slack não encontrado."
                });

            }

            try {

                const destino = new URL(slackUrl);

                if (destino.protocol !== "https:" ||
                    !(destino.hostname === "slack.com" ||
                      destino.hostname.endsWith(".slack.com"))) {

                    throw new Error("URL inválida");

                }

            } catch {

                return res.status(500).json({
                    sucesso: false,
                    mensagem: "Endereço do Slack inválido."
                });

            }

            console.log("Relatório enviado com sucesso!");

            return res.status(200).json({
                sucesso: true,
                slackUrl: slackUrl
            });

        }
    );

}

module.exports = {recepcao, envio, utilizacaoBanda, alertasAtivosRede, historicoTrafego, previsaoLatencia, rankingLatencia, gerarRelatorio};