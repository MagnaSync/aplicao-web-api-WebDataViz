var path = require("path");
var { execFile } = require("child_process");
var { resolverPython } = require("../utils/pythonPath");
var dashboardDanielModel = require("../models/dashboardDanielModel");

// Extrai o hospitalId da query string quando válido, ou retorna null para visão global
function extrairHospitalId(req) {
    var bruto = req.query.hospitalId;
    if (!bruto || bruto === "todos") return null;
    var numero = Number(bruto);
    return Number.isInteger(numero) && numero > 1 ? numero : null;
}

// Soma quantidades de chamados por status e extrai o MTTR dos finalizados
function resumirStatusChamados(linhas) {
    var resumo = {
        abertos: 0,
        em_andamento: 0,
        finalizados: 0,
        cancelados: 0,
        total_chamados: 0,
        chamados_abertos: 0,
        mttr_minutos: null
    };

    for (var i = 0; i < linhas.length; i++) {
        var row = linhas[i];
        var qtd = Number(row.qtd || 0);

        if (row.status_chamado === "Aberto") {
            resumo.abertos += qtd;
        } else if (row.status_chamado === "Em Andamento") {
            resumo.em_andamento += qtd;
        } else if (row.status_chamado === "Finalizado") {
            resumo.finalizados += qtd;
            if (row.mttr_minutos != null) {
                resumo.mttr_minutos = Number(row.mttr_minutos);
            }
        } else if (row.status_chamado === "Cancelado") {
            resumo.cancelados += qtd;
        }
    }

    resumo.total_chamados = resumo.abertos + resumo.em_andamento + resumo.finalizados + resumo.cancelados;
    resumo.chamados_abertos = resumo.abertos + resumo.em_andamento;
    return resumo;
}

function normalizarSeveridade(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

// Preenche totais de alertas por severidade e calcula o índice de criticidade do hospital
function preencherAlertas(hosp, severidades) {
    hosp.alertas_bloqueio = 0;
    hosp.alertas_criticos = 0;
    hosp.alertas_atencao = 0;
    hosp.total_alertas = 0;

    for (var i = 0; i < severidades.length; i++) {
        var s = severidades[i];
        if (Number(s.hospital_id) !== hosp.hospital_id) continue;

        var qtd = Number(s.qtd || 0);
        var sev = normalizarSeveridade(s.severidade);
        if (sev === "bloqueio") {
            hosp.alertas_bloqueio += qtd;
        } else if (sev === "critico") {
            hosp.alertas_criticos += qtd;
        } else if (sev === "atencao") {
            hosp.alertas_atencao += qtd;
        }
        hosp.total_alertas += qtd;
    }

    hosp.indice_criticidade =
        (hosp.alertas_bloqueio * 3) +
        (hosp.alertas_criticos * 2) +
        hosp.alertas_atencao;
}

// Preenche totais de chamados por status e o MTTR do hospital
function preencherChamados(hosp, chamados) {
    var doHospital = [];
    for (var i = 0; i < chamados.length; i++) {
        if (Number(chamados[i].hospital_id) === hosp.hospital_id) {
            doHospital.push(chamados[i]);
        }
    }

    var resumo = resumirStatusChamados(doHospital);
    hosp.chamados_somente_abertos = resumo.abertos;
    hosp.chamados_em_andamento = resumo.em_andamento;
    hosp.chamados_finalizados = resumo.finalizados;
    hosp.chamados_cancelados = resumo.cancelados;
    hosp.chamados_abertos = resumo.chamados_abertos;
    hosp.mttr_minutos = resumo.mttr_minutos;
}

// Preenche o componente com maior volume de alertas no hospital
function preencherGargalo(hosp, gargalos) {
    hosp.principal_gargalo = null;
    hosp.gargalo_qtd = 0;

    for (var i = 0; i < gargalos.length; i++) {
        if (Number(gargalos[i].hospital_id) === hosp.hospital_id) {
            hosp.principal_gargalo = gargalos[i].componente;
            hosp.gargalo_qtd = Number(gargalos[i].qtd || 0);
            break;
        }
    }
}

// Preenche quantidade de servidores em estado crítico no hospital
function preencherServidores(hosp, criticos) {
    hosp.servidores_criticos = 0;

    for (var j = 0; j < criticos.length; j++) {
        if (Number(criticos[j].hospital_id) === hosp.hospital_id) {
            hosp.servidores_criticos = Number(criticos[j].servidores_criticos || 0);
            break;
        }
    }
}

// Monta a lista de hospitais juntando os SELECTs simples por hospital
function montarCarteira() {
    return Promise.all([
        dashboardDanielModel.listarHospitaisBase(),
        dashboardDanielModel.obterSeveridadesPorHospital(),
        dashboardDanielModel.obterChamadosPorHospital(),
        dashboardDanielModel.obterGargalosPorHospital(),
        dashboardDanielModel.contarServidoresCriticosPorHospital()
    ]).then(function (resultados) {
        var hospitais = resultados[0];
        var severidades = resultados[1];
        var chamados = resultados[2];
        var gargalos = resultados[3];
        var criticos = resultados[4];

        for (var i = 0; i < hospitais.length; i++) {
            var hosp = hospitais[i];
            hosp.hospital_id = Number(hosp.hospital_id);
            hosp.total_maquinas = Number(hosp.total_maquinas || 0);
            hosp.cliente_desde = hosp.cliente_desde || null;

            preencherAlertas(hosp, severidades);
            preencherChamados(hosp, chamados);
            preencherGargalo(hosp, gargalos);
            preencherServidores(hosp, criticos);
        }

        hospitais.sort(function (x, y) {
            return (y.indice_criticidade - x.indice_criticidade) ||
                (y.alertas_bloqueio - x.alertas_bloqueio) ||
                (y.alertas_criticos - x.alertas_criticos) ||
                String(x.nome_cliente || "").localeCompare(String(y.nome_cliente || ""), "pt-BR");
        });

        return hospitais;
    });
}

// Busca os 3 KPIs operacionais (Saúde da Coleta, MTTR da Semana e Média de Chamados/Servidor)
function obterKpisGlobais(req, res) {
    var hospitalId = extrairHospitalId(req);

    Promise.all([
        dashboardDanielModel.obterSaudeColeta(hospitalId),
        dashboardDanielModel.obterMetricasChamados(hospitalId),
        dashboardDanielModel.obterHospitalMaisChamados30d(hospitalId)
    ])
        .then(function (resultados) {
            var coleta = resultados[0][0] || {};
            var chamados = resultados[1][0] || {};
            var maisChamados = resultados[2][0] || null;

            var totalHospitais = Number(coleta.total_hospitais || 0);
            var totalServidores = Number(coleta.total_servidores || 0);
            var servidoresOnline = Number(coleta.servidores_online || 0);
            var saudeColetaPct = Number(coleta.saude_coleta_pct || 0);

            var mttrAtual = Number(chamados.mttr_semana_atual || 0);
            var mttrAnterior = Number(chamados.mttr_semana_anterior || 0);
            var totalChamadosSemana = Number(chamados.total_chamados_semana || 0);

            var variacaoMttrPct = mttrAnterior > 0
                ? Math.round(((mttrAtual - mttrAnterior) * 100) / mttrAnterior)
                : 0;
            var mediaChamadosServidor = totalServidores > 0
                ? Number((totalChamadosSemana / totalServidores).toFixed(2))
                : 0;

            res.status(200).json({
                total_hospitais: totalHospitais,
                total_servidores: totalServidores,
                servidores_online: servidoresOnline,
                saude_coleta_pct: saudeColetaPct,
                mttr_semana_atual: mttrAtual,
                mttr_semana_anterior: mttrAnterior,
                variacao_mttr_pct: variacaoMttrPct,
                total_chamados_semana: totalChamadosSemana,
                media_chamados_servidor: mediaChamadosServidor,
                kpi_mais_chamados: maisChamados
            });
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Formata os últimos 7 dias contínuos para o gráfico de Chamados Abertos vs. Finalizados
function obterChamadosDiarios(req, res) {
    var hospitalId = extrairHospitalId(req);
    var diasSemana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

    Promise.all([
        dashboardDanielModel.obterChamadosAbertosPorDia(hospitalId),
        dashboardDanielModel.obterChamadosFinalizadosPorDia(hospitalId)
    ])
        .then(function (resultados) {
            var abertosPorDia = {};
            var finalizadosPorDia = {};

            for (var i = 0; i < resultados[0].length; i++) {
                abertosPorDia[resultados[0][i].dia_iso] = Number(resultados[0][i].qtd || 0);
            }
            for (var j = 0; j < resultados[1].length; j++) {
                finalizadosPorDia[resultados[1][j].dia_iso] = Number(resultados[1][j].qtd || 0);
            }

            var serie = [];
            var hoje = new Date();
            for (var offset = 6; offset >= 0; offset--) {
                var data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - offset);
                var ano = data.getFullYear();
                var mes = String(data.getMonth() + 1).padStart(2, "0");
                var dia = String(data.getDate()).padStart(2, "0");
                var iso = `${ano}-${mes}-${dia}`;

                serie.push({
                    dia_iso: iso,
                    label: `${diasSemana[data.getDay()]} (${dia}/${mes})`,
                    abertos: abertosPorDia[iso] || 0,
                    finalizados: finalizadosPorDia[iso] || 0
                });
            }

            res.status(200).json(serie);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Retorna o MTTR médio das últimas 4 semanas (Sem 1 a Sem 4)
function obterEvolucaoMttr(req, res) {
    var hospitalId = extrairHospitalId(req);

    dashboardDanielModel.obterEvolucaoMttrSemanal(hospitalId)
        .then(function (linhas) {
            var mapa = {};
            for (var i = 0; i < linhas.length; i++) {
                mapa[Number(linhas[i].semana_num)] = Number(linhas[i].mttr_minutos || 0);
            }

            var serie = [];
            for (var sem = 1; sem <= 4; sem++) {
                serie.push({
                    label: `Sem ${sem}`,
                    mttr_minutos: mapa[sem] || 0
                });
            }

            res.status(200).json(serie);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Retorna o ranking ponderado de hospitais (ou servidores PACS quando filtrado)
function obterRankingIncidentes(req, res) {
    var hospitalId = extrairHospitalId(req);

    dashboardDanielModel.obterRankingProblemas(hospitalId)
        .then(function (linhas) {
            var itens = linhas.map(function (item) {
                return {
                    item_id: Number(item.item_id),
                    label_nome: item.label_nome,
                    bloqueio: Number(item.bloqueio || 0),
                    criticos: Number(item.criticos || 0),
                    atencao: Number(item.atencao || 0),
                    total_incidentes: Number(item.total_incidentes || 0),
                    indice_criticidade: Number(item.indice_criticidade || 0)
                };
            });

            res.status(200).json({
                nivel: hospitalId ? "servidor" : "hospital",
                itens: itens
            });
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Retorna o MTTR médio por nível de severidade na ordem Bloqueio, Crítico e Atenção
function obterMttrPorSeveridade(req, res) {
    var hospitalId = extrairHospitalId(req);

    dashboardDanielModel.obterMttrPorSeveridade(hospitalId)
        .then(function (linhas) {
            var mapa = {};
            for (var i = 0; i < linhas.length; i++) {
                mapa[normalizarSeveridade(linhas[i].severidade)] = Number(linhas[i].mttr_minutos || 0);
            }

            var categorias = ["Bloqueio", "Crítico", "Atenção"];
            var resultado = categorias.map(function (sev) {
                return {
                    severidade: sev,
                    mttr_minutos: mapa[normalizarSeveridade(sev)] || 0
                };
            });

            res.status(200).json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Retorna a lista consolidada dos hospitais monitorados
function obterRelatorioCarteira(req, res) {
    montarCarteira()
        .then(function (carteira) {
            res.status(200).json(carteira);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Retorna o histórico recente de incidentes e chamados
function obterHistoricoIncidentes(req, res) {
    dashboardDanielModel.obterHistoricoIncidentes()
        .then(function (resultado) {
            res.status(200).json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

// Gera o relatório PDF via Python e faz o download ou envia para o Slack
function exportarRelatorioPdf(req, res) {
    var destino = req.query.destino === "slack" ? "slack" : "download";
    var python = resolverPython();
    var script = path.resolve("scripts/relatorioAdminPDF.py");
    var pdf = path.resolve("scripts/relatorio-admin.pdf");

    var args = destino === "slack" ? [script, "slack"] : [script];

    execFile(python, args, { cwd: path.dirname(script) }, function (erro, stdout, stderr) {
        if (erro) {
            console.error("Erro no PDF/Slack:", stderr || erro.message);
            return res.status(500).json({
                erro: "Falha ao processar relatório.",
                detalhe: (stderr || erro.message || "").trim()
            });
        }

        if (destino === "slack") {
            return res.status(200).json({ mensagem: "Relatório enviado para o canal do Slack!" });
        }

        res.download(pdf);
    });
}

// Gráfico: Histórico de saúde da coleta (quedas por dia, 30 dias)
function obterHistoricoSaudeColeta(req, res) {
    var hospitalId = extrairHospitalId(req);

    dashboardDanielModel.obterHistoricoSaudeColeta(hospitalId)
        .then(function (resultado) {
            res.status(200).json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage || erro.message);
        });
}

module.exports = {
    obterKpisGlobais,
    obterChamadosDiarios,
    obterEvolucaoMttr,
    obterRankingIncidentes,
    obterMttrPorSeveridade,
    obterHistoricoSaudeColeta,
    obterRelatorioCarteira,
    obterHistoricoIncidentes,
    exportarRelatorioPdf
};
