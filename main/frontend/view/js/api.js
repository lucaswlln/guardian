import { STRAPI_URL } from "../config.js";

const TOKEN_KEY = "mesa_jwt";
const USER_KEY = "mesa_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setSession(jwt, user) {
  if (jwt) localStorage.setItem(TOKEN_KEY, jwt);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getUserRole(user = getUser()) {
  if (!user) return null;
  return user.papel || user.role?.type || null;
}

export function getRoleLabel(role) {
  switch (role) {
    case "doador":
      return "Doador";
    case "instituicao":
      return "Instituição";
    case "moderador":
      return "Moderador";
    default:
      return "Visitante";
  }
}

export function getHomeForRole(role) {
  if (role === "doador") return "minhasDoacoes.html";
  if (role === "instituicao") return "minhasSolicitacoes.html";
  return "index.html";
}

export function logout(redirectTo = "login.html") {
  clearSession();
  window.location.href = redirectTo;
}

export async function apiRequest(path, { method = "GET", body = null, auth = true } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${STRAPI_URL}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearSession();
    }
    const errMsg =
      data?.error?.message ||
      data?.message ||
      `Erro na requisição (${response.status}).`;
    const error = new Error(errMsg);
    error.status = response.status;
    error.details = data?.error?.details;
    throw error;
  }

  return data;
}

export async function fetchCurrentUser() {
  const token = getToken();
  if (!token) return null;
  try {
    const user = await apiRequest("/api/users/me");
    setSession(token, user);
    return user;
  } catch {
    clearSession();
    return null;
  }
}

export async function requireAuth(allowedRoles = null) {
  const user = await fetchCurrentUser();
  if (!user) {
    window.location.href = "login.html";
    return null;
  }

  const role = getUserRole(user);
  if (Array.isArray(allowedRoles) && !allowedRoles.includes(role)) {
    window.location.href = getHomeForRole(role);
    return null;
  }

  return user;
}

export function setupSidebarNavigation(user, activeButtonId) {
  const role = getUserRole(user);
  const btnInicio = document.getElementById("btnInicio");
  const btnPerfil = document.getElementById("btnPerfil");
  const btnDoacoes = document.getElementById("btnDoacoes");
  const btnSolicitacoes = document.getElementById("btnSolicitacoes");
  const btnSair = document.getElementById("btnSair");

  if (btnDoacoes) {
    btnDoacoes.hidden = role !== "doador";
  }
  if (btnSolicitacoes) {
    btnSolicitacoes.hidden = role !== "instituicao";
  }

  const navMap = [
    { el: btnInicio, href: "index.html", id: "btnInicio" },
    { el: btnDoacoes, href: "minhasDoacoes.html", id: "btnDoacoes" },
    { el: btnSolicitacoes, href: "minhasSolicitacoes.html", id: "btnSolicitacoes" },
    { el: btnPerfil, href: "telaPerfil.html", id: "btnPerfil" },
  ];

  navMap.forEach(({ el, href, id }) => {
    if (!el) return;
    const isActive = id === activeButtonId;
    el.className = isActive ? "botaoSelecionado" : "botaoSidebar";
    el.addEventListener("click", () => {
      if (!isActive) {
        window.location.href = href;
      }
    });
  });

  if (btnSair) {
    btnSair.addEventListener("click", () => logout("index.html"));
  }
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatDateBR(dateStr) {
  if (!dateStr) return "-";
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? String(dateStr) : d.toLocaleDateString("pt-BR");
}

export function formatDateTimeBR(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function getStatusBadge(status) {
  const labels = {
    disponivel: "Disponível",
    esgotada: "Esgotada",
    cancelada: "Cancelada",
    pendente: "Pendente",
    aprovada: "Aprovada",
    recusada: "Recusada",
  };
  return {
    label: labels[status] || status || "-",
    cssClass: `badge-status badge-status--${status || "default"}`,
  };
}
