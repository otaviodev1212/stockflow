/* ============================================================
   STOCKFLOW — usuarios.js
   Cadastro, listagem e exclusão de funcionários.
   Regra de negócio: o administrador principal nunca pode ser excluído.
   ============================================================ */

let idParaExcluir = null;

document.addEventListener("DOMContentLoaded", () => {
  const sessao = protegerPagina("admin"); // só admin acessa esta página
  if (!sessao) return;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  renderizarTabelaUsuarios();

  document.getElementById("formUsuario").addEventListener("submit", cadastrarUsuario);
  document.getElementById("btnCancelarExclusao").addEventListener("click", fecharModalExclusao);
  document.getElementById("btnConfirmarExclusao").addEventListener("click", confirmarExclusao);
});

function cadastrarUsuario(evento) {
  evento.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const usuario = document.getElementById("usuario").value.trim();
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const cargo = document.getElementById("cargo").value.trim();

  if (!nome || !usuario || !email || !senha || !cargo) {
    notificar("Preencha todos os campos.", "erro");
    return;
  }

  if (StockFlowDB.usuarioExiste(usuario)) {
    notificar("Já existe um funcionário com esse usuário.", "erro");
    return;
  }

  // TODO (backend futuro): fetch('/api/usuarios', { method: 'POST', body: ... })
  StockFlowDB.criarFuncionario({ nome, usuario, email, senha, cargo });

  notificar(`Funcionário "${nome}" cadastrado com sucesso!`, "sucesso");
  evento.target.reset();
  renderizarTabelaUsuarios();
}

function renderizarTabelaUsuarios() {
  const corpo = document.getElementById("corpoTabelaUsuarios");
  const usuarios = StockFlowDB.listarUsuarios();

  if (usuarios.length === 0) {
    corpo.innerHTML = `<tr><td colspan="5" class="estado-vazio">Nenhum usuário cadastrado.</td></tr>`;
    return;
  }

  corpo.innerHTML = usuarios
    .map((u) => {
      const badgeTipo =
        u.tipo === "admin"
          ? `<span class="badge badge-admin">Administrador</span>`
          : `<span class="badge badge-funcionario">Funcionário</span>`;

      // Botão de excluir some (não apenas desabilita) para o admin principal,
      // reforçando visualmente a regra de negócio.
      const botaoExcluir = u.principal
        ? `<span style="font-size:0.76rem;color:var(--texto-apagado);">Protegido</span>`
        : `<button class="btn btn-perigo btn-pequeno" onclick="abrirModalExclusao(${u.id}, '${escapeHtml(u.nome)}')">Excluir</button>`;

      return `
        <tr>
          <td>${escapeHtml(u.nome)}</td>
          <td>${escapeHtml(u.usuario)}</td>
          <td>${escapeHtml(u.email)}</td>
          <td>${escapeHtml(u.cargo)}</td>
          <td>${badgeTipo}</td>
          <td class="acoes-tabela">${botaoExcluir}</td>
        </tr>`;
    })
    .join("");
}

/* ---------- Fluxo de exclusão com confirmação em modal ---------- */
function abrirModalExclusao(id, nome) {
  idParaExcluir = id;
  document.getElementById("textoModalExcluir").textContent =
    `Tem certeza que deseja excluir "${nome}"? Esta ação não pode ser desfeita.`;
  document.getElementById("modalExcluir").classList.add("aberto");
}

function fecharModalExclusao() {
  idParaExcluir = null;
  document.getElementById("modalExcluir").classList.remove("aberto");
}

function confirmarExclusao() {
  if (idParaExcluir === null) return;

  // TODO (backend futuro): fetch(`/api/usuarios/${id}`, { method: 'DELETE' })
  const resultado = StockFlowDB.excluirUsuario(idParaExcluir);

  if (!resultado.ok) {
    notificar(resultado.motivo, "erro");
  } else {
    notificar("Funcionário excluído com sucesso.", "sucesso");
    renderizarTabelaUsuarios();
  }

  fecharModalExclusao();
}

// Evita quebra de HTML/XSS simples ao inserir texto do usuário na tabela.
function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}
