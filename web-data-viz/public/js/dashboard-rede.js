/**
 * MagnaSync — Visão Rede
 * Arquivo: dashboard-rede.js
 *
 * Monitoramento de Fluxo DICOM e Tráfego de Rede em Tempo Real.
 * Gráficos: Chart.js (carregado via CDN no HTML).
 *
 * ORGANIZAÇÃO DO ARQUIVO
 *   1. CONFIGURAÇÃO ............ constantes ajustáveis
 *   2. REGRAS DE CLASSIFICAÇÃO . status de banda e de latência
 *   3. CAMADA DE DADOS ......... ◄ AQUI VOCÊ CONECTA A API (4 funções)
 *   4. DADOS MOCKADOS .......... ◄ REMOVER depois de integrar a API
 *   5. RENDERIZAÇÃO ............ KPIs, gráficos e ranking (não depende da origem dos dados)
 *   6. INICIALIZAÇÃO ........... eventos e carga inicial
 *
 * COMO INTEGRAR A API
 *   Na seção 3, cada função `obter...` hoje devolve dados mockados. Para integrar,
 *   basta trocar o `return mock...` pelo `fetch` (há um exemplo comentado em cada
 *   uma) mantendo o FORMATO do objeto retornado, descrito no JSDoc de cada função.
 *   A seção 5 (renderização) não precisa ser alterada.
 */

(() => {
  'use strict';

  /* ========================================================================
   * 1. CONFIGURAÇÃO
   * ====================================================================== */
  const CONFIG = {
    // Servidor exibido ao abrir a tela (deve existir no <select id="unit-selector">)
    servidorInicial: '1',

    // Quantidade de linhas exibidas no ranking de picos de latência
    tamanhoRanking: 5,

    // Atualização automática (polling) em milissegundos. 0 = desativado.
    // Para "tempo real", use por exemplo 5000 (recarrega tudo a cada 5 segundos).
    intervaloAtualizacaoMs: 60000,

    // Limiares de utilização da banda (%).
    // O de 85% é o limiar crítico citado no relatório da Sprint 3 (tabela `parametro`);
    // o de 70% (Atenção) é uma sugestão — ajuste para os valores do seu banco.
    bandaAtencaoPct: 70,
    bandaCriticoPct: 80,

    //  Limites de latência (ms)
    latenciaAtencaoMs: 30,
    latenciaCriticoMs: 90
  };

  /* ========================================================================
   * 2. REGRAS DE CLASSIFICAÇÃO
   * ====================================================================== */

  /**
   * Status da utilização da banda (%).
   * @param {number} pct
   * @returns {{texto:string, badgeClass:string}}
   */
  function classificarBanda(pct) {
    if (pct >= CONFIG.bandaCriticoPct) return { texto: 'Crítico', badgeClass: 'kpi-badge critical' };
    if (pct >= CONFIG.bandaAtencaoPct) return { texto: 'Atenção', badgeClass: 'kpi-badge warn' };
    return { texto: 'Normal', badgeClass: 'kpi-badge up' };
  }

  /**
   * Status da latência (ms). Cópia das faixas de latência de classificarRede()
   * do dashboard.js, que não é carregado nesta página. Se mudarem lá, altere aqui.
   * @param {number} ms
   * @returns {{texto:string, badgeClass:string}}
   */

  function classificarLatencia(ms) {

    if (ms == null || !Number.isFinite(ms)) {
        return {
            texto: 'Sem dados',
            badgeClass: 'kpi-badge'
        };
    }

    if (ms > CONFIG.latenciaCriticoMs) {
        return {
            texto: 'Crítico',
            badgeClass: 'kpi-badge critical'
        };
    }

    if (ms > CONFIG.latenciaAtencaoMs) {
        return {
            texto: 'Atenção',
            badgeClass: 'kpi-badge warn'
        };
    }

    return {
        texto: 'Estável',
        badgeClass: 'kpi-badge up'
    };
}

  /* ========================================================================
   * 3. CAMADA DE DADOS  ◄◄◄ PONTO DE INTEGRAÇÃO COM A API
   *
   *    Todas as funções são assíncronas e recebem o id do servidor selecionado
   *    ("pacs-01", "pacs-02"...). Ajuste este id para o que a sua API espera
   *    (por exemplo, o idServidor do banco).
   *
   *    As rotas nos exemplos comentados são ILUSTRATIVAS — use as suas.
   * ====================================================================== */

  /**
   * KPIs do topo da tela.
   *
   * Formato esperado:
   * {
   *   rxMbps: 712,                // vazão de recepção atual (Mbps)
   *   txMbps: 384,                // vazão de envio atual (Mbps)
   *   utilizacaoBandaPct: 72,     // ocupação do link (%) — calculada no back-end
   *   capacidadeMbps: 1000,       // capacidade do link (ex.: 1000 = 1 Gbps)
   *   alertasAtivos24h: 2         // incidentes de sobrecarga de tráfego nas últimas 24h
   * }
   *
   * @param {string} servidorId
   * @returns {Promise<object>}
   */

  async function obterKpisRede(servidorId) {
    const kpis = {};

    // Recepção (Rx)
    const resposta = await fetch(
        `/dashboardRede/recepcao/${servidorId}`
    );

    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

    const dados = await resposta.json();

    kpis.rxMbps = dados.rxMbps;

    // Envio (Tx)
    const respostaEnvio = await fetch(
        `/dashboardRede/envio/${servidorId}`
    );

    if (!respostaEnvio.ok) throw new Error(`HTTP ${respostaEnvio.status}`);

    const dadosEnvio = await respostaEnvio.json();

    kpis.txMbps = dadosEnvio.txMbps;

    // Utilização da banda
    const respostaBanda = await fetch(
        `/dashboardRede/utilizacaoBanda/${servidorId}`
    );

    if (!respostaBanda.ok) throw new Error(`HTTP ${respostaBanda.status}`);

    const dadosBanda = await respostaBanda.json();

    kpis.utilizacaoBandaPct = dadosBanda.utilizacaoBandaPct;
    kpis.capacidadeMbps = null;

    // Alertas nas últimas 24 horas
    const respostaAlertas = await fetch(
        `/dashboardRede/alertasAtivosRede/${servidorId}`
    );

    if (!respostaAlertas.ok) throw new Error(`HTTP ${respostaAlertas.status}`);

    const dadosAlertas = await respostaAlertas.json();

    kpis.alertasAtivos24h = dadosAlertas.alertasAtivos24h;

    return kpis;
}

  /**
   * Série temporal Rx x Tx (últimos 30 minutos).
   * Os três arrays devem ter o MESMO tamanho, do mais antigo ao mais novo.
   *
   * Formato esperado:
   * {
   *   labels: ["14:31", "14:32", ...],  // eixo X (texto já formatado)
   *   rxMbps: [690, 702, ...],          // linha 1 — recepção
   *   txMbps: [370, 381, ...],          // linha 2 — envio
   *   capacidadeMbps: 1000              // define o teto do eixo Y
   * }
   *
   * @param {string} servidorId
   * @returns {Promise<object>}
   */
  async function obterTrafegoRxTx(servidorId) {

    const resposta = await fetch(
        `/dashboardRede/historicoTrafego/${servidorId}`
    );

    if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`);
    }

    return await resposta.json();
}

  /**
   * Latência medida + previsão para os próximos minutos.
   * `historicoLabels`/`historicoMs` têm o mesmo tamanho; `previsaoLabels`/`previsaoMs` também.
   * A página liga visualmente o último ponto medido ao primeiro da previsão.
   *
   * Formato esperado:
   * {
   *   historicoLabels: ["14:16", ..., "14:30"],  // medido
   *   historicoMs: [12, 13, ...],
   *   previsaoLabels: ["14:31", ..., "14:40"],   // previsto (saída do modelo)
   *   previsaoMs: [15, 16, ...]
   * }
   *
   * @param {string} servidorId
   * @returns {Promise<object>}
   */
  async function obterPrevisaoLatencia(servidorId) {

    const resposta = await fetch(
        `/dashboardRede/previsaoLatencia/${servidorId}`
    );

    if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();

    console.log("Dados da previsão de latência:", dados);

    return dados;
}

  /**
   * Ranking dos maiores picos de latência (um registro por intervalo de 1h).
   * Pode vir ordenado ou não: a renderização ordena por `latenciaMs` (maior primeiro)
   * e corta em CONFIG.tamanhoRanking.
   *
   * Formato esperado:
   * {
   *   picos: [
   *     { inicio: "2026-11-16T14:00:00", fim: "2026-11-16T15:00:00", latenciaMs: 64 },
   *     ...
   *   ]
   * }
   *
   * @param {string} servidorId
   * @returns {Promise<object>}
   */

  const MOCK_PONTOS_TRAFEGO = 30;   // 30 pontos x 1 min = 30 min
  const MOCK_PONTOS_LAT_HIST = 15;  // 15 min medidos
  const MOCK_PONTOS_LAT_PREV = 10;  // 10 min previstos
  const MOCK_CAPACIDADE_MBPS = 1000;

  // Perfil fictício de cada servidor
  const MOCK_PERFIS = {
    'pacs-01': {
      semente: 11, rxBase: 700, txBase: 380, oscilacao: 55, alertas: 2,
      latBase: 14, latOscilacao: 4, latTendencia: 0.9,
      ranking: [[1, 14, 64], [2, 10, 52], [4, 16, 41], [5, 9, 33], [6, 15, 27]] // [diasAtrás, hora, ms]
    },
    'pacs-02': {
      semente: 23, rxBase: 320, txBase: 210, oscilacao: 40, alertas: 0,
      latBase: 9, latOscilacao: 2, latTendencia: 0.2,
      ranking: [[1, 9, 38], [3, 11, 31], [4, 15, 26], [6, 8, 21], [7, 13, 18]]
    },
    'pacs-03': {
      semente: 37, rxBase: 880, txBase: 450, oscilacao: 45, alertas: 5,
      latBase: 46, latOscilacao: 12, latTendencia: 3.2,
      ranking: [[0, 16, 112], [1, 13, 96], [2, 10, 84], [4, 14, 71], [5, 9, 58]]
    }
  };

  const mockPerfil = (id) => MOCK_PERFIS[id] || MOCK_PERFIS['pacs-01'];
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  /** Gerador pseudo-aleatório determinístico (mulberry32). */
  function criarGerador(semente) {
    let s = semente >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Rótulos HH:MM de `quantidade` minutos, começando `offsetMin` minutos a partir de agora. */
  function mockRotulosMinutos(quantidade, offsetMin) {
    const agoraMin = Math.floor(Date.now() / 60000);
    return Array.from({ length: quantidade }, (_, i) =>
      new Date((agoraMin + offsetMin + i) * 60000)
        .toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
  }

  async function mockTrafegoRxTx(servidorId) {
    const perfil = mockPerfil(servidorId);
    const aleatorio = criarGerador(perfil.semente);
    const variar = (base) =>
      Math.round(limitar(base + (aleatorio() * 2 - 1) * perfil.oscilacao, 0, MOCK_CAPACIDADE_MBPS));

    const rxMbps = [];
    const txMbps = [];
    for (let i = 0; i < MOCK_PONTOS_TRAFEGO; i++) {
      rxMbps.push(variar(perfil.rxBase));
      txMbps.push(variar(perfil.txBase));
    }

    return {
      // termina no minuto atual: offset = -(N - 1)
      labels: mockRotulosMinutos(MOCK_PONTOS_TRAFEGO, -(MOCK_PONTOS_TRAFEGO - 1)),
      rxMbps,
      txMbps,
      capacidadeMbps: MOCK_CAPACIDADE_MBPS
    };
  }

  // 1) O MOCK (o seu original, sem nada dentro dele)
async function mockPrevisaoLatencia(servidorId) {
  const perfil = mockPerfil(servidorId);
  const aleatorio = criarGerador(perfil.semente + 100);

  const historicoMs = Array.from({ length: MOCK_PONTOS_LAT_HIST }, () =>
    Math.round(Math.max(1, perfil.latBase + (aleatorio() * 2 - 1) * perfil.latOscilacao)));

  // Previsão fictícia: continua a partir do último valor medido com a tendência do perfil
  const ultimo = historicoMs[historicoMs.length - 1];
  const previsaoMs = Array.from({ length: MOCK_PONTOS_LAT_PREV }, (_, i) =>
    Math.round(Math.max(1, ultimo + perfil.latTendencia * (i + 1) + (aleatorio() * 2 - 1))));

  return {
    historicoLabels: mockRotulosMinutos(MOCK_PONTOS_LAT_HIST, -(MOCK_PONTOS_LAT_HIST - 1)),
    historicoMs,
    previsaoLabels: mockRotulosMinutos(MOCK_PONTOS_LAT_PREV, 1),
    previsaoMs
  };
}

  async function obterRankingPicosLatencia(servidorId) {

    const resposta = await fetch(
        `/dashboardRede/rankingLatencia/${servidorId}`
    );

    if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();

    console.log("Dados do ranking:", dados);

    return dados;
}

  /* ========================================================================
   * 5. RENDERIZAÇÃO (independe da origem dos dados)
   * ====================================================================== */

  let graficoTrafego = null;
  let graficoLatencia = null;
  let totalPontosMedidos = 0; // usado pelo tooltip do gráfico de previsão

  /* ---------- Utilitários de DOM ---------- */

  /** Cria um elemento com classe e texto. Usa textContent (seguro contra XSS com dados da API). */
  function criarElemento(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function definirTexto(id, texto) {
    const el = document.getElementById(id);
    if (el) el.textContent = texto;
  }

  function definirBadge(id, texto, badgeClass) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = texto;
    el.className = badgeClass;
  }

  function mostrarErro(mensagem) {
    const caixa = document.getElementById('rede-feedback');
    if (!caixa) return;
    caixa.textContent = mensagem;
    caixa.style.display = mensagem ? 'flex' : 'none';
  }

  const formatarMbps = (v) => `${Number(v).toLocaleString('pt-BR')} Mbps`;

  /* ---------- Padrões visuais do Chart.js (identidade MagnaSync) ---------- */

  function configurarPadroesChart() {
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = '#8a9dbf';
  }

  const COR_RX = '#1A4A87';
  const COR_TX = '#6366f1';

  const TOOLTIP_PADRAO = {
    backgroundColor: '#0B192C',
    titleColor: '#ffffff',
    bodyColor: '#e2e8f0',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    padding: 10,
    boxPadding: 4,
    usePointStyle: true,
    cornerRadius: 6,
    titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 13, weight: '700' },
    bodyFont: { family: "'Inter', sans-serif", size: 12 }
  };

  const LEGENDA_PADRAO = {
    position: 'top',
    align: 'end',
    labels: {
      usePointStyle: true,
      pointStyle: 'circle',
      boxWidth: 8,
      boxHeight: 8,
      padding: 10,
      color: '#273E63',
      font: { family: "'Inter', sans-serif", size: 12.5, weight: '600' }
    }
  };

  const GRADE_Y = { color: 'rgba(39, 62, 99, 0.08)' };
  const TICKS = { color: '#8a9dbf', font: { family: "'Inter', sans-serif", size: 11 } };
  const TICKS_X = { ...TICKS, maxTicksLimit: 8, maxRotation: 0 }; // evita rótulos apertados

  /** Degradê sob a linha; calculado a partir da área do gráfico para acompanhar o redimensionamento. */
  function degrade(corRgb) {
    return (contexto) => {
      const { chart } = contexto;
      const { ctx, chartArea } = chart;
      if (!chartArea) return 'transparent'; // primeira passada, antes do layout
      const g = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      g.addColorStop(0, `rgba(${corRgb}, 0.28)`);
      g.addColorStop(1, `rgba(${corRgb}, 0)`);
      return g;
    };
  }

  const estiloLinha = (cor) => ({
    borderColor: cor,
    tension: 0.38,
    borderWidth: 2.5,
    pointBackgroundColor: cor,
    pointBorderColor: '#ffffff',
    pointBorderWidth: 2,
    pointRadius: 2.5,
    pointHoverRadius: 6
  });

  /* ---------- Criação dos gráficos (uma única vez) ---------- */

  /** Gráfico 1 — Linhas duplas: Rx x Tx (Mbps). */
  function criarGraficoTrafego() {
    const canvas = document.getElementById('chartTrafegoRxTx');
    if (!canvas) return;

    graficoTrafego = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Recepção (Rx)',
            data: [],
            ...estiloLinha(COR_RX),
            backgroundColor: degrade('26, 74, 135'),
            fill: true
          },
          {
            label: 'Envio (Tx)',
            data: [],
            ...estiloLinha(COR_TX),
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: LEGENDA_PADRAO,
          tooltip: {
            ...TOOLTIP_PADRAO,
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${formatarMbps(c.parsed.y)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: TICKS_X },
          y: {
            beginAtZero: true,
            grid: GRADE_Y,
            ticks: TICKS,
            title: { display: true, text: 'Mbps', color: '#8a9dbf', font: { size: 11 } }
          }
        }
      }
    });
  }

  /** Gráfico 2 — Latência medida (linha cheia) + previsão (tracejada). */
  function criarGraficoLatencia() {
    const canvas = document.getElementById('chartPrevisaoLatencia');
    if (!canvas) return;

    graficoLatencia = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: [],
        datasets: [
    {
        label: 'Latência medida',
        data: [],
        ...estiloLinha(COR_RX),
        backgroundColor: degrade('26, 74, 135'),
        fill: true
    },
    {
        label: 'Previsão',
        data: [],
        ...estiloLinha(COR_TX),
        borderDash: [6, 4],
        fill: false
    },
    {
        label: `Atenção (${CONFIG.latenciaAtencaoMs} ms)`,
        data: [],
        borderColor: '#F59E0B',
        backgroundColor: '#F59E0B',
        borderWidth: 1.5,
        borderDash: [5, 5],
        pointRadius: 0,
        pointHoverRadius: 0,
        tension: 0,
        fill: false
    },
    {
        label: `Crítico (${CONFIG.latenciaCriticoMs} ms)`,
        data: [],
        borderColor: '#DC2626',
        backgroundColor: '#DC2626',
        borderWidth: 1.5,
        borderDash: [5, 5],
        pointRadius: 0,
        pointHoverRadius: 0,
        tension: 0,
        fill: false
    }
]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: LEGENDA_PADRAO,
          tooltip: {
    ...TOOLTIP_PADRAO,

    filter: (item) => {

        // Oculta as linhas de referência do tooltip
        if (item.datasetIndex >= 2) return false;

        // Evita duplicar o último ponto medido
        if (
            item.datasetIndex === 1 &&
            item.dataIndex === totalPontosMedidos - 1
        ) {
            return false;
        }

        return true;
    },

    callbacks: {

        label: (c) => {

            const valor = c.parsed.y;

            const status = classificarLatencia(valor);

            return ` ${c.dataset.label}: ${valor} ms - ${status.texto}`;
        }
    }
} 
        },
        scales: {
          x: { grid: { display: false }, ticks: TICKS_X },
          y: {
            beginAtZero: true,
            grid: GRADE_Y,
            ticks: { ...TICKS, callback: (v) => `${v} ms` }
          }
        }
      }
    });
  }

  /* ---------- Atualização dos componentes com os dados recebidos ---------- */

  /** @param {object} d Resultado de obterKpisRede() */
  function renderizarKpis(d) {

    // Recepção
    definirTexto(
        'kpi-rx',
        d.rxMbps == null ? '--' : formatarMbps(d.rxMbps)
    );

    // Envio
    definirTexto(
        'kpi-tx',
        d.txMbps == null ? '--' : formatarMbps(d.txMbps)
    );

    // Utilização da banda
    if (d.utilizacaoBandaPct == null) {

        definirTexto('kpi-banda', '--');

        definirBadge(
            'kpi-banda-badge',
            'Sem dados',
            'kpi-badge'
        );

    } else {

        const banda = classificarBanda(d.utilizacaoBandaPct);

        definirTexto(
            'kpi-banda',
            `${d.utilizacaoBandaPct}%`
        );

        definirBadge(
            'kpi-banda-badge',
            banda.texto,
            banda.badgeClass
        );
    }

    // Capacidade do link
    const cardBanda = document.getElementById('kpi-banda')
        ?.closest('.kpi-card');

    if (cardBanda) {
        cardBanda.title = d.capacidadeMbps
            ? `${d.utilizacaoBandaPct}% de ${formatarMbps(d.capacidadeMbps)}`
            : '';
    }

    // Alertas
    definirTexto(
        'kpi-alertas',
        String(d.alertasAtivos24h)
    );

    if (d.alertasAtivos24h > 0) {

        definirBadge(
            'kpi-alertas-badge',
            'Relatados',
            'kpi-badge warn'
        );

    } else {

        definirBadge(
            'kpi-alertas-badge',
            'Nenhum',
            'kpi-badge up'
        );
    }
}

  /** @param {object} d Resultado de obterTrafegoRxTx() */
  function renderizarTrafego(d) {

    console.log("Renderizando gráfico:", d);
    console.log("Instância Chart.js:", graficoTrafego);

    if (!graficoTrafego) {
        console.warn("Gráfico de tráfego não inicializado");
        return;
    }

    graficoTrafego.data.labels = d.labels;

    graficoTrafego.data.datasets[0].data = d.rxMbps;

    graficoTrafego.data.datasets[1].data = d.txMbps;

    delete graficoTrafego.options.scales.y.suggestedMax;

    graficoTrafego.update();

    console.log("Gráfico atualizado com sucesso");
}

  /** @param {object} d Resultado de obterPrevisaoLatencia() */
  function renderizarLatencia(d) {

    if (!graficoLatencia) return;

    totalPontosMedidos = d.historicoMs.length;

    if (totalPontosMedidos === 0) {

        graficoLatencia.data.labels = [];

        graficoLatencia.data.datasets.forEach(dataset => {
            dataset.data = [];
        });

        graficoLatencia.update();

        return;
    }

    const vazioMedido =
        new Array(d.previsaoMs.length).fill(null);

    const vazioPrevisto =
        new Array(Math.max(0, totalPontosMedidos - 1)).fill(null);

    const ultimoMedido =
        d.historicoMs[totalPontosMedidos - 1];

    // Horários do gráfico
    graficoLatencia.data.labels = [
        ...d.historicoLabels,
        ...d.previsaoLabels
    ];

    // Dataset 0 - Latência medida
    graficoLatencia.data.datasets[0].data = [
        ...d.historicoMs,
        ...vazioMedido
    ];

    // Dataset 1 - Previsão
    graficoLatencia.data.datasets[1].data = [
        ...vazioPrevisto,
        ultimoMedido,
        ...d.previsaoMs
    ];

    // Quantidade total de pontos
    const totalPontos = graficoLatencia.data.labels.length;

    // Dataset 2 - Limite de atenção
    graficoLatencia.data.datasets[2].data =
        new Array(totalPontos).fill(CONFIG.latenciaAtencaoMs);

    // Dataset 3 - Limite crítico
    graficoLatencia.data.datasets[3].data =
        new Array(totalPontos).fill(CONFIG.latenciaCriticoMs);

    graficoLatencia.update();
}

  /** "2026-11-16T14:00:00" -> "16/11/2026" */
  const formatarData = (iso) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  /** "2026-11-16T14:00:00" -> "14h" */
  const formatarHora = (iso) => `${new Date(iso).getHours()}h`;

  /** @param {object} d Resultado de obterRankingPicosLatencia() */
  function renderizarRanking(d) {
    const lista = document.getElementById('ranking-rede-lista');
    if (!lista) return;
    lista.replaceChildren();

    const picos = [...d.picos]
      .sort((a, b) => b.latenciaMs - a.latenciaMs)
      .slice(0, CONFIG.tamanhoRanking);

    if (picos.length === 0) {
      const vazio = criarElemento('li', 'empty-state');
      vazio.appendChild(criarElemento('p', '', 'Nenhum pico registrado no período.'));
      lista.appendChild(vazio);
      return;
    }

    picos.forEach((pico, indice) => {
      const status = classificarLatencia(pico.latenciaMs);

      const item = criarElemento('li', 'ranking-item');
      item.appendChild(criarElemento('span', 'ranking-pos', String(indice + 1)));

      const quando = criarElemento('div', 'ranking-when');
      quando.appendChild(criarElemento('strong', '', formatarData(pico.inicio)));
      quando.appendChild(criarElemento('small', '', `${formatarHora(pico.inicio)} – ${formatarHora(pico.fim)}`));
      item.appendChild(quando);

      const valor = criarElemento('div', 'ranking-value');
      valor.appendChild(criarElemento('strong', '', `${pico.latenciaMs} ms`));
      valor.appendChild(criarElemento('span', status.badgeClass, status.texto));
      item.appendChild(valor);

      lista.appendChild(item);
    });
  }

  /* ========================================================================
   * 6. INICIALIZAÇÃO
   * ====================================================================== */

  // Evita que uma resposta antiga sobrescreva a de uma troca de servidor mais recente
  let ultimaRequisicao = 0;

  /** Busca todos os dados do servidor e atualiza a tela. */
async function carregarPainel(servidorId) {

    const requisicao = ++ultimaRequisicao;

    mostrarErro('');

    // KPIs
    try {
        const kpis = await obterKpisRede(servidorId);

        if (requisicao !== ultimaRequisicao) return;

        renderizarKpis(kpis);

    } catch (erro) {
        console.error("Erro nas KPIs:", erro);
    }

    // Histórico de tráfego
    try {
        console.log("Iniciando carregamento do gráfico");

        const trafego = await obterTrafegoRxTx(servidorId);

        console.log("Dados do tráfego:", trafego);

        if (requisicao !== ultimaRequisicao) return;

        renderizarTrafego(trafego);

    } catch (erro) {
        console.error("Erro no gráfico:", erro);
    }

    // Carregamento da previsão de latência
try {

    const latencia = await obterPrevisaoLatencia(servidorId);

    if (requisicao !== ultimaRequisicao) return;

    console.log("Previsão recebida:", latencia);

    renderizarLatencia(latencia);

} catch (erro) {

    console.error("Erro ao carregar previsão:", erro);

    if (requisicao === ultimaRequisicao) {
        mostrarErro(
            'Não foi possível carregar a previsão de latência.'
        );
    }
}

try {

    const ranking = await obterRankingPicosLatencia(servidorId);

    if (requisicao !== ultimaRequisicao) return;

    console.log("Ranking recebido:", ranking);

    renderizarRanking(ranking);

} catch (erro) {

    console.error("Erro ao carregar ranking:", erro);
}
}

  /** Nome e cargo do usuário logado (mesma fonte usada no dashboard.js). */
  function atualizarPerfilSidebar() {
    const nome = sessionStorage.getItem('NOME_USUARIO') || sessionStorage.NOME_USUARIO || 'Visitante';
    const cargo = sessionStorage.getItem('CARGO_USUARIO') || sessionStorage.CARGO_USUARIO || 'TI Hospitalar';

    definirTexto('sidebar-user-name', nome);
    definirTexto('sidebar-user-role', cargo);

    const partes = nome.trim().split(' ');
    const iniciais = partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '');
    definirTexto('sidebar-user-avatar', iniciais.toUpperCase());
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (typeof Chart === 'undefined') {
      mostrarErro('Não foi possível carregar a biblioteca de gráficos (Chart.js). Verifique sua conexão.');
      return;
    }

    configurarPadroesChart();
    criarGraficoTrafego();
    criarGraficoLatencia();
    atualizarPerfilSidebar();

    // Troca de servidor: atualiza o título da topbar e recarrega todos os dados
    const seletor = document.getElementById('unit-selector');
    let possuiServidores = true;

    if (seletor) {
      try {
        const queryHospital = sessionStorage.ID_HOSPITAL
          ? `?hospitalId=${encodeURIComponent(sessionStorage.ID_HOSPITAL)}`
          : '';
        const respServidores = await fetch(`/visaoGeral/servidores${queryHospital}`, { cache: 'no-store' });
        if (!respServidores.ok) throw new Error(`HTTP ${respServidores.status}`);
        const lista = await respServidores.json();
        seletor.replaceChildren();

        if (!Array.isArray(lista) || lista.length === 0) {
          seletor.add(new Option('Nenhum servidor cadastrado', ''));
          definirTexto('unit-title', 'Nenhum servidor cadastrado');
          possuiServidores = false;
        } else {
          for (const srv of lista) {
            seletor.add(new Option(srv.nome, String(srv.id)));
          }
          const temInicial = lista.some((srv) => String(srv.id) === String(CONFIG.servidorInicial));
          seletor.value = temInicial ? String(CONFIG.servidorInicial) : String(lista[0].id);
          definirTexto('unit-title', seletor.options[seletor.selectedIndex].text);
        }
      } catch (erro) {
        console.error('Erro ao carregar servidores:', erro);
        seletor.replaceChildren(new Option('Erro ao carregar servidores', ''));
        definirTexto('unit-title', 'Erro ao carregar servidores');
        possuiServidores = false;
      }

      seletor.addEventListener('change', () => {
        if (!seletor.value) return;
        definirTexto('unit-title', seletor.options[seletor.selectedIndex].text);
        carregarPainel(seletor.value);
      });
    }

    if (!possuiServidores) return;

    const servidorAtual = () => (seletor && seletor.value ? seletor.value : CONFIG.servidorInicial);

    carregarPainel(servidorAtual());

    if (CONFIG.intervaloAtualizacaoMs > 0) {

    setInterval(() => {

        carregarPainel(servidorAtual());

        console.log(
            "Dashboard atualizada às:",
            new Date().toLocaleTimeString("pt-BR")
        );

    }, CONFIG.intervaloAtualizacaoMs);

}
  });
})();

// Modal e integração com o serviço Python de relatórios.
document.addEventListener('DOMContentLoaded', () => {
  const gerar = document.getElementById('btn-gerar-relatorio');
  const modal = document.getElementById('modal-relatorio-rede');
  const cancelar = document.getElementById('btn-cancelar-relatorio');
  const confirmar = document.getElementById('btn-confirmar-relatorio');
  const descricao = document.getElementById('relatorio-descricao');
  const status = document.getElementById('relatorio-status');
  const seletor = document.getElementById('unit-selector');
  if (![gerar, modal, cancelar, confirmar, descricao, status, seletor].every(Boolean)) {
    console.error('Elementos do modal de relatório não encontrados.');
    return;
  }
  let idEquipamento = null;
  let processando = false;
  gerar.addEventListener('click', () => {
    if (processando) return;
    idEquipamento = Number(seletor.value);
    if (!Number.isInteger(idEquipamento) || idEquipamento <= 0) {
      alert('Selecione um equipamento válido.');
      return;
    }
    descricao.textContent = `O relatório de ${seletor.options[seletor.selectedIndex].text} será gerado em PDF e enviado automaticamente ao Slack.`;
    status.textContent = '';
    status.className = '';
    modal.showModal();
  });
  cancelar.addEventListener('click', () => {
    if (!processando) modal.close();
});

modal.addEventListener('close', () => {

    processando = false;

    confirmar.disabled = false;
    cancelar.disabled = false;

    confirmar.textContent = 'Confirmar';
    cancelar.textContent = 'Cancelar';

    status.textContent = '';
    status.className = '';

});
  modal.addEventListener('cancel', evento => {
    if (processando) evento.preventDefault();
  });
  confirmar.addEventListener('click', async () => {
    if (processando) return;
    processando = true;
    confirmar.disabled = cancelar.disabled = true;
    confirmar.textContent = 'Gerando...';
    status.className = '';
    status.textContent = 'Gerando relatório e enviando ao Slack...';
    try {
      const resposta = await fetch('/dashboardRede/gerarRelatorio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_equipamento: idEquipamento })
      });
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso) {
        throw new Error(dados.mensagem || dados.erro || `Erro na geração (${resposta.status}).`);
      }
      status.className = 'sucesso';
      status.textContent = 'Relatório enviado com sucesso!';
      confirmar.textContent = 'Enviado!';

      processando = false;
      cancelar.disabled = false;
      cancelar.textContent = 'Fechar';
    } catch (erro) {
      console.error('Erro no relatório:', erro);
      status.className = 'erro';
      status.textContent = erro.message === 'Failed to fetch' ? '"Não foi possível conectar ao servidor de relatórios."' : erro.message;
      processando = false;
      confirmar.disabled = cancelar.disabled = false;
      confirmar.textContent = 'Confirmar';
    }
  });
});