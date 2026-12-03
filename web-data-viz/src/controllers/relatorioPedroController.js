var model = require("../models/dashboardpedroModel");
var relatorioModel = require("../models/relatorioPedroModel");
var slack = require("../services/slackService");
var { gerarPdf } = require("../services/relatorioRamPdf");

// Evita spam no canal: um relatório por servidor a cada 30 segundos
var INTERVALO_MS = 30 * 1000;
var ultimoEnvio = {};

// ids da tabela categoria_alerta (iguais ao CATEGORIAS do python/dashboardpedro.py)
var CATEGORIA_POR_ID = { 1: "atencao", 2: "critico", 3: "bloqueio" };

function arredondar(valor, casas) {
    var fator = Math.pow(10, casas);
    return Math.round(valor * fator) / fator;
}

function nomeSeguro(texto) {
    return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "servidor";
}

// Mesmos dados que a dashboard mostra (consultas do dashboardpedroModel)
async function coletarDados(equipamentoId) {
    var r = await Promise.all([
        model.ultimaLeitura(equipamentoId), model.totalRamGb(equipamentoId), model.historico(equipamentoId),
        model.pico(equipamentoId), model.processos(equipamentoId), model.alertas(equipamentoId)
    ]);
    var ultima = r[0], totalGb = r[1];
    if (ultima.length === 0) return null;

    var alertas = { atencao: 0, critico: 0, bloqueio: 0 };
    r[5].forEach(function (linha) {
        var chave = CATEGORIA_POR_ID[linha.categoria];
        if (chave) alertas[chave] = Number(linha.qtd);
    });

    var percentual = Number(ultima[0].valor);
    var usada = totalGb === null ? null : arredondar(totalGb * percentual / 100, 1);

    return {
        limites: model.LIMITES_RAM,
        percentual: percentual,
        total_gb: totalGb === null ? null : arredondar(totalGb, 1),
        usada_gb: usada,
        disponivel_gb: usada === null ? null : arredondar(totalGb - usada, 1),
        pico: r[3].length > 0 ? { valor: Number(r[3][0].valor), hora: r[3][0].hora }
            : { valor: percentual, hora: ultima[0].hora.slice(0, 5) },
        historico: r[2].map(function (p) { return { hora: p.hora, valor: Number(p.valor) }; }),
        processos: r[4].map(function (p) { return { nome: p.nome, pid: p.pid, instancias: p.instancias, mb: Number(p.mb) }; }),
        alertas: alertas,
        ultima_leitura: ultima[0].hora
    };
}

// POST /dashboardpedro/relatorio/:equipamentoId
// Gera o PDF da dashboard, envia para o canal do Slack e devolve o link do canal.
async function emitirRelatorio(req, res) {
    var equipamentoId = Number(req.params.equipamentoId);
    if (!Number.isInteger(equipamentoId) || equipamentoId <= 0) {
        return res.status(400).json({ erro: "Equipamento inválido." });
    }
    if (typeof fetch !== "function") {
        return res.status(500).json({ erro: "Esta funcionalidade precisa do Node.js 18 ou superior." });
    }
    if (!slack.configurado()) {
        return res.status(503).json({
            erro: "Slack não configurado: falta " + slack.variaveisFaltando().join(" e ") +
                " no arquivo .env.dev (o mesmo do banco). Preencha e reinicie o servidor (Ctrl+C e npm start)."
        });
    }

    var agora = Date.now();
    var espera = INTERVALO_MS - (agora - (ultimoEnvio[equipamentoId] || 0));
    if (espera > 0) {
        return res.status(429).json({ erro: "Relatório recém-emitido. Aguarde " + Math.ceil(espera / 1000) + " s para emitir outro deste servidor." });
    }
    ultimoEnvio[equipamentoId] = agora; // também trava duplo clique durante o envio

    try {
        var equipamento = await relatorioModel.equipamentoDetalhe(equipamentoId);
        if (equipamento.length === 0) {
            ultimoEnvio[equipamentoId] = 0;
            return res.status(404).json({ erro: "Servidor não encontrado." });
        }

        var dados = await coletarDados(equipamentoId);
        if (dados === null) {
            ultimoEnvio[equipamentoId] = 0;
            return res.status(409).json({ erro: "Este servidor ainda não tem leituras de RAM para gerar o relatório." });
        }

        var emitido = new Date();
        dados.servidor = {
            nome: equipamento[0].nome,
            hospital: equipamento[0].hospital,
            mac: equipamento[0].mac_adress
        };
        dados.emitidoEm = emitido.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

        var pdf = await gerarPdf(dados);
        // mesmo fuso do texto do relatório (Brasília), ex.: 20261130-1714
        var carimbo = new Intl.DateTimeFormat("sv-SE", {
            timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hour12: false
        }).format(emitido).replace(/-/g, "").replace(" ", "-").replace(":", "");
        var nomeArquivo = "relatorio-ram-" + nomeSeguro(dados.servidor.nome) + "-" + carimbo + ".pdf";

        await slack.enviarPdf({
            buffer: pdf,
            nomeArquivo: nomeArquivo,
            titulo: "Relatório de RAM - " + dados.servidor.nome,
            comentario: ":bar_chart: Relatório de memória RAM de *" + dados.servidor.nome + "* (" + dados.servidor.hospital + ")" +
                " - uso atual " + String(dados.percentual).replace(".", ",") + "%. Emitido em " + dados.emitidoEm + "."
        });

        var canalUrl = await slack.urlDoCanal();
        res.json({ ok: true, arquivo: nomeArquivo, canal_url: canalUrl });
    } catch (erro) {
        ultimoEnvio[equipamentoId] = 0;
        console.error("emitirRelatorio:", erro.codigo || "", erro.message);
        var doSlack = erro instanceof slack.SlackErro;
        res.status(doSlack ? 502 : 500).json({
            erro: doSlack ? slack.mensagemAmigavel(erro) : "Falha ao gerar o relatório."
        });
    }
}

module.exports = { emitirRelatorio };