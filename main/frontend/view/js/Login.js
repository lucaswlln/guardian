import { apiRequest, setSession, getUserRole, getHomeForRole, getToken } from "./api.js";

if (getToken()) {
  const role = getUserRole();
  if (role) {
    window.location.href = getHomeForRole(role);
  }
}

const formLogin = document.querySelector("#login");
const campoSenha = document.querySelector("#pw");
const botaoMostrarSenha = document.querySelector("#eye");
const feedbackEl = document.querySelector("#login-feedback");
const submitBtn = document.querySelector("#login-submit");

function showFeedback(message, isError = true) {
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.hidden = !message;
  feedbackEl.classList.toggle("is-error", isError && Boolean(message));
  feedbackEl.classList.toggle("is-success", !isError && Boolean(message));
}

botaoMostrarSenha.addEventListener("click", () => {
  const mostrar = campoSenha.type === "password";
  campoSenha.type = mostrar ? "text" : "password";
  botaoMostrarSenha.setAttribute("aria-pressed", String(mostrar));
  botaoMostrarSenha.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
});

formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  showFeedback("");

  const email = document.querySelector("#email").value.trim().toLowerCase();
  const senha = document.querySelector("#pw").value;

  if (!email || !senha) {
    showFeedback("Preencha seu email e senha.");
    return;
  }

  submitBtn.disabled = true;
  try {
    const data = await apiRequest("/api/auth/local", {
      method: "POST",
      body: {
        identifier: email,
        password: senha,
      },
      auth: false,
    });

    setSession(data.jwt, data.user);
    showFeedback("Login realizado com sucesso! Redirecionando...", false);
    const role = getUserRole(data.user);
    setTimeout(() => {
      window.location.href = getHomeForRole(role);
    }, 350);
  } catch (error) {
    showFeedback(error.message || "Email ou senha inválidos.");
  } finally {
    submitBtn.disabled = false;
  }
});
