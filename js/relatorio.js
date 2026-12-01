/* ============================================================
   STOCKFLOW — relatorio.js
   Monta o resumo do estoque e gera o relatório em PDF (jsPDF).
   A coluna "Cadastrado por" só é exibida para administradores.
   ============================================================ */

let sessaoRelatorio = null;

document.addEventListener("DOMContentLoaded", () => {
  const sessao = protegerPagina();
  if (!sessao) return;
  sessaoRelatorio = sessao;

  preencherUsuarioSidebar(sessao);
  ativarLogout();
  ativarMenuMobile();

  document.getElementById("menuDinamico").innerHTML = gerarMenuLateral(sessao.tipo, "relatorio");

  // Administrador vê uma coluna extra com quem cadastrou cada produto.
  if (sessao.tipo === "admin") {
    const cabecalho = document.getElementById("linhaCabecalhoRelatorio");
    const th = document.createElement("th");
    th.textContent = "Cadastrado por";
    cabecalho.appendChild(th);
  }

  // O rótulo "Total geral" precisa ocupar todas as colunas antes da última.
  const totalColunas = document.getElementById("linhaCabecalhoRelatorio").children.length;
  document.getElementById("rodapeRotuloTotal").setAttribute("colspan", totalColunas - 1);

  renderizarRelatorio();

  document.getElementById("btnGerarPdf").addEventListener("click", gerarPdf);
});

function ehAdmin() {
  return sessaoRelatorio && sessaoRelatorio.tipo === "admin";
}

function renderizarRelatorio() {
  const produtos = StockFlowDB.listarProdutos();

  const totalQuantidade = produtos.reduce((soma, p) => soma + p.quantidade, 0);
  const valorTotal = produtos.reduce((soma, p) => soma + p.quantidade * p.preco, 0);

  document.getElementById("resumoTotalProdutos").textContent = produtos.length;
  document.getElementById("resumoTotalQuantidade").textContent = totalQuantidade;
  document.getElementById("resumoValorTotal").textContent = formatarMoeda(valorTotal);
  document.getElementById("rodapeValorTotal").textContent = formatarMoeda(valorTotal);

  const corpo = document.getElementById("corpoTabelaRelatorio");
  const totalColunas = document.getElementById("linhaCabecalhoRelatorio").children.length;

  if (produtos.length === 0) {
    corpo.innerHTML = `<tr><td colspan="${totalColunas}" class="estado-vazio">Nenhum produto cadastrado para gerar relatório.</td></tr>`;
    return;
  }

  corpo.innerHTML = produtos
    .map(
      (p) => `
      <tr>
        <td>${p.nome}</td>
        <td>${p.codigoBarras ? p.codigoBarras : "-"}</td>
        <td>${p.categoria}</td>
        <td>${p.unidadePorTipo ?? "-"}</td>
        <td>${p.quantidade}</td>
        <td>${p.tipoProduto? p.tipoProduto.charAt(0).toUpperCase() + p.tipoProduto.slice(1): "-"}</td>
        <td>${formatarMoeda(p.preco)}</td>
        <td>${formatarMoeda(p.quantidade * p.preco)}</td>
        ${ehAdmin() ? `<td>${formatarCadastradoPor(p.cadastradoPor)}</td>` : ""}
      </tr>`
    )
    .join("");
}

/* ---------- Geração do PDF ---------- */
function gerarPdf() {
  const produtos = StockFlowDB.listarProdutos();

  if (produtos.length === 0) {
    notificar("Não há produtos para incluir no relatório.", "erro");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const dataEmissao = new Date().toLocaleDateString("pt-BR");
  const totalQuantidade = produtos.reduce((soma, p) => soma + p.quantidade, 0);
  const valorTotal = produtos.reduce((soma, p) => soma + p.quantidade * p.preco, 0);

  // Cabeçalho do documento
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("StockFlow — Relatório de Estoque", 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Emitido em ${dataEmissao}`, 14, 27);

  // Resumo
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Produtos cadastrados: ${produtos.length}`, 14, 38);
  doc.text(`Quantidade total em estoque: ${totalQuantidade}`, 14, 45);
  doc.text(`Valor total em estoque: ${formatarMoeda(valorTotal)}`, 14, 52);

  // Colunas do PDF acompanham as da tela: "Cadastrado por" só para admin.
  const cabecalhoTabela = ["Produto", "Código de barras", "Categoria", "Quantidade", "Tipo", "Por tipo", "Preço unit.", "Valor total"];
  if (ehAdmin()) cabecalhoTabela.push("Cadastrado por");

  const linhasTabela = produtos.map((p) => {
    const linha = [
      p.nome,
      p.codigoBarras ? p.codigoBarras : "-",
      p.categoria,
      String(p.quantidade),
      p.tipoProduto || "unidade",
      String(p.unidadePorTipo || "1"),
      formatarMoeda(p.preco),
      formatarMoeda(p.quantidade * p.preco),
    ];
    if (ehAdmin()) linha.push(formatarCadastradoPor(p.cadastradoPor));
    return linha;
  });

  // Tabela detalhada (plugin autoTable)
  doc.autoTable({
    startY: 60,
    head: [cabecalhoTabela],
    body: linhasTabela,
    theme: "striped",
    headStyles: { fillColor: [56, 189, 248], textColor: [4, 18, 28] },
    styles: { fontSize: 9 },
  });

  doc.save(`relatorio-stockflow-${new Date().toISOString().slice(0, 10)}.pdf`);
  notificar("Relatório em PDF gerado com sucesso!", "sucesso");
}
