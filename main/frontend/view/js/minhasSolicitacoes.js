import {
  apiRequest,
  requireAuth,
  setupSidebarNavigation,
  formatDateBR,
  formatDateTimeBR,
  getStatusBadge,
  escapeHtml,
} from "./api.js";

const user = await requireAuth(["instituicao"]);
if (user) {
  setupSidebarNavigation(user, "btnSolicitacoes");

  const feedbackEl = document.getElementById("solicitacoesFeedback");
  const container = document.getElementById("solicitacoesContainer");

  let solicitacoes = [];

  function showFeedback(message, isError = true) {
    feedbackEl.textContent = message;
    feedbackEl.hidden = !message;
    feedbackEl.classList.toggle("is-error", isError && Boolean(message));
    feedbackEl.classList.toggle("is-success", !isError && Boolean(message));
  }

  function renderSolicitacoes() {
    if (solicitacoes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>Sua instituição ainda não realizou nenhuma solicitação.</p>
          <p>Acesse <strong>"Doações disponíveis"</strong> para solicitar alimentos.</p>
        </div>
      `;
      return;
    }

    const rows = solicitacoes
      .map((s) => {
        const solBadge = getStatusBadge(s.status);
        const doacao = s.doacao;
        const doacaoBadge = doacao ? getStatusBadge(doacao.status) : null;

        const doacaoInfo = doacao
          ? `
            <strong>${escapeHtml(doacao.alimento)}</strong>
            <div class="table-subtext">
              Local: ${escapeHtml(doacao.localRetirada)} | Validade: ${escapeHtml(formatDateBR(doacao.validade))}
            </div>
          `
          : `<span>Doação não disponível</span>`;

        const statusDoacaoHtml = doacaoBadge
          ? `<span class="${doacaoBadge.cssClass}">${escapeHtml(doacaoBadge.label)}</span>`
          : "-";

        const cancelAction =
          s.status === "pendente"
            ? `<button type="button" class="btn-danger" data-action="cancelar" data-id="${escapeHtml(s.documentId)}">Cancelar</button>`
            : `<span class="muted-dash">—</span>`;

        return `
          <tr>
            <td>${doacaoInfo}</td>
            <td>${escapeHtml(s.quantidadeSolicitada)}</td>
            <td>${escapeHtml(formatDateTimeBR(s.dataSolicitacao))}</td>
            <td>${statusDoacaoHtml}</td>
            <td><span class="${solBadge.cssClass}">${escapeHtml(solBadge.label)}</span></td>
            <td>${cancelAction}</td>
          </tr>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Doação solicitada</th>
              <th>Qtd. solicitada</th>
              <th>Data da solicitação</th>
              <th>Status da doação</th>
              <th>Status da solicitação</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  async function loadSolicitacoes() {
    try {
      const result = await apiRequest("/api/solicitacoes");
      solicitacoes = Array.isArray(result?.data) ? result.data : [];
      renderSolicitacoes();
    } catch (error) {
      showFeedback(error.message || "Erro ao carregar suas solicitações.");
    }
  }

  container.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action='cancelar']");
    if (!btn) return;

    const solId = btn.dataset.id;
    if (!window.confirm("Deseja cancelar esta solicitação pendente?")) return;

    btn.disabled = true;
    showFeedback("");
    try {
      await apiRequest(`/api/solicitacoes/${encodeURIComponent(solId)}`, {
        method: "PUT",
        body: { status: "cancelada" },
      });
      showFeedback("Solicitação cancelada com sucesso.", false);
      await loadSolicitacoes();
    } catch (error) {
      showFeedback(error.message || "Não foi possível cancelar a solicitação.");
    } finally {
      btn.disabled = false;
    }
  });

  await loadSolicitacoes();
}
