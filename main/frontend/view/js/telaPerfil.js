import {
  apiRequest,
  requireAuth,
  setupSidebarNavigation,
  setSession,
  getToken,
  getUserRole,
  getRoleLabel,
} from "./api.js";

const user = await requireAuth();
if (user) {
  setupSidebarNavigation(user, "btnPerfil");

  const nomeEl = document.getElementById("nomeUsuario");
  const papelEl = document.getElementById("papelUsuario");
  const emailEl = document.getElementById("emailUsuario");
  const instituicaoEl = document.getElementById("instituicaoUsuario");
  const imagemPerfil = document.getElementById("imagemPerfil");
  const feedbackEl = document.getElementById("perfilFeedback");

  const role = getUserRole(user);
  nomeEl.textContent = user.nome || user.username || "Usuário";
  papelEl.textContent = `Papel: ${getRoleLabel(role)}`;
  emailEl.textContent = `Email: ${user.email || "-"}`;

  if (role === "instituicao" && user.nomeInstituicao) {
    instituicaoEl.hidden = false;
    instituicaoEl.textContent = `Instituição: ${user.nomeInstituicao}`;
  }

  const avatarFile = user.avatar || localStorage.getItem("avatarPerfil") || "avatarPerfil2.png";
  imagemPerfil.src = avatarFile.includes("/") ? avatarFile : `../images/${avatarFile}`;

  function showFeedback(message, isError = true) {
    feedbackEl.textContent = message;
    feedbackEl.hidden = !message;
    feedbackEl.classList.toggle("is-error", isError && Boolean(message));
    feedbackEl.classList.toggle("is-success", !isError && Boolean(message));
  }

  const botaoTrocar = document.querySelector("#trocarIMG");
  const fundoModal = document.querySelector("#fundoModal");
  const avatares = document.querySelectorAll(".imgAvatar");

  botaoTrocar.addEventListener("click", () => {
    fundoModal.classList.toggle("oculto");
  });

  fundoModal.addEventListener("click", (evento) => {
    if (evento.target === fundoModal) {
      fundoModal.classList.add("oculto");
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      fundoModal.classList.add("oculto");
    }
  });

  avatares.forEach((avatar) => {
    avatar.addEventListener("click", async () => {
      const avatarName = avatar.dataset.avatar || "avatarPerfil2.png";
      imagemPerfil.src = `../images/${avatarName}`;
      imagemPerfil.alt = avatar.alt;
      localStorage.setItem("avatarPerfil", avatarName);
      fundoModal.classList.add("oculto");

      try {
        const updatedUser = await apiRequest(`/api/users/${user.id}`, {
          method: "PUT",
          body: { avatar: avatarName },
        });
        setSession(getToken(), updatedUser);
        showFeedback("Avatar atualizado com sucesso.", false);
      } catch (error) {
        showFeedback(error.message || "Erro ao salvar avatar.");
      }
    });
  });

  const formAlterarSenha = document.querySelector("#formAlterarSenha");
  const btnAlterarSenha = document.querySelector("#btnAlterarSenha");

  formAlterarSenha.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    showFeedback("");

    const senhaAtual = formAlterarSenha.elements.senhaAtual.value;
    const novaSenha = formAlterarSenha.elements.novaSenha.value;
    const confirmarSenha = formAlterarSenha.elements.confirmarSenha.value;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      showFeedback("Preencha todos os campos.");
      return;
    }

    if (novaSenha.length < 8) {
      showFeedback("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      showFeedback("A confirmação da nova senha não corresponde.");
      return;
    }

    if (senhaAtual === novaSenha) {
      showFeedback("A nova senha deve ser diferente da senha atual.");
      return;
    }

    btnAlterarSenha.disabled = true;
    try {
      const data = await apiRequest("/api/auth/change-password", {
        method: "POST",
        body: {
          currentPassword: senhaAtual,
          password: novaSenha,
          passwordConfirmation: confirmarSenha,
        },
      });
      if (data?.jwt) {
        setSession(data.jwt, data.user || user);
      }
      formAlterarSenha.reset();
      showFeedback("Senha alterada com sucesso!", false);
    } catch (error) {
      showFeedback(error.message || "Não foi possível alterar a senha.");
    } finally {
      btnAlterarSenha.disabled = false;
    }
  });
}
