/**
 * MagnaSync — Telemetry Dashboard Interactive Scripts & Chart.js Integration
 */

document.addEventListener('DOMContentLoaded', () => {
  // Regras oficiais de classificação de métricas (Fonte: GE HealthCare / Documentação MagnaSync)
  function classificarDisco(pct) {
    if (pct >= 95) return { nivel: 3, texto: 'Bloqueio', badgeClass: 'kpi-badge block', dotClass: 'status-dot darkred' };
    if (pct >= 90) return { nivel: 2, texto: 'Crítico', badgeClass: 'kpi-badge critical', dotClass: 'status-dot crimson' };
    if (pct >= 80) return { nivel: 1, texto: 'Atenção', badgeClass: 'kpi-badge warn', dotClass: 'status-dot amber' };
    return { nivel: 0, texto: 'Seguro', badgeClass: 'kpi-badge up', dotClass: 'status-dot emerald' };
  }

  function classificarRam(pct) {
    if (pct >= 90) return { nivel: 3, texto: 'Bloqueio', badgeClass: 'kpi-badge block', dotClass: 'status-dot darkred' };
    if (pct >= 85) return { nivel: 2, texto: 'Crítico', badgeClass: 'kpi-badge critical', dotClass: 'status-dot crimson' };
    if (pct >= 75) return { nivel: 1, texto: 'Atenção', badgeClass: 'kpi-badge warn', dotClass: 'status-dot amber' };
    return { nivel: 0, texto: 'Seguro', badgeClass: 'kpi-badge up', dotClass: 'status-dot emerald' };
  }

  function classificarCpu(pct) {
    if (pct >= 98) return { nivel: 3, texto: 'Bloqueio', badgeClass: 'kpi-badge block', dotClass: 'status-dot darkred' };
    if (pct >= 90) return { nivel: 2, texto: 'Crítico', badgeClass: 'kpi-badge critical', dotClass: 'status-dot crimson' };
    if (pct >= 80) return { nivel: 1, texto: 'Atenção', badgeClass: 'kpi-badge warn', dotClass: 'status-dot amber' };
    return { nivel: 0, texto: 'Seguro', badgeClass: 'kpi-badge up', dotClass: 'status-dot emerald' };
  }

  function classificarRede(latenciaMs, perdaPct, indisponivel) {
    if (indisponivel) return { nivel: 3, texto: 'Indisponível', badgeClass: 'kpi-badge block', dotClass: 'status-dot darkred' };
    if (perdaPct > 0 || latenciaMs >= 80) return { nivel: 2, texto: 'Crítico', badgeClass: 'kpi-badge critical', dotClass: 'status-dot crimson' };
    if (latenciaMs > 25) return { nivel: 1, texto: 'Atenção', badgeClass: 'kpi-badge warn', dotClass: 'status-dot amber' };
    return { nivel: 0, texto: 'Estável', badgeClass: 'kpi-badge up', dotClass: 'status-dot emerald' };
  }

  const INTERVALO_MS = 5000;
  const servidoresPacsData = {'pacs-01': {labels: [], cpu: [], ram: [], disco: []}};
  const historico = {};
  const ultimoHorario = {};
  function formatarHora(date) { return date.toLocaleTimeString('pt-BR'); }
  function obterUltimaDataHora(...respostas) {
    let maisRecente = null;
    let maiorMs = -Infinity;
    for (const dados of respostas) {
      const dataHora = dados?.[0]?.data_hora;
      if (!dataHora) continue;
      const ms = new Date(dataHora).getTime();
      if (Number.isFinite(ms) && ms > maiorMs) {
        maiorMs = ms;
        maisRecente = dataHora;
      }
    }
    return maisRecente;
  }

  // Inicialização do Gráfico de Performance (Chart.js)
  const canvas = document.getElementById('chartPerformance');
  let performanceChart = null;

  if (canvas && typeof Chart !== 'undefined') {
    const ctx = canvas.getContext('2d');

    const gradientCPU = ctx.createLinearGradient(0, 0, 0, 260);
    gradientCPU.addColorStop(0, 'rgba(26, 74, 135, 0.35)');
    gradientCPU.addColorStop(1, 'rgba(26, 74, 135, 0.0)');

    const gradientRAM = ctx.createLinearGradient(0, 0, 0, 260);
    gradientRAM.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
    gradientRAM.addColorStop(1, 'rgba(245, 158, 11, 0.0)');

    const gradientDisco = ctx.createLinearGradient(0, 0, 0, 260);
    gradientDisco.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
    gradientDisco.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    const initialData = servidoresPacsData['pacs-01'];

    performanceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: initialData.labels,
        datasets: [
          {
            label: 'Uso de CPU (%)',
            data: initialData.cpu,
            borderColor: '#1A4A87',
            backgroundColor: gradientCPU,
            fill: true,
            tension: 0.38,
            borderWidth: 2.5,
            pointBackgroundColor: '#1A4A87',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: '#1A4A87',
            pointHoverBorderColor: '#ffffff',
            pointHoverBorderWidth: 2
          },
          {
            label: 'Uso de Memória RAM (%)',
            data: initialData.ram,
            borderColor: '#f59e0b',
            backgroundColor: gradientRAM,
            fill: true,
            tension: 0.38,
            borderWidth: 2.5,
            pointBackgroundColor: '#f59e0b',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: '#f59e0b',
            pointHoverBorderColor: '#ffffff',
            pointHoverBorderWidth: 2
          },
          {
            label: 'Uso de Disco (%)',
            data: initialData.disco,
            borderColor: '#10b981',
            backgroundColor: gradientDisco,
            fill: true,
            tension: 0.38,
            borderWidth: 2.5,
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: '#10b981',
            pointHoverBorderColor: '#ffffff',
            pointHoverBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              padding: 10,
              color: '#273E63',
              font: {
                family: "'Inter', sans-serif",
                size: 12.5,
                weight: '600'
              }
            }
          },
          tooltip: {
            backgroundColor: '#0B192C',
            titleColor: '#ffffff',
            bodyColor: '#e2e8f0',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 1,
            padding: 10,
            boxPadding: 4,
            usePointStyle: true,
            cornerRadius: 6,
            titleFont: {
              family: "'Plus Jakarta Sans', sans-serif",
              size: 13,
              weight: '700'
            },
            bodyFont: {
              family: "'Inter', sans-serif",
              size: 12
            },
            callbacks: {
              label: function (context) {
                return ` ${context.dataset.label}: ${context.parsed.y}%`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false,
              drawBorder: false
            },
            ticks: {
              color: '#8a9dbf',
              font: {
                family: "'Inter', sans-serif",
                size: 11
              }
            }
          },
          y: {
            min: 0,
            max: 100,
            grid: {
              color: 'rgba(39, 62, 99, 0.08)',
              drawBorder: false
            },
            ticks: {
              stepSize: 20,
              color: '#8a9dbf',
              font: {
                family: "'Inter', sans-serif",
                size: 11
              },
              callback: function (value) {
                return value + '%';
              }
            }
          }
        }
      }
    });
  }

  // Gráfico Donut de Alertas Enviados (Chart.js)
  const donutCanvas = document.getElementById('chartAlertasDonut');
  let donutChart = null;
  if (donutCanvas && typeof Chart !== 'undefined') {
    donutChart = new Chart(donutCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: ['Processador', 'Memória RAM', 'Disco', 'Rede'],
        datasets: [{
          data: [0, 0, 0, 0],
          backgroundColor: ['#1A4A87', '#f59e0b', '#10b981', '#dc2626'],
          borderColor: '#ffffff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: { legend: { display: false } }
      }
    });
  }

  function renderDonutAlertas(lista) {
    const totais = { Processador: 0, Ram: 0, Disco: 0, Rede: 0 };
    if (Array.isArray(lista)) {
      for (const item of lista) {
        const comp = String(item.componente || '').trim().toLowerCase();
        const qtd = Number(item.qtd || 0);
        if (comp === 'processador') totais.Processador += qtd;
        else if (comp === 'ram') totais.Ram += qtd;
        else if (comp === 'disco') totais.Disco += qtd;
        else if (comp.startsWith('rede')) totais.Rede += qtd;
      }
    }

    const itensDonut = [
      { label: 'Processador', valor: totais.Processador, cor: '#1A4A87' },
      { label: 'Memória RAM', valor: totais.Ram, cor: '#f59e0b' },
      { label: 'Disco', valor: totais.Disco, cor: '#10b981' },
      { label: 'Rede', valor: totais.Rede, cor: '#dc2626' }
    ];

    const donutLegend = document.getElementById('donut-legend');
    if (donutLegend) {
      donutLegend.innerHTML = itensDonut
        .map(item => `<li><span><i style="background:${item.cor}"></i>${item.label}</span><b>${item.valor}</b></li>`)
        .join('');
    }

    if (donutChart) {
      donutChart.data.datasets[0].data = itensDonut.map(i => i.valor);
      donutChart.update('none');
    }
  }

  const unitSelector = document.getElementById('unit-selector');
  let requisicao = 0;
  let ocupado = false;
  function texto(id, valor) {
    const el = document.getElementById(id);
    if (el) el.textContent = valor;
  }
  function classe(id, valor) {
    const el = document.getElementById(id);
    if (el) el.className = valor;
  }
  const semDados = {texto: 'Sem dados', nivel: -1, badgeClass: 'kpi-badge normal', dotClass: 'status-dot'};
  async function buscar(rota, id) {
    try {
      const resposta = await fetch(`/visaoGeral/${rota}/${id}`);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const dados = await resposta.json();
      if (!Array.isArray(dados)) throw new Error('Resposta inesperada');
      return dados;
    } catch (erro) {
      console.error(`Erro em ${rota}:`, erro);
      return null;
    }
  }
  function valor(dados) {
    const v = dados?.[0]?.valor;
    return v != null && Number.isFinite(Number(v)) ? Number(v) : null;
  }
  function percentual(v) { return v === null ? '--' : `${v.toFixed(1)}%`; }
  function renderMetrica(nome, v, classificar) {
    const status = v === null ? semDados : classificar(v);
    texto(`kpi-${nome}-val`, percentual(v));
    texto(`kpi-${nome}-badge`, status.texto);
    classe(`kpi-${nome}-badge`, status.badgeClass);
    return status;
  }

  async function carregarServidores() {
    if (!unitSelector) return false;
    try {
      const queryHospital = sessionStorage.ID_HOSPITAL
        ? `?hospitalId=${encodeURIComponent(sessionStorage.ID_HOSPITAL)}`
        : '';
      const resposta = await fetch(`/visaoGeral/servidores${queryHospital}`);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const lista = await resposta.json();
      unitSelector.replaceChildren();

      if (!Array.isArray(lista) || lista.length === 0) {
        unitSelector.add(new Option('Nenhum servidor cadastrado', ''));
        const titulo = document.querySelector('.unit-badge strong');
        if (titulo) titulo.textContent = 'Nenhum servidor cadastrado';
        return false;
      }

      for (const srv of lista) {
        unitSelector.add(new Option(srv.nome, String(srv.id)));
      }
      return true;
    } catch (erro) {
      console.error('Erro ao carregar servidores:', erro);
      unitSelector.replaceChildren(new Option('Erro ao carregar servidores', ''));
      return false;
    }
  }

  async function sincronizarServidorInicial() {
    if (!unitSelector || !unitSelector.value) return;
    const selecionado = unitSelector.value;
    const id = Number(selecionado.replace('pacs-', ''));
    const token = ++requisicao;
    if (!Number.isSafeInteger(id) || id <= 0) return;
    ocupado = true;
    const titulo = document.querySelector('.unit-badge strong');
    if (titulo && unitSelector.selectedIndex >= 0) {
      titulo.textContent = unitSelector.options[unitSelector.selectedIndex].text;
    }
    try {
      const [incidentes, alertas, cpuDados, ramDados, discoDados, redeDados, alertasComp] = await Promise.all(
        ['ultimoIncidente', 'qtdAlertas', 'usoCpu', 'usoRam', 'usoDisco', 'trafegoRede', 'alertasPorComponente'].map(rota => buscar(rota, id))
      );
      if (token !== requisicao) return;
      const incidente = incidentes?.[0];
      texto('kpi-ultimo-incidente', incidente ? new Date(incidente.data_hora).toLocaleDateString('pt-BR') : incidentes ? 'Sem incidentes' : '--');
      texto('kpi-incidente-componente', incidente?.componente ?? '--');
      const total = alertas?.[0]?.Total_Alertas ?? '--';
      texto('live-timer', total);
      texto('donut-total', total);
      renderDonutAlertas(alertasComp);
      const cpu = valor(cpuDados), ram = valor(ramDados), disco = valor(discoDados), rede = valor(redeDados);
      renderMetrica('cpu', cpu, classificarCpu);
      renderMetrica('ram', ram, classificarRam);
      renderMetrica('disco', disco, classificarDisco);
      texto('kpi-rede-val', rede === null ? '--' : `${rede.toFixed(2)} MB/s`);
      texto('kpi-rede-badge', rede === null ? 'Sem dados' : 'Download');
      classe('kpi-rede-badge', 'kpi-badge normal');
      const pontos = historico[id] ||= {labels: [], cpu: [], ram: [], disco: []};
      const ultimaDataHora = obterUltimaDataHora(cpuDados, ramDados, discoDados);
      if (ultimaDataHora !== null && ultimoHorario[id] !== ultimaDataHora) {
        pontos.labels.push(formatarHora(new Date(ultimaDataHora)));
        pontos.cpu.push(cpu); pontos.ram.push(ram); pontos.disco.push(disco);
        for (const lista of Object.values(pontos)) if (lista.length > 12) lista.shift();
        ultimoHorario[id] = ultimaDataHora;
      }
      if (performanceChart) {
        performanceChart.data.labels = pontos.labels;
        [pontos.cpu, pontos.ram, pontos.disco].forEach((lista, i) => performanceChart.data.datasets[i].data = lista);
        performanceChart.update('none');
      }
    } finally { if (token === requisicao) ocupado = false; }
  }

  if (unitSelector) unitSelector.addEventListener('change', sincronizarServidorInicial);

  // Perfil do usuário autenticado no rodapé da barra lateral
  function atualizarPerfilSidebar() {
    const nomeUsuarioSessao = sessionStorage.getItem('NOME_USUARIO') || sessionStorage.NOME_USUARIO || 'Visitante';
    const cargoUsuarioSessao = sessionStorage.getItem('CARGO_USUARIO') || sessionStorage.CARGO_USUARIO || 'TI Hospitalar';

    const elUserName = document.getElementById('sidebar-user-name');
    const elUserRole = document.getElementById('sidebar-user-role');
    const elUserAvatar = document.getElementById('sidebar-user-avatar');

    if (elUserName) elUserName.textContent = nomeUsuarioSessao;
    if (elUserRole) elUserRole.textContent = cargoUsuarioSessao;
    if (elUserAvatar) {
      const partes = nomeUsuarioSessao.trim().split(' ');
      elUserAvatar.textContent = (
        partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')
      ).toUpperCase();
    }
  }

  atualizarPerfilSidebar();
  document.addEventListener('DOMContentLoaded', atualizarPerfilSidebar);
  sincronizarServidorInicial();

  setInterval(() => { if (!ocupado) sincronizarServidorInicial(); }, INTERVALO_MS);
  (async () => {
    if (await carregarServidores()) {
      await sincronizarServidorInicial();
      setInterval(() => { if (!ocupado) sincronizarServidorInicial(); }, INTERVALO_MS);
    }
  })();

  // =========================================================================
  // NAVEGAÇÃO ENTRE VISÕES DO DASHBOARD (#overview, #cadastro, #relatorio, #suporte)
  // =========================================================================
  const views = {
    overview: document.getElementById('view-overview'),
    cadastro: document.getElementById('view-cadastro'),
    relatorio: document.getElementById('view-relatorio'),
    suporte: document.getElementById('view-suporte')
  };

  const navLinks = document.querySelectorAll('.sidebar-nav .nav-link');

  window.switchView = function (targetView) {
    if (!views[targetView]) {
      targetView = 'overview';
    }

    Object.keys(views).forEach((key) => {
      if (views[key]) {
        views[key].style.display = key === targetView ? 'flex' : 'none';
      }
    });

    const btnRelatorioVisao = document.getElementById('btn-relatorio-visao');
    if (btnRelatorioVisao) {
      btnRelatorioVisao.style.display = targetView === 'cadastro' ? 'none' : '';
    }

    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href === `#${targetView}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    if (targetView === 'cadastro' && typeof listarFuncionarios === 'function') {
      listarFuncionarios();
    }
  };

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const viewName = href.substring(1);
        window.location.hash = viewName;
        window.switchView(viewName);
      }
    });
  });

  function handleUrlHash() {
    const rawHash = (window.location.hash || '').replace('#', '').trim();
    if (rawHash && views[rawHash]) {
      window.switchView(rawHash);
    } else {
      window.switchView('overview');
    }
  }

  window.addEventListener('hashchange', handleUrlHash);
  handleUrlHash();
});


// Solicitação de relatório de Visão Geral
 document.addEventListener('DOMContentLoaded', function () {
    const seletor = document.getElementById('unit-selector');
    const botao = document.getElementById('btn-relatorio-visao');
    const modal = document.getElementById('modal-relatorio-visao');
    const confirmar = document.getElementById('confirmar-relatorio-visao');
    const cancelar = document.getElementById('cancelar-relatorio-visao');
    const mensagem = document.getElementById('relatorio-visao-status');
    const erroModal = document.getElementById('relatorio-visao-erro');
    if (!seletor || !botao || !modal) return;
    let idEquipamento = null;
    let enviando = false;

    botao.addEventListener('click', function () {
        idEquipamento = Number(seletor.value.replace('pacs-', ''));
        if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
            mensagem.textContent = 'Selecione um equipamento válido.';
            return;
        }
        document.getElementById('relatorio-visao-equipamento').textContent =
            seletor.options[seletor.selectedIndex].text;
        erroModal.textContent = '';
        mensagem.textContent = '';
        modal.showModal();
    });
    cancelar.addEventListener('click', function () { if (!enviando) modal.close(); });
    modal.addEventListener('cancel', function (event) { if (enviando) event.preventDefault(); });
    confirmar.addEventListener('click', async function () {
        if (enviando) return;
        enviando = true;
        confirmar.disabled = cancelar.disabled = true;
        confirmar.textContent = 'Solicitando...';
        erroModal.textContent = '';
        try {
            const resposta = await fetch(`/visaoGeral/gerarRelatorio/${idEquipamento}`, { method: 'POST' });
            if (!resposta.ok) throw new Error('Não foi possível confirmar a solicitação.');
            const dados = await resposta.json();
            mensagem.textContent = `Solicitação ${dados.id} registrada para o PACS ${idEquipamento}. Aguarde o envio ao Slack.`;
            modal.close();
        } catch (erro) {
            erroModal.textContent = erro.message + ' Verifique o banco antes de tentar novamente.';
        } finally {
            enviando = false;
            confirmar.disabled = cancelar.disabled = false;
            confirmar.textContent = 'Confirmar';
        }
    });
});
