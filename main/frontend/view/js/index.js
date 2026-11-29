import {
  apiRequest,
  fetchCurrentUser,
  getUserRole,
  getRoleLabel,
  getStatusBadge,
  formatDateBR,
  formatDateTimeBR,
  escapeHtml,
  logout,
} from "./api.js";

const navMinhasDoacoes = document.getElementById("navMinhasDoacoes");
const navMinhasSolicitacoes = document.getElementById("navMinhasSolicitacoes");
const navPerfil = document.getElementById("navPerfil");
const navEntrar = document.getElementById("navEntrar");
const navCadastrar = document.getElementById("navCadastrar");
const navUserLabel = document.getElementById("navUserLabel");
const navSair = document.getElementById("navSair");
const heroActions = document.getElementById("heroActions");

const catalogTitle = document.getElementById("catalogTitle");
const catalogSubtitle = document.getElementById("catalogSubtitle");
const buscaInput = document.getElementById("buscaDoacoes");
const donationsGrid = document.getElementById("donationsGrid");
const publicFeedback = document.getElementById("publicFeedback");

const moderacaoSection = document.getElementById("moderacaoSection");
const moderacaoSolicitacoesBody = document.getElementById("moderacaoSolicitacoesBody");

const modal = document.getElementById("modalSolicitacao");
const modalResumo = document.getElementById("modalSolicitacaoResumo");
const formSolicitacao = document.getElementById("formSolicitacao");
const inputDoacaoId = document.getElementById("solicitacaoDoacaoId");
const inputQuantidade = document.getElementById("solicitacaoQuantidade");
const modalFeedback = document.getElementById("modalFeedback");
const btnCancelarModal = document.getElementById("btnCancelarModal");
const btnConfirmarSolicitacao = document.getElementById("btnConfirmarSolicitacao");

let currentUser = null;
let currentRole = null;
let allDonations = [];

function showFeedback(target, message, isError = true) {
  target.textContent = message;
  target.hidden = !message;
  target.classList.toggle("is-error", isError && Boolean(message));
  target.classList.toggle("is-success", !isError && Boolean(message));
}

function updateNavbar() {
  if (!currentUser) {
    navEntrar.hidden = false;
    navCadastrar.hidden = false;
    navMinhasDoacoes.hidden = true;
    navMinhasSolicitacoes.hidden = true;
    navPerfil.hidden = true;
    navUserLabel.hidden = true;
    navSair.hidden = true;
    return;
  }

  navEntrar.hidden = true;
  navCadastrar.hidden = true;
  navPerfil.hidden = false;
  navSair.hidden = false;
  navUserLabel.hidden = false;
  navUserLabel.textContent = `${currentUser.nome || currentUser.username} (${getRoleLabel(currentRole)})`;

  navMinhasDoacoes.hidden = currentRole !== "doador";
  navMinhasSolicitacoes.hidden = currentRole !== "instituicao";

  if (currentRole === "doador") {
    heroActions.innerHTML = `
      <a href="minhasDoacoes.html" class="btn-primary">Gerenciar minhas doações</a>
      <a href="#lista-doacoes" class="btn-secondary">Ver doações disponíveis</a>
    `;
  } else if (currentRole === "instituicao") {
    heroActions.innerHTML = `
      <a href="minhasSolicitacoes.html" class="btn-primary">Ver minhas solicitações</a>
      <a href="#lista-doacoes" class="btn-secondary">Solicitar alimentos</a>
    `;
  } else if (currentRole === "moderador") {
    heroActions.innerHTML = `
      <a href="#lista-doacoes" class="btn-primary">Moderar doações</a>
      <a href="telaPerfil.html" class="btn-secondary">Meu perfil</a>
    `;
  }
}

function openSolicitacaoModal(doacao) {
  showFeedback(modalFeedback, "");
  inputDoacaoId.value = doacao.documentId || doacao.id;
  inputQuantidade.max = String(doacao.quantidade);
  inputQuantidade.value = "1";
  modalResumo.textContent = `${doacao.alimento} — Disponível: ${doacao.quantidade} | Retirada: ${doacao.localRetirada}`;
  modal.hidden = false;
  inputQuantidade.focus();
}

function closeSolicitacaoModal() {
  modal.hidden = true;
  formSolicitacao.reset();
  showFeedback(modalFeedback, "");
}

function renderDonations() {
  const termo = buscaInput.value.trim().toLowerCase();
  const filtered = allDonations.filter((d) => {
    if (!termo) return true;
    return (
      String(d.alimento || "").toLowerCase().includes(termo) ||
      String(d.localRetirada || "").toLowerCase().includes(termo)
    );
  });

  if (filtered.length === 0) {
    donationsGrid.innerHTML = `
      <div class="empty-state">
        <p>Nenhuma doação encontrada com os critérios atuais.</p>
      </div>
    `;
    return;
  }

  donationsGrid.innerHTML = filtered
    .map((d) => {
      const badge = getStatusBadge(d.status);
      const doadorNome = d.doador?.nome || d.doador?.username || "Doador";

      let actionHtml = "";
      if (!currentUser) {
        actionHtml = `
          <a class="btn-primary" href="login.html">Entrar como instituição para solicitar</a>
        `;
      } else if (currentRole === "instituicao") {
        if (d.status === "disponivel" && d.quantidade > 0) {
          actionHtml = `
            <button type="button" class="btn-primary" data-action="solicitar" data-id="${escapeHtml(d.documentId)}">
              Solicitar alimento
            </button>
          `;
        } else {
          actionHtml = `<p class="role-hint">Doação indisponível no momento.</p>`;
        }
      } else if (currentRole === "doador") {
        const isOwn = d.doador?.id === currentUser.id;
        actionHtml = isOwn
          ? `<a class="btn-secondary" href="minhasDoacoes.html">Gerenciar em Minhas Doações</a>`
          : `<p class="role-hint">Somente instituições podem solicitar alimentos.</p>`;
      } else if (currentRole === "moderador") {
        if (d.status !== "cancelada") {
          actionHtml = `
            <button type="button" class="btn-danger" data-action="moderar-cancelar" data-id="${escapeHtml(d.documentId)}">
              Cancelar doação (Moderação)
            </button>
          `;
        } else {
          actionHtml = `<p class="role-hint">Doação cancelada.</p>`;
        }
      }

      return `
        <article class="donation-item">
          <div>
            <div class="donation-item__top">
              <h3 class="donation-item__title">${escapeHtml(d.alimento)}</h3>
              <span class="${badge.cssClass}">${escapeHtml(badge.label)}</span>
            </div>
            <div class="donation-item__meta">
              <span><strong>Quantidade disponível:</strong> ${escapeHtml(d.quantidade)}</span>
              <span><strong>Validade:</strong> ${escapeHtml(formatDateBR(d.validade))}</span>
              <span><strong>Local de retirada:</strong> ${escapeHtml(d.localRetirada)}</span>
              <span><strong>Doador:</strong> ${escapeHtml(doadorNome)}</span>
            </div>
          </div>
          <div class="donation-item__footer">
            ${actionHtml}
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadDonations() {
  try {
    const query = currentRole === "moderador" ? "/api/doacoes?todas=true" : "/api/doacoes";
    const result = await apiRequest(query, { auth: Boolean(currentUser) });
    allDonations = Array.isArray(result?.data) ? result.data : [];
    renderDonations();
  } catch (error) {
    donationsGrid.innerHTML = "";
    showFeedback(publicFeedback, error.message || "Erro ao carregar doações disponíveis.");
  }
}

async function loadModerationRequests() {
  if (currentRole !== "moderador") {
    moderacaoSection.hidden = true;
    return;
  }

  catalogTitle.textContent = "Moderação — Todas as doações";
  catalogSubtitle.textContent = "Como moderador, você pode acompanhar todas as doações e cancelar registros irregulares.";
  moderacaoSection.hidden = false;

  try {
    const result = await apiRequest("/api/solicitacoes");
    const items = Array.isArray(result?.data) ? result.data : [];
    if (items.length === 0) {
      moderacaoSolicitacoesBody.innerHTML = `
        <tr><td colspan="5">Nenhuma solicitação cadastrada.</td></tr>
      `;
      return;
    }

    moderacaoSolicitacoesBody.innerHTML = items
      .map((s) => {
        const badge = getStatusBadge(s.status);
        const instNome = s.instituicao?.nomeInstituicao || s.instituicao?.nome || "-";
        return `
          <tr>
            <td>${escapeHtml(s.doacao?.alimento || "Doação removida")}</td>
            <td>${escapeHtml(instNome)}</td>
            <td>${escapeHtml(s.quantidadeSolicitada)}</td>
            <td>${escapeHtml(formatDateTimeBR(s.dataSolicitacao))}</td>
            <td><span class="${badge.cssClass}">${escapeHtml(badge.label)}</span></td>
          </tr>
        `;
      })
      .join("");
  } catch (error) {
    showFeedback(publicFeedback, error.message || "Erro ao carregar solicitações para moderação.");
  }
}

donationsGrid.addEventListener("click", async (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  const docId = btn.dataset.id;

  if (action === "solicitar") {
    const doacao = allDonations.find((d) => String(d.documentId) === String(docId));
    if (doacao) {
      openSolicitacaoModal(doacao);
    }
    return;
  }

  if (action === "moderar-cancelar") {
    if (!window.confirm("Deseja realmente cancelar esta doação como moderador?")) return;
    btn.disabled = true;
    try {
      await apiRequest(`/api/doacoes/${encodeURIComponent(docId)}`, {
        method: "PUT",
        body: { status: "cancelada" },
      });
      showFeedback(publicFeedback, "Doação cancelada pela moderação.", false);
      await loadDonations();
    } catch (error) {
      showFeedback(publicFeedback, error.message || "Não foi possível cancelar a doação.");
    } finally {
      btn.disabled = false;
    }
  }
});

formSolicitacao.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFeedback(modalFeedback, "");

  const doacaoId = inputDoacaoId.value;
  const quantidadeSolicitada = Number(inputQuantidade.value);

  if (!Number.isInteger(quantidadeSolicitada) || quantidadeSolicitada < 1) {
    showFeedback(modalFeedback, "Informe uma quantidade inteira maior ou igual a 1.");
    return;
  }

  btnConfirmarSolicitacao.disabled = true;
  try {
    await apiRequest("/api/solicitacoes", {
      method: "POST",
      body: {
        doacao: doacaoId,
        quantidadeSolicitada,
      },
    });
    closeSolicitacaoModal();
    showFeedback(
      publicFeedback,
      "Solicitação enviada com sucesso! Acompanhe o status em Minhas solicitações.",
      false
    );
    await loadDonations();
  } catch (error) {
    showFeedback(modalFeedback, error.message || "Não foi possível enviar a solicitação.");
  } finally {
    btnConfirmarSolicitacao.disabled = false;
  }
});

btnCancelarModal.addEventListener("click", closeSolicitacaoModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeSolicitacaoModal();
});
buscaInput.addEventListener("input", renderDonations);
navSair.addEventListener("click", () => logout("index.html"));

async function init() {
  currentUser = await fetchCurrentUser();
  currentRole = getUserRole(currentUser);
  updateNavbar();
  await loadDonations();
  await loadModerationRequests();
}

init();
