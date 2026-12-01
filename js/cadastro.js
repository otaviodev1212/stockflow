/* ============================================================
   STOCKFLOW — cadastro.js
   Cadastro de novos produtos no estoque.
   Acessível tanto por administradores quanto por funcionários,
   já que cadastrar itens no estoque é uma função operacional.
   ============================================================ */

let sessaoLogada = null; // guardamos a sessão para usar no momento de salvar

document.addEventListener("DOMContentLoaded", () => {
  const sessao = protegerPagina(); // qualquer usuário logado
  if (!sessao) return;
  sessaoLogada = sessao;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  const paginaAtivaMenu = sessao.tipo === "admin" ? "produtos" : "cadastro";
  document.getElementById("menuDinamico").innerHTML = gerarMenuLateral(sessao.tipo, paginaAtivaMenu);

  // Sugere a data de hoje automaticamente, mas permite alterar.
  document.getElementById("dataProduto").value = new Date().toISOString().slice(0, 10);

  preencherCategoriasExistentes();

  // ✅ Controlar campo "Unidade" conforme o tipo selecionado
  const tipoProdutoSelect = document.getElementById("tipoProduto");
  const unidadeInput = document.getElementById("unidadePorTipoProduto");

  tipoProdutoSelect.addEventListener("change", () => {
    unidadeInput.disabled = false;
    unidadeInput.style.opacity = "1";
    unidadeInput.style.cursor = "auto";

  });

  document.getElementById("formProduto").addEventListener("submit", salvarProduto);
});

function preencherCategoriasExistentes() {
  const datalist = document.getElementById("listaCategorias");
  datalist.innerHTML = StockFlowDB.categoriasUnicas()
    .map((categoria) => `<option value="${categoria}"></option>`)
    .join("");
}

function salvarProduto(evento) {
  evento.preventDefault();

  const nome = document.getElementById("nomeProduto").value.trim();
  const categoria = document.getElementById("categoriaProduto").value.trim();
  const codigoBarras = document.getElementById("codigoBarrasProduto").value.trim();
  const quantidade = document.getElementById("quantidadeProduto").value;
  const tipoProduto = document.getElementById("tipoProduto").value;
  let unidadePorTipo = document.getElementById("unidadePorTipoProduto").value;
  const preco = document.getElementById("precoProduto").value;
  const dataCadastro = document.getElementById("dataProduto").value;

  if (!nome || !categoria || !tipoProduto || quantidade === "" || unidadePorTipo === "" || preco === "") {
    notificar("Preencha todos os campos obrigatórios.", "erro");
    return;
  }

  // ✅ Se tipo é "unidade", FORÇA unidadePorTipo ser 1
  if (tipoProduto === "unidade") {
    unidadePorTipo = 1;
  }

  // ✅ VALIDAÇÃO: Verificar se código já existe
  if (codigoBarras) {
    const produtosExistentes = StockFlowDB.listarProdutos();
    const codigoJaExiste = produtosExistentes.some(p => p.codigoBarras === codigoBarras);
    
    if (codigoJaExiste) {
      notificar(`❌ Já existe um produto com o código "${codigoBarras}".`, "erro");
      return;
    }
  }

  if (Number(quantidade) < 0 || Number(preco) < 0 || Number(unidadePorTipo) <= 0) {
    notificar("Quantidade e preço não podem ser negativos, e unidade deve ser maior que 0.", "erro");
    return;
  }

  // "cadastradoPor" é preenchido automaticamente com o nome de quem está
  // logado — o usuário não vê nem preenche esse campo manualmente.
  const cadastradoPor = sessaoLogada ? sessaoLogada.nome : null;

  // TODO (backend futuro): fetch('/api/produtos', { method: 'POST', body: ... })
  StockFlowDB.criarProduto({
    nome,
    categoria,
    codigoBarras,
    quantidade,
    tipoProduto,
    unidadePorTipo,
    preco,
    dataCadastro,
    cadastradoPor,
  });

  notificar(`Produto "${nome}" cadastrado com sucesso!`, "sucesso");

  // Volta para a listagem de produtos após um pequeno delay,
  // para o usuário conseguir ver a notificação de sucesso.
  setTimeout(() => {
    window.location.href = "produtos.html";
  }, 900);
}
