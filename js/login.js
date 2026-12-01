/* ============================================================
   STOCKFLOW — login.js
   Autentica o usuário e redireciona conforme o tipo de conta.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  // Se já existe uma sessão ativa, pula direto para o painel certo.
  const sessao = StockFlowDB.sessaoAtual();
  if (sessao) {
    window.location.href = sessao.tipo === "admin" ? "admin.html" : "dashboard.html";
    return;
  }

  const form = document.getElementById("formLogin");
  const mensagemErro = document.getElementById("mensagemErro");

  form.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const usuario = document.getElementById("usuario").value.trim();
    const senha = document.getElementById("senha").value;

    if (!usuario || !senha) {
      exibirErro("Preencha usuário/email e senha para continuar.");
      return;
    }

    // TODO (backend futuro): substituir por
    //   fetch('/api/login', { method: 'POST', body: JSON.stringify({ usuarioOuEmail: usuario, senha }) })
    const usuarioEncontrado = StockFlowDB.buscarUsuarioPorCredenciais(usuario, senha);

    if (!usuarioEncontrado) {
      exibirErro("Usuário/email ou senha incorretos.");
      return;
    }

    StockFlowDB.salvarSessao(usuarioEncontrado);

    // Direciona conforme o tipo de conta, como pedido no briefing.
    window.location.href =
      usuarioEncontrado.tipo === "admin" ? "admin.html" : "dashboard.html";
  });

  function exibirErro(texto) {
    mensagemErro.textContent = texto;
    mensagemErro.classList.add("visivel");
    // pequena animação de "chacoalhar" o campo para reforçar o erro
    form.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(6px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 250 }
    );
  }
});
