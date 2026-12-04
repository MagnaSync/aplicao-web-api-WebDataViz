/* ==========================================================================
   MagnaSync — Lógica da Tela "Visão Disco" (Capacidade Preditiva DICOM)
   Arquivo: dashboardDisco.js
   Biblioteca de Gráficos: Chart.js (exclusiva)
   ========================================================================== */

let chartProjecaoInstance = null;
let chartConsumoDiarioInstance = null;

// ==========================================================================
// DADOS MOCKADOS (ESTRUTURA PRONTA PARA SUBSTITUIR PELO FETCH DA API)
// ==========================================================================
const DADOS_MOCK_SERVIDORES = {
  1: {
    hospital: "Hospital Central São Paulo",
    hostname: "PACS-SRV-01",
    nomeExibicao: "PACS-SRV-01 – Armazenamento Principal",
    capacidadeTotalGb: 2000,
    utilizadoAtualGb: 1570,
    limiteCriticoPct: 90,
    taxaCrescimentoGbDia: 18.4,
    diasRestantes: 12.5,
    dataEstimadaSaturacao: "30/11/2026",
    historico30dPct: [
      49.2, 50.1, 51.3, 52.8, 53.5, 55.2, 56.1, 57.5, 58.6, 60.2,
      61.4, 62.3, 63.1, 64.5, 65.3, 66.8, 67.9, 69.1, 70.0, 71.1,
      71.8, 72.6, 73.5, 74.3, 75.1, 75.8, 76.5, 77.2, 77.9, 78.5
    ],
    projecao15dPct: [
      79.5, 80.5, 81.4, 82.4, 83.4, 84.3, 85.3, 86.2,
      87.2, 88.2, 89.1, 90.0, 91.0, 91.9, 92.8
    ],
    labelsConsumo14d: [
      "05/11", "06/11", "07/11", "08/11", "09/11", "10/11", "11/11",
      "12/11", "13/11", "14/11", "15/11", "16/11", "17/11", "18/11"
    ],
    consumoDiario14dGb: [
      17.1, 18.4, 16.0, 17.5, 18.1, 17.3, 19.2,
      18.6, 20.8, 18.9, 21.5, 19.4, 18.8, 18.4
    ]
  },
  2: {
    hospital: "Hospital Central São Paulo",
    hostname: "PACS-SRV-02",
    nomeExibicao: "PACS-SRV-02 – Contingência",
    capacidadeTotalGb: 4000,
    utilizadoAtualGb: 2160,
    limiteCriticoPct: 90,
    taxaCrescimentoGbDia: 14.2,
    diasRestantes: 101.4,
    dataEstimadaSaturacao: "27/02/2027",
    historico30dPct: [
      43.5, 43.8, 44.2, 44.5, 44.9, 45.2, 45.6, 45.9, 46.3, 46.6,
      47.0, 47.3, 47.7, 48.0, 48.4, 48.8, 49.1, 49.5, 49.8, 50.2,
      50.5, 50.9, 51.2, 51.6, 52.0, 52.4, 52.8, 53.2, 53.6, 54.0
    ],
    projecao15dPct: [
      54.4, 54.7, 55.1, 55.4, 55.8, 56.1, 56.5, 56.8,
      57.2, 57.6, 57.9, 58.3, 58.6, 59.0, 59.3
    ],
    labelsConsumo14d: [
      "05/11", "06/11", "07/11", "08/11", "09/11", "10/11", "11/11",
      "12/11", "13/11", "14/11", "15/11", "16/11", "17/11", "18/11"
    ],
    consumoDiario14dGb: [
      12.4, 13.8, 14.5, 13.1, 15.0, 14.2, 13.9,
      14.7, 15.1, 13.6, 14.0, 14.8, 13.5, 14.2
    ]
  },
  3: {
    hospital: "Hospital Central São Paulo",
    hostname: "PACS-SRV-03",
    nomeExibicao: "PACS-SRV-03 – Indexação DICOM",
    capacidadeTotalGb: 1500,
    utilizadoAtualGb: 1035,
    limiteCriticoPct: 90,
    taxaCrescimentoGbDia: 11.8,
    diasRestantes: 26.7,
    dataEstimadaSaturacao: "14/12/2026",
    historico30dPct: [
      45.4, 46.2, 47.0, 47.8, 48.6, 49.4, 50.2, 51.0, 51.8, 52.6,
      53.4, 54.2, 55.0, 55.8, 56.6, 57.4, 58.2, 59.0, 59.8, 60.6,
      61.4, 62.2, 63.0, 63.8, 64.6, 65.4, 66.2, 67.1, 68.0, 69.0
    ],
    projecao15dPct: [
      69.8, 70.6, 71.4, 72.1, 72.9, 73.7, 74.5, 75.3,
      76.1, 76.9, 77.7, 78.4, 79.2, 80.0, 80.8
    ],
    labelsConsumo14d: [
      "05/11", "06/11", "07/11", "08/11", "09/11", "10/11", "11/11",
      "12/11", "13/11", "14/11", "15/11", "16/11", "17/11", "18/11"
    ],
    consumoDiario14dGb: [
      10.5, 11.2, 12.4, 11.0, 11.9, 12.8, 11.5,
      10.9, 12.1, 11.7, 12.3, 11.4, 12.0, 11.8
    ]
  }
};

const COMPARATIVO_MOCK_SERVIDORES = [
  { hostname: "PACS-SRV-01", ocupacaoPct: 78.5, diasRestantes: 12.5 },
  { hostname: "PACS-SRV-03", ocupacaoPct: 69.0, diasRestantes: 26.7 },
  { hostname: "PACS-SRV-02", ocupacaoPct: 54.0, diasRestantes: 101.4 }
];

let cacheServidoresDisco = {};
let listaComparativoAtual = [];
let servidorAtualSelecionado = null;

// ==========================================================================
// INICIALIZAÇÃO DA TELA
// ==========================================================================
document.addEventListener("DOMContentLoaded", async () => {
  preencherPerfilUsuario();
  configurarControles();
  await inicializarDadosReais();
});

function preencherPerfilUsuario() {
  const nome = sessionStorage.NOME_USUARIO || "Bianca Silva";
  const cargo = sessionStorage.CARGO_USUARIO || "Gerente de TI";
  const elNome = document.getElementById("sidebar-user-name");
  const elRole = document.getElementById("sidebar-user-role");
  const elAvatar = document.getElementById("sidebar-user-avatar");

  if (elNome) elNome.textContent = nome;
  if (elRole) elRole.textContent = cargo;
  if (elAvatar) {
    const iniciais = nome
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join("");
    elAvatar.textContent = iniciais || "BS";
  }
}

function configurarControles() {
  const seletorServidor = document.getElementById("unit-selector");
  if (seletorServidor) {
    seletorServidor.addEventListener("change", (event) => {
      carregarDashboardDisco(Number(event.target.value));
    });
  }

  const seletorPeriodo = document.getElementById("periodo-consumo-selector");
  if (seletorPeriodo) {
    seletorPeriodo.addEventListener("change", () => {
      const dados = servidorAtualSelecionado || DADOS_MOCK_SERVIDORES[1];
      renderizarGraficoConsumoDiario(dados);
    });
  }

  // Fecha o modal do relatório ao pressionar ESC
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      fecharModalRelatorio();
      fecharModalChamado();
    }
  });
}

// ==========================================================================
// ORQUESTRADOR DE DADOS (CONECTADO ÀS ROTAS /disco)
// ==========================================================================
let atualizandoDisco = false;

document.addEventListener("DOMContentLoaded", async () => {
  preencherPerfilUsuario();
  configurarControles();
  await inicializarDadosReais();

  setInterval(async () => {
    if (atualizandoDisco) return;
    const seletor = document.getElementById("unit-selector");
    const id = Number((seletor && seletor.value) || (servidorAtualSelecionado && servidorAtualSelecionado.id) || 1);
    if (!id) return;
    atualizandoDisco = true;
    try {
      await carregarDashboardDisco(id);
    } finally {
      atualizandoDisco = false;
    }
  }, 5000);
});

async function inicializarDadosReais() {
  try {
    const queryHospital = sessionStorage.ID_HOSPITAL
      ? `?hospitalId=${encodeURIComponent(sessionStorage.ID_HOSPITAL)}`
      : "";
    const resposta = await fetch(`/disco/servidores${queryHospital}`);
    if (resposta.status === 200) {
      const servidores = await resposta.json();
      if (Array.isArray(servidores) && servidores.length > 0) {
        listaComparativoAtual = servidores.map((s) => ({
          id: s.id,
          hostname: s.hostname,
          ocupacaoPct: s.ocupacaoAtualPct,
          diasRestantes: s.diasRestantes
        }));

        const seletor = document.getElementById("unit-selector");
        if (seletor) {
          seletor.innerHTML = servidores
            .map((s) => `<option value="${s.id}">${s.hostname}</option>`)
            .join("");
        }

        servidores.forEach((s) => {
          cacheServidoresDisco[s.id] = s;
        });

        await carregarDashboardDisco(servidores[0].id);
        return;
      }
    }
  } catch (erro) {
    console.warn("API /disco/servidores indisponível ou sem registros. Usando fallback local:", erro);
  }

  // Fallback caso ainda não existam leituras de disco gravadas no MySQL
  cacheServidoresDisco = DADOS_MOCK_SERVIDORES;
  listaComparativoAtual = COMPARATIVO_MOCK_SERVIDORES;
  await carregarDashboardDisco(1);
}

async function carregarDashboardDisco(idServidor) {
  let dados = cacheServidoresDisco[idServidor];

  try {
    const resposta = await fetch(`/disco/servidor/${idServidor}`);
    if (resposta.ok) {
      dados = await resposta.json();
      cacheServidoresDisco[idServidor] = dados;
    }
  } catch (erro) {
    console.warn("Usando cache local para o servidor:", idServidor);
  }

  if (!dados) return;
  servidorAtualSelecionado = dados;

  atualizarCabecalho(dados);
  atualizarKPIs(dados);
  atualizarModalRelatorio(dados);
  renderizarListaRiscoServidores(
    listaComparativoAtual.length > 0 ? listaComparativoAtual : COMPARATIVO_MOCK_SERVIDORES
  );
  renderizarGraficoProjecao(dados);
  renderizarGraficoConsumoDiario(dados);
}

function atualizarCabecalho(dados) {
  const elSub = document.getElementById("servidor-subtitulo");
  if (elSub) {
    elSub.textContent = `Servidor Monitorado: ${dados.nomeExibicao}`;
  }
  const elTopbar = document.getElementById("topbar-servidor-nome");
  if (elTopbar) {
    elTopbar.textContent = dados.nomeExibicao;
  }
}

// ==========================================================================
// ATUALIZAÇÃO DOS 4 KPIS
// ==========================================================================
function atualizarKPIs(dados) {
  const ocupacaoNum = (dados.utilizadoAtualGb / dados.capacidadeTotalGb) * 100;
  const ocupacaoPct = ocupacaoNum.toFixed(1).replace(".", ",");
  const limiteGb = Math.round((dados.capacidadeTotalGb * dados.limiteCriticoPct) / 100);
  const margemGb = Math.max(0, limiteGb - dados.utilizadoAtualGb);
  const margemPct = Math.max(0, dados.limiteCriticoPct - ocupacaoNum)
    .toFixed(1)
    .replace(".", ",");
  const taxaFormatada = dados.taxaCrescimentoGbDia.toFixed(1).replace(".", ",");
  const diasFormatado = dados.diasRestantes.toFixed(1).replace(".", ",");

  // KPI 1: Ocupação Atual
  document.getElementById("kpi-ocupacao-pct").textContent = `${ocupacaoPct}%`;
  document.getElementById("kpi-ocupacao-detalhe").textContent =
    `${dados.utilizadoAtualGb.toLocaleString("pt-BR")} GB de ${dados.capacidadeTotalGb.toLocaleString("pt-BR")} GB`;
  document.getElementById("kpi-ocupacao-bar").style.width = `${Math.min(100, ocupacaoNum)}%`;

  // KPI 2: Margem até Limite Crítico
  document.getElementById("kpi-margem-gb").textContent = `${margemGb.toLocaleString("pt-BR")} GB`;
  document.getElementById("kpi-margem-detalhe").textContent =
    `Restantes até ${dados.limiteCriticoPct}% (${limiteGb.toLocaleString("pt-BR")} GB)`;
  document.getElementById("kpi-margem-foot").textContent = `${margemPct}% de margem disponível`;

  // KPI 3: Taxa Média de Crescimento
  document.getElementById("kpi-taxa-crescimento").textContent = `+${taxaFormatada} GB/dia`;

  // KPI 4: Previsão de Saturação
  document.getElementById("kpi-dias-restantes").textContent = `${diasFormatado} dias`;
  document.getElementById("kpi-data-estimada").textContent = `Estimativa: ${dados.dataEstimadaSaturacao}`;
  document.getElementById("kpi-limite-foot").textContent = `Até o limite crítico de ${dados.limiteCriticoPct}%`;

  const badgePrevisao = document.getElementById("kpi-previsao-badge");
  if (dados.diasRestantes <= 15) {
    badgePrevisao.textContent = "Atenção";
    badgePrevisao.className = "disco-kpi-status-badge warn";
  } else if (dados.diasRestantes <= 30) {
    badgePrevisao.textContent = "Alerta";
    badgePrevisao.className = "disco-kpi-status-badge warn";
  } else {
    badgePrevisao.textContent = "Seguro";
    badgePrevisao.className = "disco-kpi-status-badge safe";
  }

  // Atualiza badge de data e label de limite no card de projeção
  document.getElementById("badge-data-limite").textContent = dados.dataEstimadaSaturacao;
  document.getElementById("label-limite-inline").textContent = `LIMITE CRÍTICO · ${dados.limiteCriticoPct}%`;
}

// ==========================================================================
// LISTA DE RISCO DE CAPACIDADE ENTRE SERVIDORES PACS (CARD DIREITO)
// ==========================================================================
function renderizarListaRiscoServidores(listaServidores) {
  const container = document.getElementById("lista-risco-servidores");
  if (!container) return;

  const ordenados = [...listaServidores]
    .sort((a, b) => a.diasRestantes - b.diasRestantes)
    .slice(0, 3);

  container.innerHTML = ordenados
    .map((srv) => {
      let classeCor = "seguro";
      if (srv.diasRestantes <= 15) classeCor = "critico";
      else if (srv.diasRestantes <= 30) classeCor = "atencao";

      const pctFormatado = Number.isInteger(srv.ocupacaoPct)
        ? `${srv.ocupacaoPct}%`
        : `${srv.ocupacaoPct.toFixed(1).replace(".", ",")}%`;
      const diasFormatado = srv.diasRestantes.toFixed(1).replace(".", ",");

      return `
        <div class="risco-item" data-tooltip="${diasFormatado}d até o limite crítico">
          <div class="risco-item-top">
            <strong>${srv.hostname}</strong>
            <span>${pctFormatado}</span>
          </div>
          <div class="risco-bar-track">
            <div class="risco-bar-fill ${classeCor}" style="width: ${srv.ocupacaoPct}%;"></div>
          </div>
        </div>
      `;
    })
    .join("");

  const totalEl = document.getElementById("total-servidores-label");
  if (totalEl) {
    totalEl.textContent = `${listaServidores.length} servidores monitorados`;
  }
}

// ==========================================================================
// GRÁFICO 1: PROJEÇÃO DE ESGOTAMENTO DE DISCO (CHART.JS)
// ==========================================================================
function renderizarGraficoProjecao(dados) {
  const ctx = document.getElementById("chartProjecaoDisco").getContext("2d");
  if (chartProjecaoInstance) chartProjecaoInstance.destroy();

  const totalPontos = dados.historico30dPct.length + dados.projecao15dPct.length;
  const labels = [];
  for (let i = -29; i <= 15; i++) {
    if (i === 0) labels.push("Hoje");
    else if (i < 0) labels.push(`${i}d`);
    else labels.push(`+${i}d`);
  }

  const serieHistorica = [
    ...dados.historico30dPct,
    ...new Array(dados.projecao15dPct.length).fill(null)
  ];

  const ultimoPontoReal = dados.historico30dPct[dados.historico30dPct.length - 1];
  const serieProjecao = [
    ...new Array(dados.historico30dPct.length - 1).fill(null),
    ultimoPontoReal,
    ...dados.projecao15dPct
  ];

  const serieLimiteCritico = new Array(totalPontos).fill(dados.limiteCriticoPct);

  // Destaca o ponto em que a projeção cruza os 90%
  const raiosProjecao = serieProjecao.map((val, idx) => {
    if (val === null) return 0;
    const anterior = serieProjecao[idx - 1];
    if (anterior !== null && anterior < dados.limiteCriticoPct && val >= dados.limiteCriticoPct) {
      return 4.5;
    }
    return 0;
  });

  // Linha vertical pontilhada marcando "Hoje"
  const linhaHojePlugin = {
    id: "linhaHojePlugin",
    afterDatasetsDraw(chart) {
      const { ctx: c, chartArea, scales } = chart;
      const indiceHoje = dados.historico30dPct.length - 1;
      const xPos = scales.x.getPixelForValue(indiceHoje);
      if (!xPos) return;

      c.save();
      c.beginPath();
      c.setLineDash([4, 4]);
      c.strokeStyle = "rgba(100, 116, 139, 0.45)";
      c.lineWidth = 1;
      c.moveTo(xPos, chartArea.top);
      c.lineTo(xPos, chartArea.bottom);
      c.stroke();
      c.restore();
    }
  };

  chartProjecaoInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Histórico (30 dias)",
          data: serieHistorica,
          borderColor: "#2563EB",
          backgroundColor: "rgba(37, 99, 235, 0.10)",
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: true,
          tension: 0.25
        },
        {
          label: "Projeção (15 dias)",
          data: serieProjecao,
          borderColor: "#D97706",
          borderWidth: 2,
          borderDash: [5, 4],
          pointRadius: raiosProjecao,
          pointBackgroundColor: "#D97706",
          pointHoverRadius: 5,
          fill: false,
          tension: 0.15
        },
        {
          label: "Limite crítico",
          data: serieLimiteCritico,
          borderColor: "#EF4444",
          borderWidth: 1.2,
          borderDash: [3, 3],
          pointRadius: 0,
          pointHoverRadius: 0,
          fill: false
        }
      ]
    },
    plugins: [linhaHojePlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "bottom",
          align: "start",
          labels: {
            boxWidth: 16,
            boxHeight: 2,
            padding: 14,
            font: { family: "Inter", size: 10.5, weight: "500" },
            color: "#475569"
          }
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              if (context.parsed.y === null) return null;
              return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 9,
            font: { family: "Inter", size: 10, weight: "600" },
            color: (ctxTick) => (ctxTick.tick && ctxTick.tick.label === "Hoje" ? "#0B192C" : "#64748B")
          }
        },
        y: {
          min: 30,
          max: 100,
          grid: { color: "rgba(39, 62, 99, 0.06)" },
          ticks: {
            stepSize: 20,
            callback: (val) => `${val}%`,
            font: { family: "Inter", size: 10 },
            color: "#94A3B8"
          }
        }
      }
    }
  });
}

// ==========================================================================
// GRÁFICO 2: EVOLUÇÃO DO CONSUMO DIÁRIO EM GB (CHART.JS)
// ==========================================================================
function renderizarGraficoConsumoDiario(dados) {
  const ctx = document.getElementById("chartConsumoDiario").getContext("2d");
  if (chartConsumoDiarioInstance) chartConsumoDiarioInstance.destroy();

  const seletorPeriodo = document.getElementById("periodo-consumo-selector");
  const qtdDias = seletorPeriodo ? Number(seletorPeriodo.value) : 14;

  const labels = dados.labelsConsumo14d.slice(-qtdDias);
  const valores = dados.consumoDiario14dGb.slice(-qtdDias);

  const subtitulo = document.getElementById("subtitulo-consumo-diario");
  if (subtitulo) {
    subtitulo.textContent = `Variação de armazenamento nos últimos ${qtdDias} dias`;
  }

  const maxValor = Math.max(...valores);
  const idxPico = valores.indexOf(maxValor);

  // Desenha etiqueta discreta no pico máximo (ex: 21,5 GB)
  const picoLabelPlugin = {
    id: "picoLabelPlugin",
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      const pontoPico = meta.data[idxPico];
      if (!pontoPico) return;

      const { ctx: c } = chart;
      const texto = `${maxValor.toFixed(1).replace(".", ",")} GB`;
      c.save();
      c.font = "600 10px Inter, sans-serif";
      const largura = c.measureText(texto).width + 12;
      const altura = 18;
      const x = pontoPico.x - largura / 2;
      const y = pontoPico.y - altura - 7;

      c.fillStyle = "#FEF3C7";
      c.beginPath();
      c.roundRect(x, y, largura, altura, 4);
      c.fill();

      c.fillStyle = "#B45309";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(texto, pontoPico.x, y + altura / 2);
      c.restore();
    }
  };

  chartConsumoDiarioInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Consumo Diário (GB)",
          data: valores,
          borderColor: "#3B66D4",
          backgroundColor: "rgba(59, 102, 212, 0.08)",
          borderWidth: 2,
          pointRadius: valores.map((_, i) => (i === idxPico ? 4 : 2.5)),
          pointBackgroundColor: valores.map((_, i) => (i === idxPico ? "#D97706" : "#3B66D4")),
          pointBorderColor: "#ffffff",
          pointBorderWidth: 1.5,
          fill: true,
          tension: 0.35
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
            label: (context) => ` +${context.parsed.y.toFixed(1).replace(".", ",")} GB`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { family: "Inter", size: 10 },
            color: "#94A3B8"
          }
        },
        y: {
          suggestedMin: 15,
          suggestedMax: 23,
          grid: { color: "rgba(39, 62, 99, 0.06)" },
          ticks: {
            stepSize: 2,
            callback: (val) => `${val} GB`,
            font: { family: "Inter", size: 10 },
            color: "#94A3B8"
          }
        }
      }
    }
  });
}

// ==========================================================================
// MODAL DE VISUALIZAÇÃO DO RELATÓRIO SERVIDOR + EXPORTAÇÃO PDF
// ==========================================================================
function atualizarModalRelatorio(dados) {
  const ocupacaoPct = ((dados.utilizadoAtualGb / dados.capacidadeTotalGb) * 100)
    .toFixed(1)
    .replace(".", ",");
  const livreGb = dados.capacidadeTotalGb - dados.utilizadoAtualGb;
  const limiteGb = Math.round((dados.capacidadeTotalGb * dados.limiteCriticoPct) / 100);
  const margemGb = Math.max(0, limiteGb - dados.utilizadoAtualGb);
  const urgente = dados.diasRestantes <= 30;
  const statusTexto = urgente ? "Atenção (< 30 dias até limite)" : "Operação Normal";

  document.getElementById("modal-relatorio-titulo").textContent = dados.nomeExibicao;
  document.getElementById("rel-modal-hospital").textContent =
    (sessionStorage.NOME_HOSPITAL || dados.hospital || "").replace(/_/g, " ");
  document.getElementById("rel-modal-data-emissao").textContent =
    `${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;

  document.getElementById("rel-modal-status").textContent = statusTexto;
  document.getElementById("rel-modal-capacidade-total").textContent = `${dados.capacidadeTotalGb.toLocaleString("pt-BR")} GB`;
  document.getElementById("rel-modal-utilizado").textContent = `${dados.utilizadoAtualGb.toLocaleString("pt-BR")} GB (${ocupacaoPct}%)`;
  document.getElementById("rel-modal-livre").textContent = `${livreGb.toLocaleString("pt-BR")} GB`;
  document.getElementById("rel-modal-limite").textContent = `${dados.limiteCriticoPct}% (${limiteGb.toLocaleString("pt-BR")} GB)`;
  document.getElementById("rel-modal-margem").textContent = `${margemGb.toLocaleString("pt-BR")} GB restantes`;
  document.getElementById("rel-modal-taxa").textContent = `+${dados.taxaCrescimentoGbDia.toFixed(1).replace(".", ",")} GB/dia`;
  document.getElementById("rel-modal-previsao").textContent =
    `~${dados.diasRestantes.toFixed(1).replace(".", ",")} dias (${dados.dataEstimadaSaturacao})`;

  document.getElementById("rel-modal-recomendacao").textContent = urgente
    ? `Priorizar a avaliação da capacidade de armazenamento do ${dados.hostname} e iniciar o planejamento de expansão da infraestrutura antes de ${dados.dataEstimadaSaturacao} para manter uma margem operacional segura.`
    : `O ${dados.hostname} opera dentro da faixa segura de capacidade. Recomenda-se manter o acompanhamento periódico da tendência de crescimento DICOM.`;
}

async function exportarRelatorioPDF() {
  const dados = servidorAtualSelecionado || DADOS_MOCK_SERVIDORES[1];
  const ocupacaoPct = ((dados.utilizadoAtualGb / dados.capacidadeTotalGb) * 100)
    .toFixed(1)
    .replace(".", ",");
  const livreGb = Math.round(dados.capacidadeTotalGb - dados.utilizadoAtualGb);
  const limiteGb = Math.round((dados.capacidadeTotalGb * dados.limiteCriticoPct) / 100);
  const margemGb = Math.max(0, limiteGb - dados.utilizadoAtualGb);
  const urgente = dados.diasRestantes <= 30;

  const payload = {
    hospital: dados.hospital,
    hostname: dados.hostname,
    nomeExibicao: dados.nomeExibicao,
    statusTexto: urgente ? "Atenção (< 30 dias até limite)" : "Operação Normal",
    capacidadeTotalGb: dados.capacidadeTotalGb.toLocaleString("pt-BR"),
    utilizadoAtualGb: dados.utilizadoAtualGb.toLocaleString("pt-BR"),
    ocupacaoPct,
    livreGb: livreGb.toLocaleString("pt-BR"),
    limiteCriticoPct: dados.limiteCriticoPct,
    limiteGb: limiteGb.toLocaleString("pt-BR"),
    margemGb: margemGb.toLocaleString("pt-BR"),
    taxaCrescimentoGbDia: dados.taxaCrescimentoGbDia.toFixed(1).replace(".", ","),
    diasRestantes: dados.diasRestantes.toFixed(1).replace(".", ","),
    dataEstimadaSaturacao: dados.dataEstimadaSaturacao,
    recomendacao: urgente
      ? `Priorizar a avaliação da capacidade de armazenamento do ${dados.hostname} e iniciar o planejamento de expansão da infraestrutura antes de ${dados.dataEstimadaSaturacao} para manter uma margem operacional segura.`
      : `O ${dados.hostname} opera dentro da faixa segura de capacidade. Recomenda-se manter o acompanhamento periódico da tendência de crescimento DICOM.`
  };

  try {
    const resp = await fetch("/disco/exportar-slack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const resultado = await resp.json();

    if (resp.ok) {
      alert(resultado.mensagem || "Relatório processado com sucesso!");
      fecharModalRelatorio();
    } else {
      alert(resultado.erro || "Não foi possível enviar o relatório.");
    }
  } catch (erro) {
    console.error("Erro na requisição /disco/exportar-slack:", erro);
    alert("Erro de comunicação com o servidor ao exportar o relatório.");
  }
}

function abrirModalRelatorio() {
  document.getElementById("modal-relatorio").classList.add("ativo");
}

function fecharModalRelatorio() {
  document.getElementById("modal-relatorio").classList.remove("ativo");
}


// ==========================================================================
// MODAL: ABRIR CHAMADO
// ==========================================================================
function abrirModalChamado() {
  document.getElementById("modal-chamado").classList.add("ativo");
}

function fecharModalChamado() {
  document.getElementById("modal-chamado").classList.remove("ativo");
}

function confirmarRedirecionamentoChamado() {
  window.open(
    "https://magnasync.atlassian.net/jira/software/form/bbc40908-eccc-4490-82c9-c0f0875ddfb8?atlOrigin=eyJpIjoiZTVmMjMyZDQwYTk4NGFjMGFkZGU3ZTRiN2RjNzE1MzkiLCJwIjoiaiJ9",
    "_blank",
    "noopener,noreferrer"
  );
  fecharModalChamado();
}

// ==========================================================================
// MODAL: TODOS OS SERVIDORES PACS ("Ver todos ->")
// ==========================================================================
function abrirModalServidores() {
  renderizarModalTodosServidores();
  document.getElementById("modal-servidores").classList.add("ativo");
}

function fecharModalServidores() {
  document.getElementById("modal-servidores").classList.remove("ativo");
}

function selecionarServidorPeloModal(idServidor) {
  const seletor = document.getElementById("unit-selector");
  if (seletor) {
    seletor.value = String(idServidor);
  }
  carregarDashboardDisco(idServidor);
  fecharModalServidores();
}

function renderizarModalTodosServidores() {
  const container = document.getElementById("lista-todos-servidores-modal");
  if (!container) return;

  // Monta a lista completa a partir dos servidores cadastrados, ordenada pelo menor prazo
  const todosServidores = Object.entries(cacheServidoresDisco)
  .map(([id, srv]) => ({
      id: Number(id),
      ...srv,
      ocupacaoPct: (srv.utilizadoAtualGb / srv.capacidadeTotalGb) * 100
    }))
    .sort((a, b) => a.diasRestantes - b.diasRestantes);

  container.innerHTML = todosServidores
    .map((srv) => {
      let classeCor = "seguro";
      if (srv.diasRestantes <= 15) classeCor = "critico";
      else if (srv.diasRestantes <= 30) classeCor = "atencao";

      const pctFormatado = srv.ocupacaoPct.toFixed(1).replace(".", ",");
      const diasFormatado = srv.diasRestantes.toFixed(1).replace(".", ",");
      const taxaFormatada = srv.taxaCrescimentoGbDia.toFixed(1).replace(".", ",");

      return `
        <div class="servidor-modal-item">
          <div class="servidor-modal-header">
            <div class="servidor-modal-info">
              <strong>${srv.nomeExibicao}</strong>
              <span>${srv.utilizadoAtualGb.toLocaleString("pt-BR")} GB de ${srv.capacidadeTotalGb.toLocaleString("pt-BR")} GB &middot; +${taxaFormatada} GB/dia</span>
            </div>

            <div class="servidor-modal-metricas">
              <strong>${pctFormatado}%</strong>
              <button type="button" class="btn-selecionar-servidor-modal" onclick="selecionarServidorPeloModal(${srv.id})">
                Analisar
              </button>
            </div>
          </div>

          <div class="risco-bar-track">
            <div class="risco-bar-fill ${classeCor}" style="width: ${srv.ocupacaoPct}%;"></div>
          </div>

          <span class="risco-item-sub">
            Previsão de atingir ${srv.limiteCriticoPct}%: <strong>${diasFormatado} dias</strong> (${srv.dataEstimadaSaturacao})
          </span>
        </div>
      `;
    })
    .join("");
}