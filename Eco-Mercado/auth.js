/* =========================================================
   ECO-MERCADO · LOGIN E CADASTRO
   Projeto de portfólio (sem back-end): valida os campos no
   navegador e avisa que o acesso é demonstrativo.
   ========================================================= */

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

function marcar(campo, ok) {
  campo.classList.toggle("erro", !ok);
  campo.classList.toggle("ok", ok);
  return ok;
}

function mensagem(form, texto, sucesso = false) {
  const msg = form.querySelector(".auth-msg");
  msg.textContent = texto;
  msg.classList.toggle("sucesso", sucesso);
}

/* mostrar / ocultar senha */
document.querySelectorAll(".ver-senha").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = btn.parentElement.querySelector("input");
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    btn.querySelector("i").className = mostrar ? "bi bi-eye-slash" : "bi bi-eye";
    btn.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
  });
});

document.querySelectorAll(".login-input").forEach((input) =>
  input.addEventListener("input", () => input.classList.remove("erro"))
);

/* ---------- LOGIN ---------- */
const formLogin = document.getElementById("form-login");

formLogin?.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email");
  const senha = document.getElementById("login-senha");

  const ok = [marcar(email, emailValido(email.value)), marcar(senha, senha.value.length > 0)].every(Boolean);

  if (!ok) {
    mensagem(formLogin, "Confira seu e-mail e sua senha. 🌱");
    return;
  }

  mensagem(formLogin, "Tudo certo! 🌿 Este é um projeto de portfólio, então o acesso é apenas demonstrativo.", true);
});

/* ---------- CADASTRO ---------- */
const formCadastro = document.getElementById("form-cadastro");

if (formCadastro) {
  const nome = document.getElementById("cad-nome");
  const email = document.getElementById("cad-email");
  const senha = document.getElementById("cad-senha");
  const confirma = document.getElementById("cad-confirma");
  const forca = formCadastro.querySelector(".forca");

  const temLetraENumero = (v) => /[a-zA-Z]/.test(v) && /\d/.test(v);

  senha.addEventListener("input", () => {
    const v = senha.value;
    let nivel = 0;
    if (v.length) nivel = 1;
    if (v.length >= 6 && temLetraENumero(v)) nivel = 2;
    if (v.length >= 8 && temLetraENumero(v) && (/[^a-zA-Z0-9]/.test(v) || /[A-Z]/.test(v))) nivel = 3;
    forca.dataset.nivel = nivel;
  });

  formCadastro.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!marcar(nome, nome.value.trim().length >= 2)) return mensagem(formCadastro, "Informe seu nome.");
    if (!marcar(email, emailValido(email.value))) return mensagem(formCadastro, "Informe um e-mail válido.");
    if (!marcar(senha, senha.value.length >= 6 && temLetraENumero(senha.value)))
      return mensagem(formCadastro, "A senha precisa ter pelo menos 6 caracteres, com letras e números.");
    if (!marcar(confirma, confirma.value === senha.value && confirma.value !== ""))
      return mensagem(formCadastro, "As senhas não conferem.");

    const primeiroNome = nome.value.trim().split(/\s+/)[0];
    mensagem(formCadastro, `Bem-vindo(a), ${primeiroNome}! 🌿 Este é um projeto de portfólio, então o cadastro é apenas demonstrativo.`, true);
    formCadastro.reset();
    forca.dataset.nivel = 0;
    formCadastro.querySelectorAll(".ok").forEach((c) => c.classList.remove("ok"));
  });
}
