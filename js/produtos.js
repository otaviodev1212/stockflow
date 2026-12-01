/* ============================================================
   STOCKFLOW — produtos.js
   Lista, filtra e (para administradores) exclui produtos do estoque.
   ============================================================ */

const LIMITE_ESTOQUE_BAIXO = 5;
let idProdutoParaExcluir = null;
let sessaoAtual = null;

document.addEventListener("DOMContentLoaded", () => {
  sessaoAtual = protegerPagina(); // admin e funcionário podem acessar
  if (!sessaoAtual) return;

  preencherUsuarioSidebar(sessaoAtual);
  ativarLogout();
  ativarMenuMobile();

  document.getElementById("menuDinamico").innerHTML = gerarMenuLateral(sessaoAtual.tipo, "produtos");

  preencherFiltroCategorias();
  renderizarProdutos();

  document.getElementById("campoBusca").addEventListener("input", renderizarProdutos);
  document.getElementById("filtroCategoria").addEventListener("change", renderizarProdutos);

  document.getElementById("btnCancelarExclusaoProduto").addEventListener("click", fecharModalExclusao);
  document.getElementById("btnConfirmarExclusaoProduto").addEventListener("click", confirmarExclusaoProduto);

  // Se for admin, adicionar coluna "Cadastrado por" no cabeçalho
  if (sessaoAtual.tipo === "admin") {
    const cabecalho = document.getElementById("linhaCabecalhoProdutos");
    const th = document.createElement("th");
    th.textContent = "Cadastrado por";
    cabecalho.appendChild(th);
    // Adicionar "Ações" como última coluna
    const thAcoes = document.createElement("th");
    thAcoes.textContent = "Ações";
    cabecalho.appendChild(thAcoes);
  }
});

function preencherFiltroCategorias() {
  const select = document.getElementById("filtroCategoria");
  StockFlowDB.categoriasUnicas().forEach((categoria) => {
    const opcao = document.createElement("option");
    opcao.value = categoria;
    opcao.textContent = categoria;
    select.appendChild(opcao);
  });
}

function obterProdutosFiltrados() {
  const termo = document.getElementById("campoBusca").value.trim().toLowerCase();
  const categoria = document.getElementById("filtroCategoria").value;

  return StockFlowDB.listarProdutos().filter((p) => {
    const combinaNome = p.nome.toLowerCase().includes(termo);
    const combinaCategoria = !categoria || p.categoria === categoria;
    return combinaNome && combinaCategoria;
  });
}

function renderizarProdutos() {
  const produtos = obterProdutosFiltrados();
  renderizarTabela(produtos);
}

function renderizarTabela(produtos) {
  const corpo = document.getElementById("corpoTabelaProdutos");
  const temColunaAdmin = sessaoAtual.tipo === "admin";
  const totalColunas = temColunaAdmin ? 10 : 8;

  if (produtos.length === 0) {
    corpo.innerHTML = `<tr><td colspan="${totalColunas}" class="estado-vazio">Nenhum produto encontrado.</td></tr>`;
    return;
  }

  corpo.innerHTML = produtos
    .map((p) => {
      const estoqueBaixo = p.quantidade < LIMITE_ESTOQUE_BAIXO;
      let linha = `
      <tr>
        <td>${p.nome}</td>
        <td>${p.codigoBarras ? p.codigoBarras : "-"}</td>
        <td><span class="badge">${p.categoria}</span></td>
        <td>${p.unidadePorTipo ?? "-"}</td>
        <td>${p.quantidade} ${estoqueBaixo ? '<span class="badge badge-perigo" style="margin-left:6px;">baixo</span>' : ""}</td>
        <td>${p.tipoProduto? p.tipoProduto.charAt(0).toUpperCase() + p.tipoProduto.slice(1): "-"}</td>
        <td>${formatarMoeda(p.preco)}</td>
        <td>${formatarData(p.dataCadastro)}</td>`;
      
      if (temColunaAdmin) {
        linha += `<td>${formatarCadastradoPor(p.cadastradoPor)}</td>`;
        linha += `<td class="acoes-tabela">${botaoExcluirProduto(p)}</td>`;
      }
      
      linha += `</tr>`;
      return linha;
    })
    .join("");
}

// Apenas o administrador pode excluir produtos do estoque.
function botaoExcluirProduto(produto) {
  if (sessaoAtual.tipo !== "admin") return "-";
  return `<button class="btn btn-perigo btn-pequeno" onclick="abrirModalExclusaoProduto(${produto.id}, '${produto.nome.replace(/'/g, "\\'")}')">Excluir</button>`;
}

/* ---------- Exclusão de produto ---------- */
function abrirModalExclusaoProduto(id, nome) {
  idProdutoParaExcluir = id;
  document.getElementById("textoModalExcluirProduto").textContent =
    `Tem certeza que deseja excluir "${nome}" do estoque?`;
  document.getElementById("modalExcluirProduto").classList.add("aberto");
}

function fecharModalExclusao() {
  idProdutoParaExcluir = null;
  document.getElementById("modalExcluirProduto").classList.remove("aberto");
}

function confirmarExclusaoProduto() {
  if (idProdutoParaExcluir === null) return;

  // TODO (backend futuro): fetch(`/api/produtos/${id}`, { method: 'DELETE' })
  StockFlowDB.excluirProduto(idProdutoParaExcluir);
  notificar("Produto excluído com sucesso.", "sucesso");

  fecharModalExclusao();
  preencherFiltroCategorias(); // pode ter mudado a lista de categorias disponíveis
  document.getElementById("filtroCategoria").innerHTML = '<option value="">Todas as categorias</option>';
  preencherFiltroCategorias();
  renderizarProdutos();
}
