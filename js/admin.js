/* ============================================================
   STOCKFLOW — admin.js
   Lógica da página admin.html (painel do administrador).
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  // Garante que só administradores acessem esta página.
  const sessao = protegerPagina("admin");
  if (!sessao) return;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  carregarEstatisticas();
});

function carregarEstatisticas() {
  const usuarios = StockFlowDB.listarUsuarios();
  const produtos = StockFlowDB.listarProdutos();

  const totalFuncionarios = usuarios.filter((u) => u.tipo === "funcionario").length;

  document.getElementById("totalFuncionarios").textContent = totalFuncionarios;
  document.getElementById("totalProdutos").textContent = produtos.length;

  // Status simples do sistema: ok se conseguimos ler os dados normalmente.
  document.getElementById("statusSistema").textContent = "Operacional";
}
