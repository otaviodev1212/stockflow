/* ============================================================
   STOCKFLOW — pesquisa.js
   Pesquisa avançada de produtos: nome, categoria e faixa de preço.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const sessao = protegerPagina();
  if (!sessao) return;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  document.getElementById("menuDinamico").innerHTML = gerarMenuLateral(sessao.tipo, "pesquisa");

  preencherCategorias();
  executarPesquisa(); // mostra tudo ao abrir a página

  document.getElementById("formPesquisa").addEventListener("submit", (e) => {
    e.preventDefault();
    executarPesquisa();
  });

  document.getElementById("btnLimparPesquisa").addEventListener("click", () => {
    document.getElementById("formPesquisa").reset();
    executarPesquisa();
  });
});

function preencherCategorias() {
  const select = document.getElementById("pesquisaCategoria");
  StockFlowDB.categoriasUnicas().forEach((categoria) => {
    const opcao = document.createElement("option");
    opcao.value = categoria;
    opcao.textContent = categoria;
    select.appendChild(opcao);
  });
}

function executarPesquisa() {
  const nome = document.getElementById("pesquisaNome").value.trim().toLowerCase();
  const categoria = document.getElementById("pesquisaCategoria").value;
  const precoMin = document.getElementById("pesquisaPrecoMin").value;
  const precoMax = document.getElementById("pesquisaPrecoMax").value;

  const resultados = StockFlowDB.listarProdutos().filter((p) => {
    const combinaNome = !nome || p.nome.toLowerCase().includes(nome);
    const combinaCategoria = !categoria || p.categoria === categoria;
    const combinaMin = !precoMin || p.preco >= Number(precoMin);
    const combinaMax = !precoMax || p.preco <= Number(precoMax);
    return combinaNome && combinaCategoria && combinaMin && combinaMax;
  });

  renderizarResultados(resultados);
}

function renderizarResultados(produtos) {
  const corpo = document.getElementById("corpoTabelaPesquisa");
  const contador = document.getElementById("contadorResultados");

  contador.textContent = `${produtos.length} resultado(s)`;

  if (produtos.length === 0) {
    corpo.innerHTML = `<tr><td colspan="5" class="estado-vazio">Nenhum produto encontrado com esses filtros.</td></tr>`;
    return;
  }

  corpo.innerHTML = produtos
    .map(
      (p) => `
      <tr>
        <td>${p.nome}</td>
        <td><span class="badge">${p.categoria}</span></td>
        <td>${p.quantidade}</td>
        <td>${formatarMoeda(p.preco)}</td>
        <td>${formatarData(p.dataCadastro)}</td>
      </tr>`
    )
    .join("");
}
