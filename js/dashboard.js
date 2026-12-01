/* ============================================================
   STOCKFLOW — dashboard.js
   Lógica da página dashboard.html (painel do funcionário).
   ============================================================ */

const LIMITE_ESTOQUE_BAIXO = 5;

document.addEventListener("DOMContentLoaded", () => {
  // Qualquer usuário logado pode ver o dashboard de funcionário,
  // mas se for admin ele já tem o dele próprio — aqui só exigimos sessão.
  const sessao = protegerPagina();
  if (!sessao) return;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  document.getElementById("tituloBoasVindas").textContent = `Olá, ${sessao.nome.split(" ")[0]}! 👋`;

  carregarResumo();
});

function carregarResumo() {
  const produtos = StockFlowDB.listarProdutos();

  document.getElementById("totalProdutos").textContent = produtos.length;
  document.getElementById("totalCategorias").textContent =
    StockFlowDB.categoriasUnicas().length;

  const corpo = document.getElementById("corpoTabelaRecentes");
  const recentes = [...produtos].sort((a, b) => b.id - a.id).slice(0, 5);

  if (recentes.length === 0) {
    corpo.innerHTML = `<tr><td colspan="4" class="estado-vazio">Nenhum produto cadastrado ainda.</td></tr>`;
    return;
  }

  corpo.innerHTML = recentes
    .map(
      (p) => `
      <tr>
        <td>${p.nome}</td>
        <td><span class="badge">${p.categoria}</span></td>
        <td>${p.quantidade}</td>
        <td>${formatarMoeda(p.preco)}</td>
      </tr>`
    )
    .join("");
}
