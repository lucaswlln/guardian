import {
  apiRequest,
  requireAuth,
  setupSidebarNavigation,
  formatDateBR,
  formatDateTimeBR,
  getStatusBadge,
  escapeHtml,
} from "./api.js";

const user = await requireAuth(["doador"]);
if (user) {
  setupSidebarNavigation(user, "btnDoacoes");

  const feedbackEl = document.getElementById("doacoesFeedback");
  const btnNovaDoacao = document.getElementById("btnNovaDoacao");
  const formCard = document.getElementById("formDoacaoCard");
  const formTitle = document.getElementById("formDoacaoTitulo");
  const formDoacao = document.getElementById("formDoacao");
  const editIdInput = document.getElementById("doacaoEditId");
  const alimentoInput = document.getElementById("doacaoAlimento");
  const quantidadeInput = document.getElementById("doacaoQuantidade");
  const validadeInput = document.getElementById("doacaoValidade");
  const localInput = document.getElementById("doacaoLocal");
  const statusGroup = document.getElementById("doacaoStatusGroup");
  const statusSelect = document.getElementById("doacaoStatus");
  const btnSalvar = document.getElementById("btnSalvarDoacao");
  const btnCancelarForm = document.getElementById("btnCancelarForm");
  const listaContainer = document.getElementById("listaMinhasDoacoes");

  let minhasDoacoes = [];

  function showFeedback(message, isError = true) {
    feedbackEl.textContent = message;
    feedbackEl.hidden = !message;
    feedbackEl.classList.toggle("is-error", isError && Boolean(message));
    feedbackEl.classList.toggle("is-success", !isError && Boolean(message));
  }

  function openCreateForm() {
    editIdInput.value = "";
    formDoacao.reset();
    formTitle.textContent = "Cadastrar nova doação";
    quantidadeInput.min = "1";
    statusGroup.hidden = true;
    formCard.hidden = false;
    alimentoInput.focus();
  }

  function openEditForm(doacao) {
    editIdInput.value = doacao.documentId || doacao.id;
    formTitle.textContent = `Editar doação: ${doacao.alimento}`;
    alimentoInput.value = doacao.alimento || "";
    quantidadeInput.min = "0";
    quantidadeInput.value = String(doacao.quantidade ?? 0);
    validadeInput.value = doacao.validade ? String(doacao.validade).slice(0, 10) : "";
    localInput.value = doacao.localRetirada || "";
    statusSelect.value = doacao.status || "disponivel";
    statusGroup.hidden = false;
    formCard.hidden = false;
    formCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closeForm() {
    formCard.hidden = true;
    formDoacao.reset();
    editIdInput.value = "";
  }

  function renderSolicitacoes(solicitacoes) {
    if (!Array.isArray(solicitacoes) || solicitacoes.length === 0) {
      return `
        <div class="requests-box">
          <h4>Solicitações recebidas</h4>
          <p class="role-hint">Nenhuma solicitação recebida para esta doação até o momento.</p>
        </div>
      `;
    }

    const rows = solicitacoes
      .map((sol) => {
        const badge = getStatusBadge(sol.status);
        const instNome =
          sol.instituicao?.nomeInstituicao ||
          sol.instituicao?.nome ||
          sol.instituicao?.username ||
          "Instituição";

        const actions =
          sol.status === "pendente"
            ? `
              <button type="button" class="btn-ok" data-sol-action="aprovada" data-sol-id="${escapeHtml(sol.documentId)}">Aceitar</button>
              <button type="button" class="btn-danger" data-sol-action="recusada" data-sol-id="${escapeHtml(sol.documentId)}">Recusar</button>
            `
            : "";

        return `
          <div class="request-row">
            <div class="request-row__info">
              <strong>${escapeHtml(instNome)}</strong>
              <span>Quantidade solicitada: <strong>${escapeHtml(sol.quantidadeSolicitada)}</strong> | Data: ${escapeHtml(formatDateTimeBR(sol.dataSolicitacao))}</span>
            </div>
            <div class="request-row__actions">
              <span class="${badge.cssClass}">${escapeHtml(badge.label)}</span>
              ${actions}
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="requests-box">
        <h4>Solicitações recebidas (${solicitacoes.length})</h4>
        ${rows}
      </div>
    `;
  }

  function renderDoacoes() {
    if (minhasDoacoes.length === 0) {
      listaContainer.innerHTML = `
        <div class="empty-state">
          <p>Você ainda não cadastrou nenhuma doação.</p>
          <p>Clique em <strong>"+ Cadastrar nova doação"</strong> para começar.</p>
        </div>
      `;
      return;
    }

    listaContainer.innerHTML = minhasDoacoes
      .map((d) => {
        const badge = getStatusBadge(d.status);
        const cancelBtn =
          d.status !== "cancelada"
            ? `<button type="button" class="btn-accent" data-action="cancelar" data-id="${escapeHtml(d.documentId)}">Cancelar doação</button>`
            : "";

        return `
          <article class="donation-card">
            <div class="donation-card__top">
              <div>
                <h3 class="donation-card__title">${escapeHtml(d.alimento)}</h3>
                <div class="donation-card__meta">
                  <span><strong>Quantidade disponível:</strong> ${escapeHtml(d.quantidade)}</span>
                  <span><strong>Validade:</strong> ${escapeHtml(formatDateBR(d.validade))}</span>
                  <span><strong>Local de retirada:</strong> ${escapeHtml(d.localRetirada)}</span>
                </div>
              </div>
              <span class="${badge.cssClass}">${escapeHtml(badge.label)}</span>
            </div>

            <div class="donation-card__actions">
              <button type="button" class="btn-secondary" data-action="editar" data-id="${escapeHtml(d.documentId)}">Editar</button>
              ${cancelBtn}
              <button type="button" class="btn-danger" data-action="excluir" data-id="${escapeHtml(d.documentId)}">Excluir</button>
            </div>

            ${renderSolicitacoes(d.solicitacoes)}
          </article>
        `;
      })
      .join("");
  }

  async function loadMinhasDoacoes() {
    try {
      const result = await apiRequest("/api/doacoes?minhas=true");
      minhasDoacoes = Array.isArray(result?.data) ? result.data : [];
      renderDoacoes();
    } catch (error) {
      showFeedback(error.message || "Erro ao carregar suas doações.");
    }
  }

  btnNovaDoacao.addEventListener("click", () => {
    showFeedback("");
    openCreateForm();
  });

  btnCancelarForm.addEventListener("click", closeForm);

  formDoacao.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback("");

    const editId = editIdInput.value;
    const alimento = alimentoInput.value.trim();
    const quantidade = Number(quantidadeInput.value);
    const validade = validadeInput.value;
    const localRetirada = localInput.value.trim();

    if (alimento.length < 2) {
      showFeedback("Informe um nome de alimento válido.");
      return;
    }
    if (!Number.isInteger(quantidade) || (!editId && quantidade < 1) || (editId && quantidade < 0)) {
      showFeedback("Informe uma quantidade inteira válida.");
      return;
    }
    if (!validade) {
      showFeedback("Informe a data de validade.");
      return;
    }
    if (localRetirada.length < 3) {
      showFeedback("Informe o local de retirada.");
      return;
    }

    btnSalvar.disabled = true;
    try {
      if (editId) {
        await apiRequest(`/api/doacoes/${encodeURIComponent(editId)}`, {
          method: "PUT",
          body: {
            alimento,
            quantidade,
            validade,
            localRetirada,
            status: statusSelect.value,
          },
        });
        showFeedback("Doação atualizada com sucesso!", false);
      } else {
        await apiRequest("/api/doacoes", {
          method: "POST",
          body: {
            alimento,
            quantidade,
            validade,
            localRetirada,
          },
        });
        showFeedback("Doação cadastrada com sucesso!", false);
      }

      closeForm();
      await loadMinhasDoacoes();
    } catch (error) {
      showFeedback(error.message || "Erro ao salvar doação.");
    } finally {
      btnSalvar.disabled = false;
    }
  });

  listaContainer.addEventListener("click", async (event) => {
    const solBtn = event.target.closest("button[data-sol-action]");
    if (solBtn) {
      const nextStatus = solBtn.dataset.solAction;
      const solId = solBtn.dataset.solId;
      const label = nextStatus === "aprovada" ? "aceitar" : "recusar";
      if (!window.confirm(`Deseja ${label} esta solicitação?`)) return;

      solBtn.disabled = true;
      showFeedback("");
      try {
        await apiRequest(`/api/solicitacoes/${encodeURIComponent(solId)}`, {
          method: "PUT",
          body: { status: nextStatus },
        });
        showFeedback(
          nextStatus === "aprovada"
            ? "Solicitação aceita e quantidade disponível atualizada!"
            : "Solicitação recusada.",
          false
        );
        await loadMinhasDoacoes();
      } catch (error) {
        showFeedback(error.message || "Não foi possível processar a solicitação.");
      } finally {
        solBtn.disabled = false;
      }
      return;
    }

    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const docId = btn.dataset.id;
    const doacao = minhasDoacoes.find((d) => String(d.documentId) === String(docId));
    if (!doacao) return;

    if (action === "editar") {
      showFeedback("");
      openEditForm(doacao);
      return;
    }

    if (action === "cancelar") {
      if (!window.confirm(`Deseja cancelar a doação "${doacao.alimento}"?`)) return;
      btn.disabled = true;
      try {
        await apiRequest(`/api/doacoes/${encodeURIComponent(docId)}`, {
          method: "PUT",
          body: { status: "cancelada" },
        });
        showFeedback("Doação cancelada.", false);
        await loadMinhasDoacoes();
      } catch (error) {
        showFeedback(error.message || "Erro ao cancelar doação.");
      } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === "excluir") {
      if (!window.confirm(`Deseja excluir permanentemente a doação "${doacao.alimento}"?`)) return;
      btn.disabled = true;
      try {
        await apiRequest(`/api/doacoes/${encodeURIComponent(docId)}`, {
          method: "DELETE",
        });
        showFeedback("Doação excluída com sucesso.", false);
        await loadMinhasDoacoes();
      } catch (error) {
        showFeedback(error.message || "Erro ao excluir doação.");
      } finally {
        btn.disabled = false;
      }
    }
  });

  await loadMinhasDoacoes();
}
