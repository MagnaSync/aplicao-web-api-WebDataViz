/* ==========================================================================
   MagnaSync — Botão "Emitir relatório" (dashboardpedro)
   Pede ao back para gerar o PDF da dashboard, enviá-lo ao canal do Slack e,
   quando termina, abre o canal do Slack numa nova aba.
   ========================================================================== */
(function () {
  const botao = document.getElementById('btn-emitir-relatorio');
  if (!botao) return;
  const textoOriginal = botao.textContent;
  let toast = null;
  let temporizadorToast = null;

  function apiBase() {
    // reaproveita o API_BASE do dashboardpedro.js, se existir
    return (typeof RAM_CONFIG !== 'undefined' && RAM_CONFIG.API_BASE) || '';
  }

  function mostrarAviso(texto, tipo, link) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast-relatorio';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.className = `toast-relatorio ${tipo || ''}`;
    toast.replaceChildren(document.createTextNode(texto));
    if (link) {
      const a = document.createElement('a');
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = ' Abrir canal no Slack';
      toast.appendChild(a);
    }
    toast.hidden = false;
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => { toast.hidden = true; }, link ? 15000 : 7000);
  }

  async function emitir() {
    const equipamentoId = Number(document.getElementById('unit-selector').value);
    if (!equipamentoId) {
      mostrarAviso('Selecione um servidor antes de emitir o relatório.', 'erro');
      return;
    }

    // Abre a aba já no clique (senão o navegador bloqueia o pop-up depois da espera)
    const aba = window.open('about:blank', '_blank');

    botao.disabled = true;
    botao.textContent = 'Gerando relatório…';

    try {
      const resposta = await fetch(`${apiBase()}/dashboardpedro/relatorio/${equipamentoId}`, { method: 'POST' });
      let corpo = {};
      try { corpo = await resposta.json(); } catch (e) { /* sem JSON */ }

      if (!resposta.ok) throw new Error(corpo.erro || `Erro ${resposta.status}`);

      if (aba) {
        aba.location.href = corpo.canal_url;
        mostrarAviso('Relatório enviado ao Slack. Baixe o PDF no canal.', 'sucesso');
      } else {
        // pop-up bloqueado: deixa o link clicável
        mostrarAviso('Relatório enviado ao Slack.', 'sucesso', corpo.canal_url);
      }
    } catch (erro) {
      if (aba) aba.close();
      mostrarAviso(erro.message || 'Não foi possível emitir o relatório.', 'erro');
    } finally {
      botao.disabled = false;
      botao.textContent = textoOriginal;
    }
  }

  botao.addEventListener('click', emitir);
})();
