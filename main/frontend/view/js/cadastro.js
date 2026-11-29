import { apiRequest, setSession, getUserRole, getHomeForRole, getToken } from "./api.js";

(() => {
  if (getToken()) {
    const role = getUserRole();
    if (role) {
      window.location.href = getHomeForRole(role);
      return;
    }
  }

  const form = document.getElementById("signup-form");
  const feedbackEl = document.getElementById("signup-feedback");
  const submitBtn = document.getElementById("signup-submit");

  const fields = {
    email: form.elements.email,
    username: form.elements.username,
    password: form.elements.password,
    confirm: form.elements.confirm,
    role: form.elements.role,
    institution: form.elements.institution,
  };

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function showFeedback(message, isError = true) {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.hidden = !message;
    feedbackEl.classList.toggle("is-error", isError && Boolean(message));
    feedbackEl.classList.toggle("is-success", !isError && Boolean(message));
  }

  const validators = {
    email(emailCadastro) {
      if (!emailCadastro) return "Digite seu email";
      return EMAIL_RE.test(emailCadastro) ? "" : "Digite um email válido, como: exemplo@email.com";
    },
    username(nome) {
      if (!nome) return "Digite seu nome completo";
      return nome.length >= 3 && nome.length <= 100
        ? ""
        : "Use entre 3 e 100 caracteres";
    },
    password(senhaCadastro) {
      if (!senhaCadastro) return "Crie uma Senha";
      return senhaCadastro.length >= 8 ? "" : "Use pelo menos 8 caracteres";
    },
    confirm(confirmaCadastro) {
      if (!confirmaCadastro) return "Repita sua Senha";
      return confirmaCadastro === fields.password.value ? "" : "As senhas não coincidem";
    },
    role() {
      if (!fields.role.value) {
        return "Escolha um tipo de usuário";
      }
      return "";
    },
    institution(institutionCadastro) {
      if (fields.role.value === "instituicao" && !institutionCadastro) {
        return "Digite o nome da instituição";
      }
      return "";
    },
  };

  const institutionField = document.getElementById("institution-field");

  fields.role.addEventListener("change", () => {
    const isInstitution = fields.role.value === "instituicao";

    institutionField.hidden = !isInstitution;
    fields.institution.required = isInstitution;

    if (!isInstitution) {
      fields.institution.value = "";
      setState("institution", "");
    }

    validate("role");
  });
  fields.role.addEventListener("blur", () => validate("role"));

  function setState(name, message) {
    const wrapper = form.querySelector(`[data-field="${name}"]`);
    const input = fields[name];
    wrapper.querySelector(".field__msg").textContent = message;
    wrapper.classList.toggle("is-invalid", Boolean(message));
    wrapper.classList.toggle("is-valid", !message && input.value !== "");
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function validate(name) {
    const value = name === "password" || name === "confirm"
      ? fields[name].value
      : fields[name].value.trim();
    const message = validators[name](value);
    setState(name, message);
    return !message;
  }

  Object.keys(fields).forEach((name) => {
    const input = fields[name];

    input.addEventListener("blur", () => {
      if (name === "institution" && fields.role.value !== "instituicao") return;
      validate(name);
    });

    input.addEventListener("input", () => {
      const wrapper = form.querySelector(`[data-field="${name}"]`);
      if (wrapper.classList.contains("is-invalid")) {
        validate(name);
      }

      if (name === "password") {
        updateStrength(input.value);
        if (fields.confirm.value) {
          validate("confirm");
        }
      }
    });
  });

  const meter = document.getElementById("strength");
  function updateStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
    meter.dataset.level = pw ? Math.max(score, 1) : 0;
  }

  form.querySelectorAll("[data-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = fields[btn.dataset.toggle];
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback("");

    const results = Object.keys(fields).map((name) => {
      if (name === "institution" && fields.role.value !== "instituicao") {
        return true;
      }
      return validate(name);
    });

    const firstInvalid = Object.keys(fields).find((name, index) => !results[index]);
    if (firstInvalid) {
      fields[firstInvalid].focus();
      return;
    }

    const email = fields.email.value.trim().toLowerCase();
    const nome = fields.username.value.trim();
    const papel = fields.role.value;
    const nomeInstituicao = papel === "instituicao" ? fields.institution.value.trim() : null;

    const payload = {
      email,
      username: email,
      nome,
      papel,
      nomeInstituicao,
      password: fields.password.value,
    };

    submitBtn.disabled = true;
    try {
      const data = await apiRequest("/api/auth/local/register", {
        method: "POST",
        body: payload,
        auth: false,
      });

      setSession(data.jwt, data.user);
      showFeedback("Conta criada com sucesso! Redirecionando...", false);
      const role = getUserRole(data.user);
      setTimeout(() => {
        window.location.href = getHomeForRole(role);
      }, 450);
    } catch (error) {
      showFeedback(error.message || "Não foi possível concluir o cadastro.");
    } finally {
      submitBtn.disabled = false;
    }
  });
})();
