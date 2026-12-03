// Envio de arquivos para o Slack (API oficial, fluxo novo de upload em 3 passos).
// Credenciais: SLACK_BOT_TOKEN e SLACK_CHANNEL_ID, lidas do .env.dev (ou .env, conforme o app.js).
// Opcionalmente também de um arquivo .env.slack.
// Escopo necessário no bot: files:write  |  o bot precisa estar convidado no canal.
var path = require("path");

// dotenv não sobrescreve variáveis que já existam (ex.: se você preferir pôr no .env.dev)
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env.slack") });

function apiBase() {
    return process.env.SLACK_API_BASE || "https://slack.com/api"; // SLACK_API_BASE só é usada em testes
}

// Nomes das variáveis que estão ausentes ou vazias (nunca devolve os valores)
function variaveisFaltando() {
    return ["SLACK_BOT_TOKEN", "SLACK_CHANNEL_ID"].filter(function (nome) {
        return !String(process.env[nome] || "").trim();
    });
}

function configurado() {
    return variaveisFaltando().length === 0;
}

function SlackErro(codigo, detalhe) {
    this.name = "SlackErro";
    this.codigo = codigo;
    this.message = detalhe || codigo;
}
SlackErro.prototype = Object.create(Error.prototype);

var MENSAGENS = {
    invalid_auth: "O token do bot do Slack é inválido ou foi revogado.",
    not_authed: "O token do bot do Slack não foi informado.",
    token_revoked: "O token do bot do Slack foi revogado. Gere um novo.",
    account_inactive: "O token do bot do Slack está inativo.",
    missing_scope: "O bot do Slack precisa do escopo files:write (reinstale o app depois de adicionar).",
    not_in_channel: "O bot não está no canal. No Slack, digite /invite @NomeDoBot dentro do canal.",
    channel_not_found: "Canal do Slack não encontrado. Confira o SLACK_CHANNEL_ID e se o bot está no canal.",
    is_archived: "O canal do Slack está arquivado.",
    ratelimited: "O Slack limitou as requisições. Tente novamente em instantes."
};

function mensagemAmigavel(erro) {
    if (erro instanceof SlackErro) {
        return MENSAGENS[erro.codigo] || ("O Slack recusou o envio (" + erro.codigo + ").");
    }
    return "Não foi possível falar com o Slack.";
}

async function chamarSlack(metodo, corpo, comoJson) {
    var cabecalhos = { Authorization: "Bearer " + process.env.SLACK_BOT_TOKEN };
    var body;
    if (comoJson) {
        cabecalhos["Content-Type"] = "application/json; charset=utf-8";
        body = JSON.stringify(corpo);
    } else {
        body = new URLSearchParams(corpo); // vira application/x-www-form-urlencoded
    }

    var resposta = await fetch(apiBase() + "/" + metodo, { method: "POST", headers: cabecalhos, body: body });
    var dados = await resposta.json();
    if (!dados.ok) throw new SlackErro(dados.error || "erro_desconhecido");
    return dados;
}

// Sobe o PDF e compartilha no canal configurado.
async function enviarPdf(opcoes) {
    var buffer = opcoes.buffer;

    // 1) pede ao Slack um endereço de upload
    var passo1 = await chamarSlack("files.getUploadURLExternal", {
        filename: opcoes.nomeArquivo,
        length: String(buffer.length)
    }, false);

    // 2) envia os bytes do arquivo
    var upload = await fetch(passo1.upload_url, { method: "POST", body: buffer });
    if (!upload.ok) throw new SlackErro("falha_upload", "Falha ao enviar o arquivo (HTTP " + upload.status + ").");

    // 3) conclui e posta no canal
    var passo3 = await chamarSlack("files.completeUploadExternal", {
        files: [{ id: passo1.file_id, title: opcoes.titulo }],
        channel_id: process.env.SLACK_CHANNEL_ID,
        initial_comment: opcoes.comentario || ""
    }, true);

    var arquivo = passo3.files && passo3.files[0];
    return { permalink: arquivo ? arquivo.permalink : null };
}

// Endereço para abrir o canal no navegador/app do Slack.
var urlCache = null;
async function urlDoCanal() {
    if (urlCache) return urlCache;
    var canal = process.env.SLACK_CHANNEL_ID;
    try {
        var info = await chamarSlack("auth.test", {}, false); // devolve a URL do workspace
        if (info.url) {
            urlCache = info.url.replace(/\/?$/, "/") + "archives/" + canal;
            return urlCache;
        }
    } catch (erro) { /* usa o link genérico abaixo */ }
    return "https://slack.com/app_redirect?channel=" + canal;
}

module.exports = { configurado, variaveisFaltando, enviarPdf, urlDoCanal, SlackErro, mensagemAmigavel };