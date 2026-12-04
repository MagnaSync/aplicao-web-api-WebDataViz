// Gera o PDF do relatório de Gestão de Alertas PACS (uma página A4) com os dados da dashboard.
var PDFDocument = require("pdfkit");

var COR = {
    navy: "#0B192C",
    azul: "#1A4A87",
    texto: "#273E63",
    suave: "#5B7396",
    fundo: "#F2F7FC",
    borda: "#D5DEEA",
    ok: "#059669",
    atencao: "#d97706",
    critico: "#dc2626",
    bloqueio: "#7f1d1d"
};

var W = 595.28;
var M = 36;
var CW = W - 2 * M;

function texto(doc, str, x, y, o) {
    o = o || {};
    doc.font(o.negrito ? "Helvetica-Bold" : "Helvetica")
        .fontSize(o.tam || 9.5)
        .fillColor(o.cor || COR.texto)
        .text(String(str == null ? "—" : str), x, y, {
            width: o.largura,
            align: o.alinhar || "left",
            lineBreak: false,
            ellipsis: true
        });
}

function secao(doc, titulo, y) {
    texto(doc, titulo.toUpperCase(), M, y, { negrito: true, tam: 9, cor: COR.azul, largura: CW });
    doc.moveTo(M, y + 14).lineTo(M + CW, y + 14).lineWidth(0.8).strokeColor(COR.borda).stroke();
    return y + 22;
}

function cartaoKpi(doc, x, y, w, h, rotulo, valor, sub, corValor, tamValor) {
    doc.roundedRect(x, y, w, h, 6).lineWidth(0.8).fillAndStroke(COR.fundo, COR.borda);
    texto(doc, rotulo.toUpperCase(), x + 9, y + 8, { tam: 7, negrito: true, cor: COR.suave, largura: w - 18 });
    texto(doc, valor, x + 9, y + 22, { tam: tamValor || 16, negrito: true, cor: corValor || COR.navy, largura: w - 18 });
    if (sub) {
        texto(doc, sub, x + 9, y + 46, { tam: 7.5, cor: COR.texto, largura: w - 18 });
    }
}

function formatarTempo(minutos) {
    if (minutos === null || minutos === undefined || isNaN(Number(minutos))) return "—";
    var m = Number(minutos);
    if (m < 60) return m + " min";
    if (m < 1440) return Math.floor(m / 60) + " h " + (m % 60) + " min";
    return Math.floor(m / 1440) + " d " + Math.floor((m % 1440) / 60) + " h";
}

function normalizarSeveridade(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function corGravidade(gravidade) {
    var g = normalizarSeveridade(gravidade);
    if (g === "bloqueio") return COR.bloqueio;
    if (g === "critico") return COR.critico;
    return COR.atencao;
}

function resumirTurnos(porTurno) {
    var turnos = ["Manhã", "Tarde", "Noite"];
    return turnos.map(function (turno) {
        var atencao = 0;
        var critico = 0;
        var bloqueio = 0;
        (porTurno || []).forEach(function (r) {
            if (r.turno !== turno) return;
            var q = Number(r.qtd) || 0;
            var cat = normalizarSeveridade(r.categoria);
            if (cat === "atencao") atencao += q;
            else if (cat === "critico") critico += q;
            else if (cat === "bloqueio") bloqueio += q;
        });
        return {
            turno: turno,
            atencao: atencao,
            critico: critico,
            bloqueio: bloqueio,
            total: atencao + critico + bloqueio
        };
    });
}

function resumirComponentes(porComponente) {
    var mapa = {};
    (porComponente || []).forEach(function (r) {
        var nome = r.componente || "Outro";
        mapa[nome] = (mapa[nome] || 0) + (Number(r.qtd) || 0);
    });
    return Object.keys(mapa)
        .map(function (nome) { return { componente: nome, total: mapa[nome] }; })
        .sort(function (a, b) { return b.total - a.total; })
        .slice(0, 5);
}

/**
 * Gera o buffer PDF a partir dos dados consolidados de gestão de alertas.
 */
function gerarPdf(d) {
    return new Promise(function (resolve, reject) {
        var doc = new PDFDocument({ size: "A4", margin: 0, info: { Title: "Relatório de Gestão de Alertas PACS" } });
        var partes = [];
        doc.on("data", function (c) { partes.push(c); });
        doc.on("end", function () { resolve(Buffer.concat(partes)); });
        doc.on("error", reject);

        var kpis = d.kpis || {};
        var crit = kpis.criticidade || { total: 0, graves: 0, indice: 0 };
        var comp = kpis.componenteCritico || { componente: "—", total_alertas: 0, graves: 0 };
        var reinc = kpis.reincidencia || { total: 0, reincidentes: 0, taxa: 0 };
        var ofen = kpis.topOfensor || { servidor: "—", total_alertas: 0 };

        // Cabeçalho
        doc.rect(0, 0, W, 76).fill(COR.navy);
        texto(doc, "MagnaSync", M, 20, { tam: 20, negrito: true, cor: "#FFFFFF" });
        texto(doc, "Relatório de Gestão de Alertas PACS", M, 46, { tam: 10.5, cor: "#B9C7DD" });
        texto(doc, "Governança de Alertas e Incidentes", M, 30, { tam: 9, cor: "#B9C7DD", largura: CW, alinhar: "right" });

        // Metadados da unidade e emissão
        texto(doc, d.hospital || "Unidade Hospitalar Monitorada", M, 90, { tam: 14, negrito: true, cor: COR.navy, largura: CW });
        texto(doc, "Emitido em " + (d.emitidoEm || "—") + "  |  Responsável: " + (d.usuario || "Gerente"),
            M, 110, { tam: 8.5, cor: COR.suave, largura: CW });

        // 4 KPIs
        var cw4 = (CW - 3 * 8) / 4;
        var yKpi = 130;
        var corCrit = crit.indice >= 60 ? COR.critico : (crit.indice >= 30 ? COR.atencao : COR.ok);
        var corReinc = reinc.taxa > 35 ? COR.critico : (reinc.taxa >= 15 ? COR.atencao : COR.ok);

        cartaoKpi(doc, M, yKpi, cw4, 62,
            "Índice de Criticidade",
            crit.indice + "%",
            crit.graves + " graves de " + crit.total + " (30d)",
            corCrit, 17);

        cartaoKpi(doc, M + (cw4 + 8), yKpi, cw4, 62,
            "Componente Crítico",
            comp.componente || "—",
            comp.graves + " graves / " + comp.total_alertas + " alertas",
            COR.navy, 12);

        cartaoKpi(doc, M + 2 * (cw4 + 8), yKpi, cw4, 62,
            "Taxa de Reincidência",
            reinc.taxa + "%",
            reinc.reincidentes + " reincidentes (30d)",
            corReinc, 17);

        cartaoKpi(doc, M + 3 * (cw4 + 8), yKpi, cw4, 62,
            "Servidor Top Ofensor",
            ofen.servidor || "—",
            ofen.total_alertas + " alertas (30d)",
            COR.navy, 11);

        // Distribuição 7 dias (Turno + Componente lado a lado)
        var yDist = secao(doc, "Distribuição de Alertas (Últimos 7 dias)", 208);
        var colW = (CW - 14) / 2;

        // Coluna esquerda: Turnos
        texto(doc, "Por Turno Hospitalar", M, yDist, { tam: 9, negrito: true, cor: COR.navy, largura: colW });
        var yT = yDist + 14;
        doc.rect(M, yT, colW, 18).fill(COR.fundo);
        texto(doc, "Turno", M + 6, yT + 5, { tam: 7.5, negrito: true, cor: COR.suave, largura: 64 });
        texto(doc, "Atenção", M + 72, yT + 5, { tam: 7.5, negrito: true, cor: COR.suave, largura: 42, alinhar: "right" });
        texto(doc, "Crítico", M + 116, yT + 5, { tam: 7.5, negrito: true, cor: COR.suave, largura: 40, alinhar: "right" });
        texto(doc, "Bloq.", M + 158, yT + 5, { tam: 7.5, negrito: true, cor: COR.suave, largura: 36, alinhar: "right" });
        texto(doc, "Total", M + colW - 44, yT + 5, { tam: 7.5, negrito: true, cor: COR.suave, largura: 38, alinhar: "right" });

        var turnosResumo = resumirTurnos(d.porTurno);
        var turnoPico = turnosResumo.slice().sort(function (a, b) { return b.total - a.total; })[0];

        turnosResumo.forEach(function (t, i) {
            var yy = yT + 20 + i * 21;
            doc.rect(M, yy, colW, 19).fill(i % 2 === 0 ? "#FFFFFF" : COR.fundo);
            texto(doc, t.turno, M + 6, yy + 5, { tam: 8.5, negrito: true, cor: COR.navy, largura: 64 });
            texto(doc, t.atencao, M + 72, yy + 5, { tam: 8.5, cor: COR.atencao, largura: 42, alinhar: "right" });
            texto(doc, t.critico, M + 116, yy + 5, { tam: 8.5, cor: COR.critico, largura: 40, alinhar: "right" });
            texto(doc, t.bloqueio, M + 158, yy + 5, { tam: 8.5, cor: COR.bloqueio, largura: 36, alinhar: "right" });
            texto(doc, t.total, M + colW - 44, yy + 5, { tam: 8.5, negrito: true, cor: COR.navy, largura: 38, alinhar: "right" });
        });

        if (turnoPico && turnoPico.total > 0) {
            var yInsight = yT + 86;
            doc.roundedRect(M, yInsight, colW, 20, 4).fillAndStroke("#FFFBEB", "#FDE68A");
            texto(doc, "Maior concentração: turno " + turnoPico.turno + " (" + turnoPico.total + " alertas)",
                M + 8, yInsight + 6, { tam: 7.5, negrito: true, cor: COR.atencao, largura: colW - 16 });
        }

        // Coluna direita: Componentes
        var xR = M + colW + 14;
        texto(doc, "Por Componente Monitorado", xR, yDist, { tam: 9, negrito: true, cor: COR.navy, largura: colW });
        var comps = resumirComponentes(d.porComponente);
        var yC = yDist + 14;
        if (!comps.length) {
            doc.roundedRect(xR, yC, colW, 84, 6).lineWidth(0.8).fillAndStroke(COR.fundo, COR.borda);
            texto(doc, "Sem alertas registrados nos últimos 7 dias.", xR + 10, yC + 36,
                { tam: 8.5, cor: COR.suave, largura: colW - 20, alinhar: "center" });
        } else {
            var maxComp = Math.max.apply(null, comps.map(function (c) { return c.total; })) || 1;
            comps.forEach(function (c, i) {
                var yy = yC + i * 21;
                doc.rect(xR, yy, colW, 19).fill(i % 2 === 0 ? COR.fundo : "#FFFFFF");
                texto(doc, c.componente, xR + 6, yy + 5, { tam: 8.5, negrito: true, cor: COR.navy, largura: 112 });
                doc.roundedRect(xR + 122, yy + 7, 82, 5, 2.5).fill("#E2E8F0");
                doc.roundedRect(xR + 122, yy + 7, Math.max(4, 82 * (c.total / maxComp)), 5, 2.5).fill(COR.azul);
                texto(doc, c.total + " alt.", xR + colW - 46, yy + 5,
                    { tam: 8.5, negrito: true, cor: COR.navy, largura: 40, alinhar: "right" });
            });
        }

        // Tabela: Fila de Incidentes Recentes (Pendentes)
        var yInc = secao(doc, "Fila de Incidentes Recentes (Pendentes)", 360);
        doc.rect(M, yInc, CW, 20).fill(COR.fundo);
        texto(doc, "Servidor", M + 6, yInc + 6, { tam: 7.5, negrito: true, cor: COR.suave, largura: 120 });
        texto(doc, "Componente", M + 132, yInc + 6, { tam: 7.5, negrito: true, cor: COR.suave, largura: 120 });
        texto(doc, "Valor", M + 258, yInc + 6, { tam: 7.5, negrito: true, cor: COR.suave, largura: 70 });
        texto(doc, "Gravidade", M + 334, yInc + 6, { tam: 7.5, negrito: true, cor: COR.suave, largura: 90 });
        texto(doc, "Tempo Aberto", M + CW - 92, yInc + 6, { tam: 7.5, negrito: true, cor: COR.suave, largura: 86, alinhar: "right" });

        var incidentes = d.incidentes || [];
        var maxLinhas = 14;
        var exibidos = incidentes.slice(0, maxLinhas);
        var yLinha = yInc + 22;

        if (!exibidos.length) {
            texto(doc, "Nenhum incidente pendente no momento.", M + 8, yLinha + 12,
                { tam: 9, cor: COR.suave, largura: CW - 16, alinhar: "center" });
        } else {
            exibidos.forEach(function (r, i) {
                var yy = yLinha + i * 24;
                doc.rect(M, yy, CW, 22).fill(i % 2 === 0 ? "#FFFFFF" : COR.fundo);
                var valorStr = r.valor !== null && r.valor !== undefined
                    ? r.valor + (r.unidade ? " " + r.unidade : "")
                    : "—";

                texto(doc, r.servidor || "—", M + 6, yy + 6.5, { tam: 8.5, negrito: true, cor: COR.navy, largura: 120 });
                texto(doc, r.componente || "—", M + 132, yy + 6.5, { tam: 8.5, cor: COR.texto, largura: 120 });
                texto(doc, valorStr, M + 258, yy + 6.5, { tam: 8.5, cor: COR.texto, largura: 70 });
                texto(doc, r.gravidade || "—", M + 334, yy + 6.5, { tam: 8.5, negrito: true, cor: corGravidade(r.gravidade), largura: 90 });
                texto(doc, formatarTempo(r.minutos_aberto), M + CW - 92, yy + 6.5,
                    { tam: 8.5, cor: COR.texto, largura: 86, alinhar: "right" });
            });

            if (incidentes.length > maxLinhas) {
                var restantes = incidentes.length - maxLinhas;
                texto(doc, "+ " + restantes + " incidente(s) pendente(s) adicional(is) na fila.",
                    M, yLinha + maxLinhas * 24 + 8, { tam: 8, cor: COR.suave, largura: CW });
            }
        }

        // Rodapé
        doc.moveTo(M, 796).lineTo(M + CW, 796).lineWidth(0.6).strokeColor(COR.borda).stroke();
        texto(doc, "Relatório gerado automaticamente pela MagnaSync — Gestão de Alertas PACS.",
            M, 806, { tam: 8, cor: COR.suave, largura: CW, alinhar: "center" });

        doc.end();
    });
}

module.exports = { gerarPdf };
