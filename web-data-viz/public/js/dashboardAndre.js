// ============================================================
// dashboardAndre.js — Dashboard de Gestão de Alertas PACS
// Acesso restrito: perfil Gerente
// ============================================================

var BASE_URL = "/dashboardAndre"; // rota do backend no Express (dashboardAndreRouter)

var chartTurnos = null;
var chartComponentes = null;

function ehPerfilGerente(cargo) {
    return !!(cargo && cargo.trim().toLowerCase().includes("gerente"));
}

// ----------------------------------------------------------------
// Inicialização
// ----------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {
    var cargo    = sessionStorage.CARGO_USUARIO || sessionStorage.getItem("CARGO_USUARIO") || "";
    var nome     = sessionStorage.NOME_USUARIO  || sessionStorage.getItem("NOME_USUARIO") || "";
    var hospital = sessionStorage.NOME_HOSPITAL || sessionStorage.getItem("NOME_HOSPITAL") || "—";

    // Redireciona para login se não houver sessão
    if (!nome) {
        window.location.href = "../login.html";
        return;
    }

    // Bloqueia acesso para cargos que não sejam Gerente
    if (!ehPerfilGerente(cargo)) {
        document.body.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:16px;font-family:Inter,sans-serif;">' +
            '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
            '<h2 style="color:#0B192C;margin:0;">Acesso Negado</h2>' +
            '<p style="color:#273E63;margin:0;">Esta página é exclusiva para o perfil <strong>Gerente</strong>.</p>' +
            '<a href="../index.html" style="padding:10px 20px;background:#1A4A87;color:#fff;border-radius:8px;font-weight:600;text-decoration:none;">Voltar ao início</a>' +
            '</div>';
        return;
    }

    // Preenche sidebar
    var avatarEl   = document.getElementById("sidebar-user-avatar");
    var nomeEl     = document.getElementById("sidebar-user-name");
    var roleEl     = document.getElementById("sidebar-user-role");
    var hospitalEl = document.getElementById("topbar-hospital-nome");

    if (avatarEl)   avatarEl.textContent   = nome.charAt(0).toUpperCase();
    if (nomeEl)     nomeEl.textContent     = nome;
    if (roleEl)     roleEl.textContent     = cargo;
    if (hospitalEl) hospitalEl.textContent = hospital;

    carregarTudo(cargo);

    // Atualiza gráficos, KPIs e tabela de 20 em 20 segundos
    var INTERVALO_ATUALIZACAO_MS = 20000;
    setInterval(function () {
        carregarTudo(cargo);
    }, INTERVALO_ATUALIZACAO_MS);
});

// ----------------------------------------------------------------
// Cabeçalho com cargo e helper de requisição para as rotas
// ----------------------------------------------------------------
function headers(cargo) {
    return { "Content-Type": "application/json", "x-cargo-usuario": cargo };
}

function buscarDados(caminho, h) {
    return fetch(BASE_URL + caminho, { headers: h }).then(function (r) {
        if (!r.ok) {
            throw new Error("Erro HTTP " + r.status + " em " + caminho);
        }
        return r.json();
    });
}

// ----------------------------------------------------------------
// Carrega todos os dados
// ----------------------------------------------------------------
function carregarTudo(cargo) {
    var h = headers(cargo);
    carregarKPIs(h);
    carregarGraficos(h);
    carregarTabela(h);
}

// ================================================================
// KPIs
// ================================================================
function carregarKPIs(h) {
    // KPI 1 – Criticidade
    buscarDados("/kpi/criticidade", h)
        .then(function (d) {
            var el    = document.getElementById("kpi-criticidade");
            var badge = document.getElementById("kpi-criticidade-badge");
            var meta  = document.getElementById("kpi-criticidade-meta");
            if (el) el.textContent = d.indice + "%";
            if (meta) meta.textContent = d.graves + " alertas graves de " + d.total + " totais (30 dias)";
            if (badge) {
                if (d.indice >= 60)      { badge.textContent = "Crítico";  badge.className = "kpi-badge critical"; }
                else if (d.indice >= 30) { badge.textContent = "Atenção";  badge.className = "kpi-badge warn"; }
                else                     { badge.textContent = "Normal";   badge.className = "kpi-badge up"; }
            }
            var navBadge = document.getElementById("nav-badge-criticos");
            if (navBadge) {
                if (d.graves > 0) {
                    navBadge.textContent = d.graves;
                    navBadge.style.display = "inline-flex";
                } else {
                    navBadge.style.display = "none";
                }
            }
        })
        .catch(function (e) { console.error("KPI criticidade:", e); });

    // KPI 2 – Componente Mais Crítico (30 dias)
    buscarDados("/kpi/componenteCritico", h)
        .then(function (d) {
            var el    = document.getElementById("kpi-componente-critico");
            var badge = document.getElementById("kpi-componente-critico-badge");
            var meta  = document.getElementById("kpi-componente-critico-meta");
            var graves = Number(d.graves) || 0;
            var total  = Number(d.total_alertas) || 0;
            if (el) el.textContent = d.componente || "—";
            if (meta) meta.textContent = total + " alertas totais nos últimos 30 dias";
            if (badge) {
                if (graves > 0) { badge.textContent = graves + " graves"; badge.className = "kpi-badge critical"; }
                else            { badge.textContent = total + " alertas"; badge.className = "kpi-badge normal"; }
            }
        })
        .catch(function (e) { console.error("KPI componente crítico:", e); });

    // KPI 3 – Taxa de Reincidência de Alertas (%)
    buscarDados("/kpi/reincidencia", h)
        .then(function (d) {
            var el    = document.getElementById("kpi-reincidencia");
            var badge = document.getElementById("kpi-reincidencia-badge");
            var meta  = document.getElementById("kpi-reincidencia-meta");
            var taxa  = Number(d.taxa) || 0;
            var reinc = Number(d.reincidentes) || 0;
            var total = Number(d.total) || 0;
            if (el) el.textContent = taxa + "%";
            if (meta) meta.textContent = reinc + " reincidentes de " + total + " alertas (30 dias)";
            if (badge) {
                if (taxa > 35)       { badge.textContent = "Alta";     badge.className = "kpi-badge critical"; }
                else if (taxa >= 15) { badge.textContent = "Moderada"; badge.className = "kpi-badge warn"; }
                else                 { badge.textContent = "Baixa";    badge.className = "kpi-badge up"; }
            }
        })
        .catch(function (e) { console.error("KPI reincidência:", e); });

    // KPI 4 – Top Ofensor
    buscarDados("/kpi/topOfensor", h)
        .then(function (d) {
            var el    = document.getElementById("kpi-ofensor");
            var badge = document.getElementById("kpi-ofensor-badge");
            var meta  = document.getElementById("kpi-ofensor-meta");
            if (el) el.textContent = d.servidor || "—";
            if (badge) { badge.textContent = d.total_alertas + " alertas"; badge.className = "kpi-badge normal"; }
            if (meta) meta.textContent = "Mais alertas nos últimos 30 dias";
        })
        .catch(function (e) { console.error("KPI top ofensor:", e); });
}

// ================================================================
// GRÁFICOS
// ================================================================
function carregarGraficos(h) {
    // ---- Gráfico 1: por Turno ----
    buscarDados("/graficos/porTurno", h)
        .then(function (dados) {
            var turnos     = ["Manhã", "Tarde", "Noite"];
            var categorias = ["Atenção", "Crítico", "Bloqueio"];
            var cores = {
                "Atenção":  { bg: "rgba(245,158,11,0.75)",  brd: "#f59e0b" },
                "Crítico":  { bg: "rgba(239,68,68,0.75)",   brd: "#ef4444" },
                "Bloqueio": { bg: "rgba(127,29,29,0.85)",   brd: "#991b1b" }
            };

            var datasets = categorias.map(function (cat) {
                return {
                    label: cat,
                    data: turnos.map(function (turno) {
                        var row = dados.find(function (r) { return r.turno === turno && r.categoria === cat; });
                        return row ? row.qtd : 0;
                    }),
                    backgroundColor: cores[cat].bg,
                    borderColor: cores[cat].brd,
                    borderWidth: 1,
                    borderRadius: 4
                };
            });

            var ctx = document.getElementById("chartTurnos");
            if (!ctx) return;
            if (chartTurnos) {
                chartTurnos.data.labels = turnos;
                chartTurnos.data.datasets = datasets;
                chartTurnos.update();
            } else {
                chartTurnos = new Chart(ctx, {
                    type: "bar",
                    data: { labels: turnos, datasets: datasets },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: "top" } },
                        scales: {
                            x: { stacked: false, grid: { display: false } },
                            y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: "rgba(39,62,99,0.07)" } }
                        }
                    }
                });
            }

            // Insight: turno com mais alertas
            var totaisPorTurno = turnos.map(function (turno) {
                return {
                    turno: turno,
                    total: dados.filter(function (r) { return r.turno === turno; })
                        .reduce(function (s, r) { return s + r.qtd; }, 0)
                };
            });
            totaisPorTurno.sort(function (a, b) { return b.total - a.total; });
            var insight = document.getElementById("insight-turno");
            if (insight && totaisPorTurno[0].total > 0) {
                insight.textContent = "⚠ Maior concentração de alertas no turno " +
                    totaisPorTurno[0].turno + " (" + totaisPorTurno[0].total + " alertas nos últimos 7 dias).";
            }
        })
        .catch(function (e) { console.error("Gráfico turnos:", e); });

    // ---- Gráfico 2: por Componente ----
    buscarDados("/graficos/porComponente", h)
        .then(function (dados) {
            if (!dados || dados.length === 0) return;

            // Extrai dias e componentes únicos
            var diasSet       = {};
            var componentesSet = {};
            dados.forEach(function (r) { diasSet[r.dia] = true; componentesSet[r.componente] = true; });
            var dias       = Object.keys(diasSet).sort();
            var componentes = Object.keys(componentesSet);

            var paleta = ["#1A4A87", "#f59e0b", "#10b981", "#6366f1", "#ef4444", "#0ea5e9"];
            var datasets = componentes.map(function (comp, i) {
                return {
                    label: comp,
                    data: dias.map(function (dia) {
                        var row = dados.find(function (r) { return r.componente === comp && r.dia === dia; });
                        return row ? row.qtd : 0;
                    }),
                    borderColor: paleta[i % paleta.length],
                    backgroundColor: paleta[i % paleta.length] + "22",
                    tension: 0.3,
                    fill: false,
                    pointRadius: 4,
                    borderWidth: 2
                };
            });

            var labelsDias = dias.map(function (d) {
                var partes = d.split("-");
                return partes[2] + "/" + partes[1];
            });

            var ctx = document.getElementById("chartComponentes");
            if (!ctx) return;
            if (chartComponentes) {
                chartComponentes.data.labels = labelsDias;
                chartComponentes.data.datasets = datasets;
                chartComponentes.update();
            } else {
                chartComponentes = new Chart(ctx, {
                    type: "line",
                    data: { labels: labelsDias, datasets: datasets },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: "top" } },
                        scales: {
                            x: { grid: { display: false } },
                            y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: "rgba(39,62,99,0.07)" } }
                        }
                    }
                });
            }
        })
        .catch(function (e) { console.error("Gráfico componentes:", e); });
}

// ================================================================
// TABELA
// ================================================================
function carregarTabela(h) {
    buscarDados("/incidentes", h)
        .then(function (dados) {
            var tbody = document.getElementById("tabela-incidentes");
            if (!tbody) return;

            if (!dados || dados.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#8a9dbf;padding:24px;">Nenhum incidente pendente.</td></tr>';
                return;
            }

            tbody.innerHTML = dados.map(function (r) {
                var gravCls = r.gravidade === "Bloqueio" ? "badge-bloqueio"
                    : r.gravidade === "Crítico"          ? "badge-critico"
                    : "badge-atencao";

                var statusCls = r.status_slack === "Finalizado" ? "status-fin"
                    : r.status_slack === "Em Andamento"         ? "status-and"
                    : r.status_slack === "Sem chamado"          ? "status-sem"
                    : "status-ab";

                var tempo = formatarTempo(r.minutos_aberto);
                var valor = r.valor !== null ? r.valor + (r.unidade ? " " + r.unidade : "") : "—";

                return '<tr>' +
                    '<td class="td-servidor">' + (r.servidor || "—") + '</td>' +
                    '<td>' + (r.componente || "—") + '</td>' +
                    '<td>' + valor + '</td>' +
                    '<td><span class="inc-badge ' + gravCls + '">' + r.gravidade + '</span></td>' +
                    '<td><span class="inc-status ' + statusCls + '">' + r.status_slack + '</span></td>' +
                    '<td>' + tempo + '</td>' +
                    '</tr>';
            }).join("");
        })
        .catch(function (e) { console.error("Tabela incidentes:", e); });
}

// ----------------------------------------------------------------
// Utilitário: formatar minutos em texto legível
// ----------------------------------------------------------------
function formatarTempo(minutos) {
    if (minutos === null || minutos === undefined) return "—";
    if (minutos < 60)   return minutos + " min";
    if (minutos < 1440) return Math.floor(minutos / 60) + " h " + (minutos % 60) + " min";
    return Math.floor(minutos / 1440) + " d " + Math.floor((minutos % 1440) / 60) + " h";
}
