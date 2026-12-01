// Gera o PDF do relatório de memória RAM (uma página A4) a partir dos mesmos dados da dashboard.
var PDFDocument = require("pdfkit");

var COR = {
    navy: "#0B192C", azul: "#1A4A87", texto: "#273E63", suave: "#8a9dbf", fundo: "#F2F7FC",
    borda: "#D5DEEA", ok: "#059669", atencao: "#d97706", critico: "#dc2626", bloqueio: "#7f1d1d", ram: "#f59e0b"
};
var W = 595.28, M = 40, CW = W - 2 * M;

function num(v, casas) { return Number(v).toFixed(casas).replace(".", ","); }
function gb(v) { return v == null ? "--" : num(v, 1) + " GB"; }
function mem(mb) { return mb >= 1024 ? num(mb / 1024, 1) + " GB" : Math.round(mb) + " MB"; }

function classificar(p, l) {
    if (p >= l.bloqueio) return { texto: "Bloqueio", cor: COR.bloqueio };
    if (p >= l.critico) return { texto: "Crítico", cor: COR.critico };
    if (p >= l.atencao) return { texto: "Atenção", cor: COR.atencao };
    return { texto: "Seguro", cor: COR.ok };
}

function texto(doc, str, x, y, o) {
    o = o || {};
    doc.font(o.negrito ? "Helvetica-Bold" : "Helvetica").fontSize(o.tam || 10).fillColor(o.cor || COR.texto)
        .text(String(str), x, y, { width: o.largura, align: o.alinhar || "left", lineBreak: false });
}

function secao(doc, titulo, y) {
    texto(doc, titulo.toUpperCase(), M, y, { negrito: true, tam: 9.5, cor: COR.azul });
    doc.moveTo(M, y + 15).lineTo(M + CW, y + 15).lineWidth(0.8).strokeColor(COR.borda).stroke();
    return y + 24;
}

function cartao(doc, x, y, w, h, rotulo, valor, sub, corValor) {
    doc.roundedRect(x, y, w, h, 6).lineWidth(0.8).fillAndStroke(COR.fundo, COR.borda);
    texto(doc, rotulo.toUpperCase(), x + 10, y + 9, { tam: 7.5, negrito: true, cor: COR.suave, largura: w - 20 });
    texto(doc, valor, x + 10, y + 23, { tam: 18, negrito: true, cor: corValor || COR.navy, largura: w - 20 });
    if (sub) texto(doc, sub, x + 10, y + 46, { tam: 8, cor: COR.texto, largura: w - 20 });
}

function desenharGrafico(doc, historico, limites, y) {
    var h = 170;
    doc.roundedRect(M, y, CW, h, 6).lineWidth(0.8).fillAndStroke("#FFFFFF", COR.borda);

    var px = M + 38, py = y + 12, pw = CW - 38 - 14, ph = h - 12 - 26;
    var yDe = function (v) { return py + ph * (1 - v / 100); };

    [0, 25, 50, 75, 100].forEach(function (v) {
        doc.moveTo(px, yDe(v)).lineTo(px + pw, yDe(v)).lineWidth(0.4).strokeColor("#E4EAF2").stroke();
        texto(doc, v + "%", M + 6, yDe(v) - 4, { tam: 7.5, cor: COR.suave, largura: 28, alinhar: "right" });
    });

    [[limites.atencao, COR.atencao], [limites.critico, COR.critico], [limites.bloqueio, COR.bloqueio]].forEach(function (l) {
        doc.save().dash(3, { space: 3 }).moveTo(px, yDe(l[0])).lineTo(px + pw, yDe(l[0]))
            .lineWidth(0.7).strokeColor(l[1]).stroke().restore();
    });

    if (!historico.length) {
        texto(doc, "Sem leituras nos últimos 60 minutos.", px, py + ph / 2 - 5,
            { tam: 10, cor: COR.suave, largura: pw, alinhar: "center" });
        return y + h;
    }

    var n = historico.length;
    var xDe = function (i) { return n === 1 ? px + pw / 2 : px + (i * pw) / (n - 1); };

    // área suave sob a linha
    doc.save().fillOpacity(0.12).fillColor(COR.ram).moveTo(xDe(0), yDe(0));
    historico.forEach(function (p, i) { doc.lineTo(xDe(i), yDe(p.valor)); });
    doc.lineTo(xDe(n - 1), yDe(0)).closePath().fill().restore();

    doc.moveTo(xDe(0), yDe(historico[0].valor));
    historico.forEach(function (p, i) { if (i > 0) doc.lineTo(xDe(i), yDe(p.valor)); });
    doc.lineWidth(1.6).strokeColor(COR.ram).stroke();
    if (n === 1) doc.circle(xDe(0), yDe(historico[0].valor), 2.5).fill(COR.ram);

    // horas no eixo X: primeira, do meio e última
    var idx = n === 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];
    idx.forEach(function (i, k) {
        var alinhar = k === 0 && idx.length > 1 ? "left" : (k === idx.length - 1 && idx.length > 1 ? "right" : "center");
        var x = alinhar === "left" ? xDe(i) : (alinhar === "right" ? xDe(i) - 40 : xDe(i) - 20);
        texto(doc, historico[i].hora, x, py + ph + 8, { tam: 7.5, cor: COR.suave, largura: 40, alinhar: alinhar });
    });
    return y + h;
}

// d: { servidor:{nome,hospital,mac}, emitidoEm, limites, percentual, total_gb, usada_gb, disponivel_gb,
//      pico:{valor,hora}, historico[], processos[], alertas{atencao,critico,bloqueio}, ultima_leitura }
function gerarPdf(d) {
    return new Promise(function (resolve, reject) {
        var doc = new PDFDocument({
            size: "A4", margin: 0,
            info: { Title: "Relatório de Memória RAM - " + d.servidor.nome, Author: "MagnaSync" }
        });
        var partes = [];
        doc.on("data", function (c) { partes.push(c); });
        doc.on("end", function () { resolve(Buffer.concat(partes)); });
        doc.on("error", reject);

        var estado = classificar(d.percentual, d.limites);

        // Cabeçalho
        doc.rect(0, 0, W, 84).fill(COR.navy);
        texto(doc, "MagnaSync", M, 24, { tam: 22, negrito: true, cor: "#FFFFFF" });
        texto(doc, "Relatório de Memória RAM", M, 52, { tam: 11, cor: "#B9C7DD" });
        texto(doc, "Monitoramento de servidores PACS", M, 34, { tam: 9, cor: "#B9C7DD", largura: CW, alinhar: "right" });

        // Identificação
        texto(doc, d.servidor.nome, M, 98, { tam: 17, negrito: true, cor: COR.navy, largura: CW });
        texto(doc, d.servidor.hospital + "  |  MAC " + d.servidor.mac + "  |  Emitido em " + d.emitidoEm,
            M, 121, { tam: 9, cor: COR.texto, largura: CW });

        // KPIs
        var cw4 = (CW - 3 * 10) / 4, y = 146;
        cartao(doc, M, y, cw4, 64, "Uso de memória", num(d.percentual, 1) + "%", estado.texto, estado.cor);
        cartao(doc, M + (cw4 + 10), y, cw4, 64, "Memória utilizada", gb(d.usada_gb), "de " + gb(d.total_gb));
        cartao(doc, M + 2 * (cw4 + 10), y, cw4, 64, "Memória disponível", gb(d.disponivel_gb), null);
        cartao(doc, M + 3 * (cw4 + 10), y, cw4, 64, "Pico (60 min)", num(d.pico.valor, 1) + "%", "às " + d.pico.hora);

        // Saúde
        y = secao(doc, "Saúde da memória RAM", 226);
        var esq = [["Memória total", gb(d.total_gb)], ["Memória em uso", gb(d.usada_gb)],
            ["Memória disponível", gb(d.disponivel_gb)], ["Percentual utilizado", num(d.percentual, 1) + "%"]];
        var dir = [["Limite de atenção", ">= " + d.limites.atencao + "%"], ["Limite crítico", ">= " + d.limites.critico + "%"],
            ["Limite de bloqueio", ">= " + d.limites.bloqueio + "%"], ["Última leitura", d.ultima_leitura]];
        [esq, dir].forEach(function (col, c) {
            var x = M + c * (CW / 2 + 8), w = CW / 2 - 8;
            col.forEach(function (linha, i) {
                var yy = y + i * 19;
                doc.rect(x, yy, w, 17).fill(i % 2 === 0 ? COR.fundo : "#FFFFFF");
                texto(doc, linha[0], x + 8, yy + 4.5, { tam: 9, largura: w / 2 });
                texto(doc, linha[1], x + w / 2, yy + 4.5, { tam: 9, negrito: true, cor: COR.navy, largura: w / 2 - 8, alinhar: "right" });
            });
        });

        // Histórico
        y = secao(doc, "Histórico de uso de RAM (últimos 60 minutos)", 336);
        desenharGrafico(doc, d.historico, d.limites, y);

        // Processos
        y = secao(doc, "Processos com maior consumo de RAM", 542);
        texto(doc, "Processo", M + 8, y + 1, { tam: 8, negrito: true, cor: COR.suave });
        texto(doc, "Instâncias", M + 190, y + 1, { tam: 8, negrito: true, cor: COR.suave });
        texto(doc, "Consumo", M + CW - 88, y + 1, { tam: 8, negrito: true, cor: COR.suave, largura: 80, alinhar: "right" });
        y += 14;
        if (!d.processos.length) {
            texto(doc, "Nenhum processo reportado ainda pelo agente de captura.", M + 8, y + 6, { tam: 9, cor: COR.suave });
        } else {
            var maior = Math.max.apply(null, d.processos.map(function (p) { return p.mb; }));
            d.processos.forEach(function (p, i) {
                var yy = y + i * 20;
                doc.rect(M, yy, CW, 18).fill(i % 2 === 0 ? COR.fundo : "#FFFFFF");
                texto(doc, p.nome, M + 8, yy + 5, { tam: 9, negrito: true, cor: COR.navy, largura: 170 });
                texto(doc, p.instancias > 1 ? p.instancias + " processos" : "PID " + p.pid, M + 190, yy + 5, { tam: 8.5, largura: 70 });
                doc.roundedRect(M + 270, yy + 6, 130, 6, 3).fill("#E2E8F0");
                doc.roundedRect(M + 270, yy + 6, Math.max(3, 130 * (p.mb / maior)), 6, 3).fill(COR.azul);
                texto(doc, mem(p.mb), M + CW - 88, yy + 5, { tam: 9, negrito: true, cor: COR.navy, largura: 80, alinhar: "right" });
            });
        }

        // Alertas
        y = secao(doc, "Alertas registrados (últimos 7 dias)", 700);
        var cw3 = (CW - 2 * 10) / 3;
        [["Atenção (>= " + d.limites.atencao + "%)", d.alertas.atencao, COR.atencao],
            ["Crítico (>= " + d.limites.critico + "%)", d.alertas.critico, COR.critico],
            ["Bloqueio (>= " + d.limites.bloqueio + "%)", d.alertas.bloqueio, COR.bloqueio]].forEach(function (a, i) {
            var x = M + i * (cw3 + 10);
            doc.roundedRect(x, y, cw3, 44, 6).lineWidth(0.8).fillAndStroke(COR.fundo, COR.borda);
            doc.circle(x + 14, y + 22, 4).fill(a[2]);
            texto(doc, a[0], x + 26, y + 10, { tam: 8.5, largura: cw3 - 34 });
            texto(doc, a[1], x + 26, y + 22, { tam: 16, negrito: true, cor: COR.navy, largura: cw3 - 34 });
        });

        // Rodapé
        doc.moveTo(M, 800).lineTo(M + CW, 800).lineWidth(0.6).strokeColor(COR.borda).stroke();
        texto(doc, "Relatório gerado automaticamente pela MagnaSync a partir dos dados de telemetria do servidor.",
            M, 808, { tam: 8, cor: COR.suave, largura: CW, alinhar: "center" });

        doc.end();
    });
}

module.exports = { gerarPdf };
