// ============================================================================
// SEÇÃO 1 — VARIÁVEIS GLOBAIS E FUNÇÕES AUXILIARES
// ============================================================================
var escopoAtual = "todos";
var escopoNomeAtual = "Todos os Hospitais – Visão Global";
var dadosCarteira = [];
var historicoIncidentes = [];
var hospitalModalId = null;
var ultimoSeletorHospitais = "";

var chamadosDiariosChart = null;
var evolucaoMttrChart = null;
var rankingChart = null;
var mttrSeveridadeChart = null;

function definirTexto(id, texto) {
    var el = document.getElementById(id);
    if (el) el.innerText = texto;
}

function formatarMinutos(minutos) {
    if (minutos == null || isNaN(minutos) || Number(minutos) <= 0) return "--";
    var m = Math.round(Number(minutos));
    if (m < 60) return `${m} min`;
    var h = Math.floor(m / 60);
    var resto = m % 60;
    return resto > 0 ? `${h}h ${resto}min` : `${h}h`;
}

function formatarHorarioCurto(horario) {
    var partes = String(horario || "").split(" ");
    if (partes.length < 2) return horario || "--";
    return `${partes[0].slice(0, 5)} ${partes[1].slice(0, 5)}`;
}

function atualizarPerfilSidebar() {
    var nome = sessionStorage.NOME_USUARIO || "Admin Geral MagnaSync";
    var cargo = sessionStorage.CARGO_USUARIO || "Governança Multi-Cliente";
    definirTexto("sidebar-user-name", nome);
    definirTexto("sidebar-user-role", cargo);

    var partes = nome.trim().split(" ");
    var iniciais = partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "");
    definirTexto("sidebar-user-avatar", iniciais.toUpperCase());
}

function montarQueryEscopo() {
    return escopoAtual === "todos" ? "" : `?hospitalId=${encodeURIComponent(escopoAtual)}`;
}

// ============================================================================
// SEÇÃO 2 — NAVEGAÇÃO ENTRE TELAS E SELETOR DE HOSPITAL
// ============================================================================
function trocarTela(alvo) {
    var telas = ["overview", "relatorio", "cadastrarHospital"];
    if (telas.indexOf(alvo) === -1) alvo = "overview";

    for (var i = 0; i < telas.length; i++) {
        var viewEl = document.getElementById(`view-${telas[i]}`);
        if (viewEl) viewEl.style.display = telas[i] === alvo ? "flex" : "none";
    }

    var links = document.querySelectorAll(".sidebar-nav .nav-link");
    for (var j = 0; j < links.length; j++) {
        links[j].classList.toggle("active", links[j].getAttribute("href") === `#${alvo}`);
    }

    if (alvo === "overview") {
        if (chamadosDiariosChart) chamadosDiariosChart.resize();
        if (evolucaoMttrChart) evolucaoMttrChart.resize();
        if (rankingChart) rankingChart.resize();
        if (mttrSeveridadeChart) mttrSeveridadeChart.resize();
    }
}

function atualizarSeletorHospitais() {
    var seletor = document.getElementById("hospital-selector");
    if (!seletor) return;

    var listaOrdenada = dadosCarteira
        .slice()
        .sort(function (a, b) {
            return String(a.nome_cliente || "").localeCompare(String(b.nome_cliente || ""), "pt-BR");
        });

    var assinatura = listaOrdenada.map(function (h) { return `${h.hospital_id}:${h.nome_cliente}`; }).join("|");
    if (assinatura === ultimoSeletorHospitais) return;
    ultimoSeletorHospitais = assinatura;

    var html = '<option value="todos">Todos os Hospitais – Visão Global</option>';
    for (var i = 0; i < listaOrdenada.length; i++) {
        html += `<option value="${listaOrdenada[i].hospital_id}">${listaOrdenada[i].nome_cliente}</option>`;
    }
    seletor.innerHTML = html;

    var existe = listaOrdenada.some(function (h) { return String(h.hospital_id) === String(escopoAtual); });
    if (!existe) escopoAtual = "todos";
    seletor.value = escopoAtual;
}

function aplicarFiltroHospital() {
    var seletor = document.getElementById("hospital-selector");
    escopoAtual = seletor ? seletor.value : "todos";
    escopoNomeAtual = seletor && seletor.selectedIndex >= 0
        ? seletor.options[seletor.selectedIndex].text
        : "Todos os Hospitais – Visão Global";

    definirTexto("topbar-escopo-titulo", escopoAtual === "todos" ? "Todos os Hospitais – Visão Global" : escopoNomeAtual);

    carregarIndicadoresOverview();
    exibirTabelaCarteira();
}

// ============================================================================
// SEÇÃO 3 — BUSCA DE DADOS NO BANCO (FETCH)
// ============================================================================
function buscarDados(rota, aoReceber) {
    fetch(rota)
        .then(function (resposta) {
            if (resposta.ok) resposta.json().then(aoReceber);
        })
        .catch(function (erro) {
            console.error(`Erro ao buscar ${rota}:`, erro);
        });
}

function buscarKpis() {
    buscarDados(`/dashboardDaniel/kpis${montarQueryEscopo()}`, exibirKpis);
}

function buscarChamadosDiarios() {
    buscarDados(`/dashboardDaniel/chamados-diarios${montarQueryEscopo()}`, plotarChamadosDiarios);
}

function buscarEvolucaoMttr() {
    buscarDados(`/dashboardDaniel/evolucao-mttr${montarQueryEscopo()}`, plotarEvolucaoMttr);
}

function buscarRanking() {
    buscarDados(`/dashboardDaniel/ranking-incidentes${montarQueryEscopo()}`, plotarRanking);
}

function buscarMttrSeveridade() {
    buscarDados(`/dashboardDaniel/historico-saude${montarQueryEscopo()}`, plotarHistoricoSaude);
}

function buscarRelatorioCarteira() {
    buscarDados("/dashboardDaniel/relatorio-carteira", function (dados) {
        dadosCarteira = dados;
        atualizarSeletorHospitais();
        exibirTabelaCarteira();
        if (hospitalModalId != null) abrirModalHospital(hospitalModalId);
    });
}

function buscarHistoricoIncidentes() {
    buscarDados("/dashboardDaniel/historico-incidentes", function (dados) {
        historicoIncidentes = dados;
        if (hospitalModalId != null) abrirModalHospital(hospitalModalId);
    });
}

function carregarIndicadoresOverview() {
    buscarKpis();
    buscarChamadosDiarios();
    buscarEvolucaoMttr();
    buscarRanking();
    buscarMttrSeveridade();
}

function carregarDashboard() {
    carregarIndicadoresOverview();
    buscarRelatorioCarteira();
    buscarHistoricoIncidentes();
}

// ============================================================================
// SEÇÃO 4 — TELA 1: SUBTÍTULO DINÂMICO E 3 KPIs OPERACIONAIS
// ============================================================================
function exibirKpis(kpis) {
    if (!kpis) return;

    var totalHospitais = Number(kpis.total_hospitais || 0);
    var totalServidores = Number(kpis.total_servidores || 0);
    var servidoresOnline = Number(kpis.servidores_online || 0);
    var saudeColeta = Number(kpis.saude_coleta_pct || 0);

    var mttrAtual = Number(kpis.mttr_semana_atual || 0);
    var mttrAnterior = Number(kpis.mttr_semana_anterior || 0);
    var variacaoMttr = Number(kpis.variacao_mttr_pct || 0);

    var totalChamadosSemana = Number(kpis.total_chamados_semana || 0);
    var mediaChamados = Number(kpis.media_chamados_servidor || 0);

    if (escopoAtual === "todos") {
        definirTexto(
            "overview-subtitulo",
            `Indicadores operacionais da MagnaSync · ${totalHospitais} hospitais · ${totalServidores} servidores PACS`
        );
    } else {
        definirTexto(
            "overview-subtitulo",
            `Indicadores operacionais da MagnaSync · ${escopoNomeAtual} · ${totalServidores} servidores PACS`
        );
    }

    definirTexto("kpi-saude-coleta", `${saudeColeta}%`);
    var badgeSaude = document.getElementById("kpi-saude-badge");
    if (badgeSaude) {
        badgeSaude.innerText = `${servidoresOnline} DE ${totalServidores} ONLINE`;
        badgeSaude.className = saudeColeta >= 90 ? "kpi-badge up" : (saudeColeta >= 70 ? "kpi-badge warn" : "kpi-badge critical");
    }

    definirTexto("kpi-mttr-semana", `${mttrAtual} min`);
    var badgeMttr = document.getElementById("kpi-mttr-tendencia");
    if (badgeMttr) {
        if (mttrAnterior <= 0) {
            badgeMttr.innerText = "SEM BASE ANT.";
            badgeMttr.className = "kpi-badge normal";
        } else {
            var sinal = variacaoMttr > 0 ? "+" : "";
            badgeMttr.innerText = `${sinal}${variacaoMttr}% VS. SEM. ANTERIOR`;
            badgeMttr.className = variacaoMttr <= 0 ? "kpi-badge up" : "kpi-badge critical";
        }
    }

    definirTexto(
        "kpi-media-chamados",
        mediaChamados.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
    var badgeMedia = document.getElementById("kpi-media-badge");
    if (badgeMedia) {
        badgeMedia.innerText = `${totalChamadosSemana} CHAMADOS / ${totalServidores} PACS`;
        badgeMedia.className = "kpi-badge normal";
    }

    var topHosp = dados ? dados.kpi_mais_chamados : null;
    definirTexto("kpi-mais-chamados", topHosp ? String(topHosp.total_chamados || 0) : "0");
    var badgeMaisChamados = document.getElementById("kpi-mais-chamados-badge");
    if (badgeMaisChamados) {
        badgeMaisChamados.innerText = topHosp
            ? `${topHosp.hospital_nome} · ${topHosp.chamados_por_servidor || 0}/servidor`
            : "Sem chamados no período";
        badgeMaisChamados.className = "kpi-badge normal";
    }
}

// ============================================================================
// SEÇÃO 5 — TELA 1: GRÁFICOS 2x2 (CHART.JS)
// ============================================================================
function plotarChamadosDiarios(lista) {
    var canvas = document.getElementById("chartChamadosDiarios");
    if (!canvas || typeof Chart === "undefined") return;

    if (chamadosDiariosChart) {
        chamadosDiariosChart.destroy();
        chamadosDiariosChart = null;
    }

    var labels = [];
    var abertos = [];
    var finalizados = [];

    for (var i = 0; i < lista.length; i++) {
        labels.push(lista[i].label);
        abertos.push(Number(lista[i].abertos || 0));
        finalizados.push(Number(lista[i].finalizados || 0));
    }

    chamadosDiariosChart = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Abertos",
                    data: abertos,
                    borderColor: "#1A4A87",
                    backgroundColor: "rgba(26, 74, 135, 0.14)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 3.5
                },
                {
                    label: "Finalizados",
                    data: finalizados,
                    borderColor: "#10b981",
                    backgroundColor: "rgba(16, 185, 129, 0.14)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 3.5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { display: false } },
                y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0 } }
            }
        }
    });
}

function plotarEvolucaoMttr(lista) {
    var canvas = document.getElementById("chartEvolucaoMttr");
    if (!canvas || typeof Chart === "undefined") return;

    if (evolucaoMttrChart) {
        evolucaoMttrChart.destroy();
        evolucaoMttrChart = null;
    }

    var labels = [];
    var valores = [];
    for (var i = 0; i < lista.length; i++) {
        labels.push(lista[i].label);
        valores.push(Number(lista[i].mttr_minutos || 0));
    }

    evolucaoMttrChart = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "MTTR Médio (min)",
                    data: valores,
                    borderColor: "#1A4A87",
                    backgroundColor: "rgba(26, 74, 135, 0.1)",
                    pointBackgroundColor: "#0B192C",
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    tension: 0.25,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            return `MTTR: ${ctx.parsed.y} min`;
                        }
                    }
                }
            },
            scales: {
                x: { grid: { display: false } },
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) { return `${value} min`; }
                    }
                }
            }
        }
    });
}

function plotarRanking(resposta) {
    var canvas = document.getElementById("chartRankingIncidentes");
    if (!canvas || typeof Chart === "undefined") return;

    if (rankingChart) {
        rankingChart.destroy();
        rankingChart = null;
    }

    var nivel = resposta && resposta.nivel ? resposta.nivel : "hospital";
    var lista = resposta && Array.isArray(resposta.itens) ? resposta.itens : [];

    definirTexto(
        "titulo-ranking",
        nivel === "servidor" ? "Servidores PACS com Mais Problemas" : "Ranking de Clientes com Mais Problemas"
    );

    var labels = [];
    var bloqueios = [];
    var criticos = [];
    var atencao = [];
    var scores = [];

    for (var i = 0; i < lista.length; i++) {
        labels.push(lista[i].label_nome);
        bloqueios.push(Number(lista[i].bloqueio || 0));
        criticos.push(Number(lista[i].criticos || 0));
        atencao.push(Number(lista[i].atencao || 0));
        scores.push(Number(lista[i].indice_criticidade || 0));
    }

    rankingChart = new Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
            labels: labels,
            datasets: [
                { label: "Bloqueio (×3)", data: bloqueios, backgroundColor: "#7f1d1d", borderRadius: 4 },
                { label: "Crítico (×2)", data: criticos, backgroundColor: "#dc2626", borderRadius: 4 },
                { label: "Atenção (×1)", data: atencao, backgroundColor: "#f59e0b", borderRadius: 4 }
            ]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        footer: function (itens) {
                            if (!itens || itens.length === 0) return "";
                            var idx = itens[0].dataIndex;
                            return `Score ponderado: ${scores[idx] || 0} pts`;
                        }
                    }
                }
            },
            scales: {
                x: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, precision: 0 } },
                y: { stacked: true, grid: { display: false } }
            }
        }
    });
}

function plotarHistoricoSaude(lista) {
    var canvas = document.getElementById("chartHistoricoSaude");
    if (!canvas || typeof Chart === "undefined") return;

    if (mttrSeveridadeChart) {
        mttrSeveridadeChart.destroy();
        mttrSeveridadeChart = null;
    }

    var labels = [];
    var quedas = [];
    var minutosOffline = [];

    for (var i = 0; i < (lista || []).length; i++) {
        var item = lista[i];
        var diaStr = String(item.dia || "").slice(0, 10);
        labels.push(diaStr.length === 10 ? `${diaStr.slice(8, 10)}/${diaStr.slice(5, 7)}` : diaStr);
        quedas.push(Number(item.quedas || 0));
        minutosOffline.push(Number(item.minutos_offline || 0));
    }

    mttrSeveridadeChart = new Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Quedas no dia",
                data: quedas,
                backgroundColor: "#2563eb",
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        afterLabel: function (ctx) {
                            var mins = minutosOffline[ctx.dataIndex] || 0;
                            return `Tempo total offline: ${mins} min`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            }
        }
    });
}

function plotarMttrSeveridade(lista) {
    var canvas = document.getElementById("chartMttrSeveridade");
    if (!canvas || typeof Chart === "undefined") return;

    if (mttrSeveridadeChart) {
        mttrSeveridadeChart.destroy();
        mttrSeveridadeChart = null;
    }

    var labels = [];
    var valores = [];
    var maximo = 0;

    for (var i = 0; i < lista.length; i++) {
        var val = Number(lista[i].mttr_minutos || 0);
        labels.push(lista[i].severidade);
        valores.push(val);
        if (val > maximo) maximo = val;
    }

    var pluginRotulos = {
        id: "rotulosMttr",
        afterDatasetsDraw: function (chart) {
            var ctx = chart.ctx;
            var meta = chart.getDatasetMeta(0);
            ctx.save();
            ctx.font = "600 11px Inter, sans-serif";
            ctx.fillStyle = "#0B192C";
            ctx.textBaseline = "middle";
            for (var j = 0; j < meta.data.length; j++) {
                var barra = meta.data[j];
                var v = chart.data.datasets[0].data[j];
                ctx.fillText(`${v} min`, barra.x + 8, barra.y);
            }
            ctx.restore();
        }
    };

    mttrSeveridadeChart = new Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "MTTR (min)",
                    data: valores,
                    backgroundColor: ["#7f1d1d", "#dc2626", "#f59e0b"],
                    borderRadius: 6,
                    barThickness: 26
                }
            ]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { right: 54 } },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            return `MTTR médio: ${ctx.parsed.x} min`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    suggestedMax: maximo > 0 ? Math.ceil(maximo * 1.2) : 60,
                    ticks: {
                        callback: function (value) { return `${value} min`; }
                    }
                },
                y: { grid: { display: false } }
            }
        },
        plugins: [pluginRotulos]
    });
}

// ============================================================================
// SEÇÃO 6 — TELA 2: RELATÓRIOS DE HOSPITAIS
// ============================================================================
function obterCarteiraFiltrada() {
    var ipt = document.getElementById("ipt-busca-hospital");
    var busca = ipt ? ipt.value.trim().toLowerCase() : "";
    var filtrados = [];

    for (var i = 0; i < dadosCarteira.length; i++) {
        var item = dadosCarteira[i];
        if (escopoAtual !== "todos" && String(item.hospital_id) !== String(escopoAtual)) continue;
        if (busca && !`${item.nome_cliente} ${item.cnpj} ${item.principal_gargalo || ""}`.toLowerCase().includes(busca)) continue;
        filtrados.push(item);
    }

    return filtrados;
}

function exibirTabelaCarteira() {
    var tbody = document.getElementById("tbody-relatorio-carteira");
    if (!tbody) return;

    var lista = obterCarteiraFiltrada();
    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Nenhum hospital encontrado.</td></tr>';
        return;
    }

    var html = "";
    for (var i = 0; i < lista.length; i++) {
        var item = lista[i];
        var graves = Number(item.alertas_bloqueio || 0) + Number(item.alertas_criticos || 0);
        var chAbertos = Number(item.chamados_abertos || 0);
        var gargalo = Number(item.total_alertas || 0) > 0 ? (item.principal_gargalo || "Monitoramento") : "Estável";
        var linhaCritica = graves > 0;

        html += `
            <tr class="${linhaCritica ? "row-divergencia " : ""}row-clickable" onclick="abrirModalHospital(${item.hospital_id})" title="Clique para ver detalhes">
                <td><strong>${item.nome_cliente}</strong></td>
                <td>${item.cliente_desde || "Recém-cadastrado"}</td>
                <td>${Number(item.total_maquinas || 0)}</td>
                <td><span class="kpi-badge ${graves > 0 ? "critical" : "up"}">${graves}</span></td>
                <td><span class="kpi-badge ${chAbertos > 0 ? "warn" : "up"}">${chAbertos}</span></td>
                <td>${Number(item.total_alertas || 0) > 0 ? `<span class="gargalo-tag">${gargalo}</span>` : '<span class="status-pill delivered">Estável</span>'}</td>
            </tr>
        `;
    }
    tbody.innerHTML = html;
}

function badgeSeveridade(sev) {
    var normalizada = String(sev || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
    if (normalizada === "bloqueio") return '<span class="kpi-badge bloqueio">Bloqueio</span>';
    if (normalizada === "critico") return '<span class="kpi-badge critical">Crítico</span>';
    return `<span class="kpi-badge warn">${normalizada === "atencao" ? "Atenção" : (sev || "Atenção")}</span>`;
}

function badgeStatusChamado(status, tempoMin) {
    if (status === "Finalizado") {
        var tempo = formatarMinutos(tempoMin);
        return `<span class="status-pill delivered">${tempo !== "--" ? `Finalizado (${tempo})` : "Finalizado"}</span>`;
    }
    if (status === "Em Andamento") return '<span class="status-pill in-progress">Em Andamento</span>';
    if (status === "Aberto") return '<span class="status-pill open-ticket">Aberto</span>';
    if (status === "Cancelado") return '<span class="status-pill canceled">Cancelado</span>';
    return '<span class="status-pill none">Sem chamado</span>';
}

// ============================================================================
// SEÇÃO 7 — MODAL DE DETALHES DO HOSPITAL
// ============================================================================
function abrirModalHospital(hospitalId) {
    var modal = document.getElementById("modal-hospital");
    var hosp = null;
    for (var i = 0; i < dadosCarteira.length; i++) {
        if (Number(dadosCarteira[i].hospital_id) === Number(hospitalId)) {
            hosp = dadosCarteira[i];
            break;
        }
    }
    if (!hosp || !modal) return;
    hospitalModalId = Number(hosp.hospital_id);

    var desde = hosp.cliente_desde ? `Monitorado desde ${hosp.cliente_desde}` : "Recém-cadastrado";
    var graves = Number(hosp.alertas_bloqueio || 0) + Number(hosp.alertas_criticos || 0);

    definirTexto("modal-hosp-nome", hosp.nome_cliente);
    definirTexto("modal-hosp-meta", `${hosp.email || "Sem e-mail"} · ${desde}`);
    definirTexto("modal-hosp-maquinas", Number(hosp.total_maquinas || 0));
    definirTexto("modal-hosp-alertas", graves);
    definirTexto("modal-hosp-abertos", Number(hosp.chamados_abertos || 0));
    definirTexto("modal-hosp-mttr", formatarMinutos(hosp.mttr_minutos));

    var tbodyModal = document.getElementById("tbody-modal-hospital-incidentes");
    if (tbodyModal) {
        var html = "";
        for (var j = 0; j < historicoIncidentes.length; j++) {
            var r = historicoIncidentes[j];
            if (r.nome_cliente !== hosp.nome_cliente) continue;
            html += `
                <tr>
                    <td>${formatarHorarioCurto(r.horario_alerta)}</td>
                    <td><strong>${r.servidor_fabricante || "Servidor PACS"}</strong></td>
                    <td>${r.componente} (${Number(r.valor_leitura || 0)}${r.unidade_medida || ""})</td>
                    <td>${badgeSeveridade(r.severidade)}</td>
                    <td>${badgeStatusChamado(r.status_chamado, r.tempo_resolucao_min)}</td>
                </tr>
            `;
        }
        tbodyModal.innerHTML = html || '<tr><td colspan="5" class="table-empty">Nenhum incidente registrado para este hospital.</td></tr>';
    }
    modal.style.display = "flex";
}

function fecharModalHospital() {
    hospitalModalId = null;
    var modal = document.getElementById("modal-hospital");
    if (modal) modal.style.display = "none";
}

// ============================================================================
// SEÇÃO 8 — EXPORTAÇÃO (PDF / SLACK)
// ============================================================================
function abrirModalExportarPdf() {
    var modal = document.getElementById("modal-exportar-pdf");
    var feedback = document.getElementById("modal-pdf-feedback");
    if (feedback) feedback.style.display = "none";
    if (modal) modal.style.display = "flex";
}

function fecharModalExportarPdf() {
    var modal = document.getElementById("modal-exportar-pdf");
    if (modal) modal.style.display = "none";
}

function baixarPdfNaMaquina() {
    fecharModalExportarPdf();
    window.open("/dashboardDaniel/exportar-pdf", "_blank");
}

function enviarPdfParaSlack() {
    var btnSlack = document.getElementById("btn-pdf-slack");
    var feedback = document.getElementById("modal-pdf-feedback");

    if (btnSlack) btnSlack.disabled = true;
    if (feedback) {
        feedback.className = "feedback-box";
        feedback.innerText = "Gerando e enviando relatório para o Slack...";
        feedback.style.display = "flex";
    }

    fetch("/dashboardDaniel/exportar-pdf?destino=slack")
        .then(function (resp) {
            if (!resp.ok) throw new Error("Falha ao enviar relatório para o Slack.");
            return resp.json();
        })
        .then(function (dados) {
            if (feedback) {
                feedback.className = "feedback-box success";
                feedback.innerText = dados.mensagem || "Relatório enviado para o Slack!";
            }
        })
        .catch(function (erro) {
            if (feedback) {
                feedback.className = "feedback-box error";
                feedback.innerText = erro.message || "Não foi possível enviar para o Slack.";
            }
        })
        .finally(function () {
            if (btnSlack) btnSlack.disabled = false;
        });
}

// ============================================================================
// SEÇÃO 9 — TELA 3: CADASTRO, LISTAGEM, EDIÇÃO E EXCLUSÃO DE HOSPITAIS
// ============================================================================
var listaHospitaisCrud = [];
var idHospitalEmEdicao = null;

function escaparHtmlHospital(texto) {
    return String(texto || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function obterIniciaisHospital(nome) {
    var partes = String(nome || "").trim().split(/\s+/);
    if (partes.length === 0 || !partes[0]) return "H";
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function mostrarFeedbackHospital(texto, tipo) {
    var box = document.getElementById("hospital-feedback");
    if (!box) return;
    box.className = `feedback-box ${tipo}`;
    box.innerText = texto;
    box.style.display = "flex";
}

function limparFormularioHospital() {
    idHospitalEmEdicao = null;
    var ids = ["hosp-nome", "hosp-cnpj", "hosp-telefone", "hosp-email", "hosp-cep", "hosp-numero", "hosp-representante", "hosp-senha"];
    for (var i = 0; i < ids.length; i++) {
        var campo = document.getElementById(ids[i]);
        if (campo) campo.value = "";
    }
    var titulo = document.getElementById("titulo-form-hospital");
    var btn = document.getElementById("btn-cadastrar-hospital");
    var rowRep = document.getElementById("row-representante-senha");
    if (titulo) titulo.textContent = "Novo Hospital";
    if (btn) btn.textContent = "Cadastrar Hospital";
    if (rowRep) rowRep.style.display = "";
}

function alternarVisibilidadeSenha() {
    var input = document.getElementById("hosp-senha");
    var btn = document.getElementById("toggle-hosp-senha");
    if (!input || !btn) return;
    var mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    btn.innerHTML = mostrar ? "&#128584;" : "&#128065;";
}

function listarHospitaisCrud() {
    var container = document.getElementById("hospitais-list-container");
    if (!container) return;

    fetch("/hospital/listar")
        .then(function (resposta) {
            if (!resposta.ok) throw new Error("Erro ao listar hospitais.");
            return resposta.json();
        })
        .then(function (hospitais) {
            listaHospitaisCrud = Array.isArray(hospitais) ? hospitais : [];
            renderizarHospitaisCrud(listaHospitaisCrud);
        })
        .catch(function (erro) {
            console.error(erro);
            listaHospitaisCrud = [];
            renderizarHospitaisCrud([]);
        });
}

function renderizarHospitaisCrud(hospitais) {
    var container = document.getElementById("hospitais-list-container");
    var badgeTotal = document.getElementById("badge-total-hospitais");
    if (!container) return;

    if (badgeTotal) {
        badgeTotal.textContent = hospitais.length + (hospitais.length === 1 ? " hospital" : " hospitais");
    }

    if (hospitais.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>Nenhum hospital cadastrado</p></div>';
        return;
    }

    var html = "";
    for (var i = 0; i < hospitais.length; i++) {
        var hosp = hospitais[i];
        html += `
            <div class="funcionario-item">
                <div class="funcionario-item-left">
                    <div class="funcionario-avatar">${escaparHtmlHospital(obterIniciaisHospital(hosp.nome))}</div>
                    <div class="funcionario-info">
                        <span class="funcionario-nome">${escaparHtmlHospital(hosp.nome)}</span>
                        <div class="funcionario-meta">
                            <span class="funcionario-email">CNPJ: ${escaparHtmlHospital(hosp.cnpj)} &bull; ${escaparHtmlHospital(hosp.email)}</span>
                        </div>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                    <button type="button" class="btn-toggle-eye btn-editar-hospital" data-id="${hosp.id}" style="position: static;" title="Editar hospital">&#9998;</button>
                    <button type="button" class="btn-toggle-eye btn-deletar-hospital" data-id="${hosp.id}" style="position: static; color: #e11d48;" title="Excluir hospital">&#128465;</button>
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

function prepararEdicaoHospital(id) {
    var hosp = null;
    for (var i = 0; i < listaHospitaisCrud.length; i++) {
        if (Number(listaHospitaisCrud[i].id) === Number(id)) {
            hosp = listaHospitaisCrud[i];
            break;
        }
    }
    if (!hosp) return;

    idHospitalEmEdicao = hosp.id;
    document.getElementById("hosp-nome").value = hosp.nome || "";
    document.getElementById("hosp-cnpj").value = hosp.cnpj || "";
    document.getElementById("hosp-telefone").value = hosp.telefone || "";
    document.getElementById("hosp-email").value = hosp.email || "";
    document.getElementById("hosp-cep").value = hosp.cep || "";
    document.getElementById("hosp-numero").value = hosp.numero || "";

    var titulo = document.getElementById("titulo-form-hospital");
    var btn = document.getElementById("btn-cadastrar-hospital");
    var rowRep = document.getElementById("row-representante-senha");
    if (titulo) titulo.textContent = "Editar Hospital";
    if (btn) btn.textContent = "Salvar Alterações";
    if (rowRep) rowRep.style.display = "none";
    document.getElementById("hosp-nome").focus();
}

function deletarHospital(id, nome) {
    if (!confirm('Deseja realmente excluir o hospital "' + nome + '"?')) return;

    fetch(`/hospital/deletar/${id}`, { method: "DELETE" })
        .then(function (resposta) {
            if (resposta.ok) {
                if (Number(idHospitalEmEdicao) === Number(id)) limparFormularioHospital();
                mostrarFeedbackHospital("Hospital excluído com sucesso!", "success");
                listarHospitaisCrud();
                carregarDashboard();
            } else if (resposta.status === 409) {
                mostrarFeedbackHospital("Não é possível excluir: há funcionários ou equipamentos vinculados a este hospital.", "error");
            } else {
                throw new Error("Não foi possível excluir o hospital.");
            }
        })
        .catch(function (erro) {
            console.error(erro);
            mostrarFeedbackHospital(erro.message || "Não foi possível excluir o hospital.", "error");
        });
}

function cadastrarHospital() {
    var nome = document.getElementById("hosp-nome").value.trim();
    var cnpj = document.getElementById("hosp-cnpj").value.trim();
    var telefone = document.getElementById("hosp-telefone").value.trim();
    var email = document.getElementById("hosp-email").value.trim();
    var cep = document.getElementById("hosp-cep").value.trim();
    var numero = document.getElementById("hosp-numero").value.trim();
    var representante = document.getElementById("hosp-representante").value.trim();
    var senha = document.getElementById("hosp-senha").value;

    if (!nome || !cnpj || !telefone || !email || !cep || !numero) {
        return mostrarFeedbackHospital("Preencha todos os campos obrigatórios.", "error");
    }
    if (cnpj.length != 14 || isNaN(cnpj)) return mostrarFeedbackHospital("CNPJ inválido: digite os 14 números.", "error");
    if (!email.includes("@")) return mostrarFeedbackHospital("Informe um e-mail válido.", "error");
    if (cep.length != 8 || isNaN(cep)) return mostrarFeedbackHospital("CEP inválido: digite os 8 números.", "error");

    if (idHospitalEmEdicao) {
        fetch(`/hospital/editar/${idHospitalEmEdicao}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nomeServer: nome, cnpjServer: cnpj, telefoneServer: telefone, emailServer: email, cepServer: cep, numeroServer: numero })
        })
            .then(function (resposta) {
                if (!resposta.ok) throw new Error("Erro ao atualizar hospital.");
                limparFormularioHospital();
                mostrarFeedbackHospital("Hospital atualizado com sucesso!", "success");
                listarHospitaisCrud();
                carregarDashboard();
            })
            .catch(function (erro) {
                console.error(erro);
                mostrarFeedbackHospital(erro.message || "Não foi possível atualizar o hospital.", "error");
            });
        return;
    }

    if (!representante || !senha) return mostrarFeedbackHospital("Preencha todos os campos obrigatórios.", "error");
    if (senha.length < 6) return mostrarFeedbackHospital("A senha deve ter no mínimo 6 caracteres.", "error");

    fetch("/hospital/cadastrarHospital", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nomeServer: nome, cnpjServer: cnpj, telefoneServer: telefone, emailServer: email, cepServer: cep, numeroServer: numero })
    })
        .then(function (resposta) {
            if (!resposta.ok) throw new Error("Erro ao cadastrar hospital.");
            return resposta.json();
        })
        .then(function (dadosHospital) {
            return fetch("/usuarios/cadastrar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nomeServer: representante, emailServer: email, senhaServer: senha, idHospitalVincularServer: dadosHospital.insertId, cargoServer: 1 })
            });
        })
        .then(function (respUsuario) {
            if (!respUsuario.ok) throw new Error("Hospital cadastrado, mas houve erro ao vincular o representante.");
            limparFormularioHospital();
            mostrarFeedbackHospital("Hospital e representante cadastrados com sucesso!", "success");
            listarHospitaisCrud();
            carregarDashboard();
        })
        .catch(function (erro) {
            console.error(erro);
            mostrarFeedbackHospital(erro.message || "Não foi possível cadastrar o hospital.", "error");
        });
}

// ============================================================================
// SEÇÃO 10 — INICIALIZAÇÃO E EVENTOS
// ============================================================================
function iniciarDashboard() {
    var links = document.querySelectorAll(".sidebar-nav .nav-link");
    for (var i = 0; i < links.length; i++) {
        links[i].addEventListener("click", function (e) {
            e.preventDefault();
            var alvo = this.getAttribute("href").substring(1);
            window.location.hash = alvo;
            trocarTela(alvo);
        });
    }

    window.addEventListener("hashchange", function () { trocarTela(window.location.hash.replace("#", "")); });
    document.getElementById("hospital-selector").addEventListener("change", aplicarFiltroHospital);
    document.getElementById("ipt-busca-hospital").addEventListener("input", exibirTabelaCarteira);

    document.getElementById("btn-fechar-modal").addEventListener("click", fecharModalHospital);
    document.getElementById("modal-hospital").addEventListener("click", function (e) {
        if (e.target === this) fecharModalHospital();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            fecharModalHospital();
            fecharModalExportarPdf();
        }
    });

    document.getElementById("btn-exportar-pdf").addEventListener("click", abrirModalExportarPdf);
    document.getElementById("btn-fechar-modal-pdf").addEventListener("click", fecharModalExportarPdf);
    document.getElementById("btn-pdf-baixar").addEventListener("click", baixarPdfNaMaquina);
    document.getElementById("btn-pdf-slack").addEventListener("click", enviarPdfParaSlack);
    document.getElementById("modal-exportar-pdf").addEventListener("click", function (e) {
        if (e.target === this) fecharModalExportarPdf();
    });
    document.getElementById("toggle-hosp-senha").addEventListener("click", alternarVisibilidadeSenha);
    document.getElementById("btn-cadastrar-hospital").addEventListener("click", cadastrarHospital);
    document.getElementById("btn-limpar-hospital").addEventListener("click", limparFormularioHospital);
    var listaHospContainer = document.getElementById("hospitais-list-container");
    if (listaHospContainer) {
        listaHospContainer.addEventListener("click", function (e) {
            var btnEditar = e.target.closest(".btn-editar-hospital");
            if (btnEditar) {
                prepararEdicaoHospital(btnEditar.getAttribute("data-id"));
                return;
            }
            var btnDeletar = e.target.closest(".btn-deletar-hospital");
            if (btnDeletar) {
                var idDel = btnDeletar.getAttribute("data-id");
                var hosp = null;
                for (var j = 0; j < listaHospitaisCrud.length; j++) {
                    if (Number(listaHospitaisCrud[j].id) === Number(idDel)) {
                        hosp = listaHospitaisCrud[j];
                        break;
                    }
                }
                deletarHospital(idDel, hosp ? hosp.nome : "");
            }
        });
    }

    atualizarPerfilSidebar();
    trocarTela(window.location.hash.replace("#", ""));
    carregarDashboard();
    listarHospitaisCrud();
    setInterval(carregarDashboard, 5000);
}

document.addEventListener("DOMContentLoaded", iniciarDashboard);
