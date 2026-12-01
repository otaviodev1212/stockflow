/* ============================================================
   STOCKFLOW — storage.js
   ------------------------------------------------------------
   Camada de acesso a dados do frontend.
   Hoje os dados ficam salvos no localStorage do navegador em
   formato JSON (chaves "stockflow_usuarios" e "stockflow_produtos").

   IMPORTANTE (preparação para o backend):
   Todas as funções aqui (StockFlowDB.*) já são pensadas para,
   no futuro, virarem chamadas fetch() para uma API Flask + SQLite.
   Ou seja: quando o backend existir, basta reescrever o CORPO
   destas funções para chamar a API (ex.: fetch('/api/produtos')),
   sem precisar alterar as páginas que já consomem StockFlowDB.
   ============================================================ */

const StockFlowDB = (() => {
  const CHAVE_USUARIOS = "stockflow_usuarios";
  const CHAVE_PRODUTOS = "stockflow_produtos";
  const CHAVE_SESSAO = "stockflow_sessao";

  /* ---------- Dados iniciais (seed) ----------
Simula o "banco de dados" em JSON na primeira execução.
     Em produção isto viria de um arquivo/rota como /api/seed. */
  const usuariosSeed = [
    {
      id: 1,
      nome: "Administrador Geral",
      usuario: "admin",
      email: "admin@paiva.com",
      senha: "admin123",
      cargo: "Gerente",
      tipo: "admin",
      principal: true,
      criadoEm: new Date().toISOString(),
    },
  ];

  const produtosSeed = [];

  /* ---------- Inicialização ---------- */
  function iniciar() {
    if (!localStorage.getItem(CHAVE_USUARIOS)) {
      localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(usuariosSeed));
    }
    if (!localStorage.getItem(CHAVE_PRODUTOS)) {
      localStorage.setItem(CHAVE_PRODUTOS, JSON.stringify(produtosSeed));
    }
  }

  function lerJSON(chave) {
    try {
      return JSON.parse(localStorage.getItem(chave)) || [];
    } catch (erro) {
      console.error(`Erro ao ler ${chave}:`, erro);
      return [];
    }
  }

  function salvarJSON(chave, dados) {
    localStorage.setItem(chave, JSON.stringify(dados));
  }

  function proximoId(lista) {
    return lista.length ? Math.max(...lista.map((item) => item.id)) + 1 : 1;
  }

  /* ============================================================
USUÁRIOS
     ============================================================ */
  function listarUsuarios() {
    return lerJSON(CHAVE_USUARIOS);
  }

  function buscarUsuarioPorCredenciais(usuarioOuEmail, senha) {
    // Permite login com usuário OU email (com fallback para usuários criados antes do email)
    return listarUsuarios().find((u) => {
      const matchUsuario = u.usuario && u.usuario.toLowerCase() === usuarioOuEmail.toLowerCase();
      const matchEmail = u.email && u.email.toLowerCase() === usuarioOuEmail.toLowerCase();
      return (matchUsuario || matchEmail) && u.senha === senha;
    });
  }

  function usuarioExiste(usuario) {
    return listarUsuarios().some(
      (u) => u.usuario.toLowerCase() === usuario.toLowerCase()
    );
  }

  function criarFuncionario({ nome, usuario, email, senha, cargo }) {
    const usuarios = listarUsuarios();
    const novo = {
      id: proximoId(usuarios),
      nome,
      usuario,
      email,
      senha,
      cargo,
      tipo: "funcionario",
      principal: false,
      criadoEm: new Date().toISOString(),
    };
    usuarios.push(novo);
    salvarJSON(CHAVE_USUARIOS, usuarios);
    return novo;
  }

  function excluirUsuario(id) {
    const usuarios = listarUsuarios();
    const alvo = usuarios.find((u) => u.id === id);
    if (!alvo) return { ok: false, motivo: "Usuário não encontrado." };
    if (alvo.principal) {
      return { ok: false, motivo: "Não é possível excluir o administrador principal." };
    }
    salvarJSON(CHAVE_USUARIOS, usuarios.filter((u) => u.id !== id));
    return { ok: true };
  }

  /* ============================================================
PRODUTOS
     ============================================================ */
  function listarProdutos() {
    return lerJSON(CHAVE_PRODUTOS);
  }

  function criarProduto({
  nome,
  categoria,
  codigoBarras,
  quantidade,
  tipoProduto,
  unidadePorTipo,
  preco,
  dataCadastro,
  cadastradoPor
}) {
  const produtos = listarProdutos();

  const novo = {
    id: proximoId(produtos),
    nome,
    categoria,
    codigoBarras: codigoBarras || "",
    quantidade: Number(quantidade),
    tipoProduto: tipoProduto || "",
    unidadePorTipo: Number(unidadePorTipo),
    preco: Number(preco),
    dataCadastro: dataCadastro || new Date().toISOString().slice(0, 10),
    cadastradoPor: cadastradoPor || null,
  };

  produtos.push(novo);
  salvarJSON(CHAVE_PRODUTOS, produtos);

  return novo;
}


  function excluirProduto(id) {
    const produtos = listarProdutos().filter((p) => p.id !== id);
    salvarJSON(CHAVE_PRODUTOS, produtos);
    return { ok: true };
  }

  function atualizarProduto(id, dados) {
    const produtos = listarProdutos();
    const indice = produtos.findIndex((p) => p.id === id);
    if (indice === -1) return { ok: false };
    produtos[indice] = { ...produtos[indice], ...dados };
    salvarJSON(CHAVE_PRODUTOS, produtos);
    return { ok: true, produto: produtos[indice] };
  }

  function categoriasUnicas() {
    return [...new Set(listarProdutos().map((p) => p.categoria))].sort();
  }

  /* ============================================================
     SESSÃO (usuário logado no momento)
     ============================================================ */
  function salvarSessao(usuario) {
    sessionStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({
        id: usuario.id,
        nome: usuario.nome,
        usuario: usuario.usuario,
        tipo: usuario.tipo,
        cargo: usuario.cargo,
      })
    );
  }

  function sessaoAtual() {
    try {
      return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
    } catch {
      return null;
    }
  }

  function encerrarSessao() {
    sessionStorage.removeItem(CHAVE_SESSAO);
  }

  /* API pública do módulo */
  return {
    iniciar,
    // usuários
    listarUsuarios,
    buscarUsuarioPorCredenciais,
    usuarioExiste,
    criarFuncionario,
    excluirUsuario,
    // produtos
    listarProdutos,
    criarProduto,
    excluirProduto,
    atualizarProduto,
    categoriasUnicas,
    // sessão
    salvarSessao,
    sessaoAtual,
    encerrarSessao,
  };
})();

/* ============================================================
   HELPERS DE INTERFACE (compartilhados entre páginas)
   ============================================================ */

// Redireciona para o login se não houver sessão ativa.
// Se "tipoExigido" for informado, garante que o usuário logado é daquele tipo.
function protegerPagina(tipoExigido) {
  const sessao = StockFlowDB.sessaoAtual();
  if (!sessao) {
    window.location.href = caminhoRaiz() + "index.html";
    return null;
  }
  if (tipoExigido && sessao.tipo !== tipoExigido) {
    // Usuário logado, mas sem permissão: manda para o painel correto dele.
    window.location.href =
      caminhoRaiz() + (sessao.tipo === "admin" ? "admin.html" : "dashboard.html");
    return null;
  }
  return sessao;
}

// Descobre o prefixo relativo até a raiz do /frontend, já que
// algumas páginas ficam dentro de /pages/.
function caminhoRaiz() {
  return window.location.pathname.includes("/pages/") ? "../" : "";
}

// Preenche os dados do usuário logado no cartão da sidebar.
function preencherUsuarioSidebar(sessao) {
  const nomeEl = document.querySelector("[data-usuario-nome]");
  const cargoEl = document.querySelector("[data-usuario-cargo]");
  const avatarEl = document.querySelector("[data-usuario-avatar]");
  if (nomeEl) nomeEl.textContent = sessao.nome;
  if (cargoEl) cargoEl.textContent = sessao.tipo === "admin" ? "Administrador" : sessao.cargo;
  if (avatarEl) avatarEl.textContent = sessao.nome.charAt(0).toUpperCase();
}

// Monta o menu lateral de acordo com o tipo de usuário logado.
// Usado nas páginas que são compartilhadas entre admin e funcionário
// (produtos, pesquisa, relatório, cadastro), já que cada perfil enxerga
// um conjunto diferente de opções.
function gerarMenuLateral(tipo, paginaAtiva) {
  const raiz = tipo === "admin" ? "../admin.html" : "../dashboard.html";

  const itensAdmin = [
    { chave: "dashboard", href: raiz, texto: "Dashboard", icone: "grade" },
    { chave: "usuarios", href: "usuarios.html", texto: "Usuários", icone: "usuarios" },
    { chave: "produtos", href: "produtos.html", texto: "Estoque", icone: "caixa" },
    { chave: "relatorio", href: "relatorio.html", texto: "Relatórios", icone: "relatorio" },
  ];

  const itensFuncionario = [
    { chave: "dashboard", href: raiz, texto: "Dashboard", icone: "grade" },
    { chave: "produtos", href: "produtos.html", texto: "Produtos", icone: "caixa" },
    { chave: "cadastro", href: "cadastro.html", texto: "Novo Produto", icone: "novo" },
  ];

  const icones = {
    grade: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5"/><circle cx="17.5" cy="8.5" r="2.5"/><path d="M21.5 20c0-2.8-1.7-5.1-4.2-6"/>',
    caixa: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    relatorio: '<path d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/>',
    busca: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    novo: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  };

  const itens = tipo === "admin" ? itensAdmin : itensFuncionario;

  return itens
    .map(
      (item) => `
      <a href="${item.href}" class="${item.chave === paginaAtiva ? "ativo" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icones[item.icone]}</svg>
        ${item.texto}
      </a>`
    )
    .join("");
}

// Liga o botão de logout de qualquer página.
function ativarLogout() {
  document.querySelectorAll("[data-logout]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      StockFlowDB.encerrarSessao();
      window.location.href = caminhoRaiz() + "index.html";
    });
  });
}

// Liga o menu hamburguer (sidebar retrátil no mobile).
function ativarMenuMobile() {
  const botao = document.querySelector("[data-abrir-menu]");
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.querySelector("[data-overlay-sidebar]");
  if (!botao || !sidebar || !overlay) return;

  const abrir = () => {
    sidebar.classList.add("aberta");
    overlay.classList.add("visivel");
  };
  const fechar = () => {
    sidebar.classList.remove("aberta");
    overlay.classList.remove("visivel");
  };

  botao.addEventListener("click", abrir);
  overlay.addEventListener("click", fechar);
  // fecha o menu ao navegar (melhora a experiência no celular)
  sidebar.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
}

// Mostra uma notificação (toast) temporária no canto da tela.
function notificar(mensagem, tipo = "info") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${tipo}`;
  toast.textContent = mensagem;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// Formata número para Real brasileiro.
function formatarMoeda(valor) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Formata data ISO (AAAA-MM-DD) para o padrão brasileiro.
function formatarData(dataIso) {
  if (!dataIso) return "-";
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Produtos cadastrados antes desta funcionalidade existir (ou sem sessão
// identificada no momento do cadastro) não têm "cadastradoPor" salvo.
function formatarCadastradoPor(cadastradoPor) {
  return cadastradoPor && cadastradoPor.trim() ? cadastradoPor : "Não informado";
}

// Roda a inicialização do "banco" assim que este script carrega,
// em qualquer página do sistema.
StockFlowDB.iniciar();
