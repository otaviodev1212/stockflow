# StockFlow — Sistema de Controle de Estoque

Frontend funcional completo, pronto para uso e preparado para futura integração com um backend (Flask + SQLite).

## Dados Armazenados

> Os dados são salvos no `localStorage` do navegador em formato JSON (chaves `stockflow_usuarios` e `stockflow_produtos`), simulando um banco de dados. Cada navegador/perfil mantém seus próprios dados.

## Estrutura de pastas

```
StockFlow/
└── frontend/
    ├── index.html          → Login
    ├── dashboard.html      → Painel do funcionário
    ├── admin.html          → Painel do administrador
    ├── pages/
    │   ├── usuarios.html   → Gerenciar usuários (admin)
    │   ├── cadastro.html   → Cadastrar produtos
    │   ├── produtos.html   → Lista de produtos
    │   ├── pesquisa.html   → Pesquisa avançada
    │   └── relatorio.html  → Relatórios + exportação em PDF
    ├── css/
    │   ├── style.css       → Design system (tema dark)
    │   └── relatorio.css   → Estilos específicos de relatório/impressão
    ├── js/
    │   ├── storage.js      → Camada de dados (localStorage) + helpers de UI
    │   ├── login.js, admin.js, dashboard.js, usuarios.js,
    │   │   cadastro.js, produtos.js, pesquisa.js, relatorio.js
    └── assets/
        ├── logo.png
        ├── imagens/
        └── icones/
```

## Regras de negócio já implementadas

- Login diferencia **admin** e **funcionário**, redirecionando para o painel correto.
- O administrador principal (`admin`) **não pode ser excluído**.
- Apenas administradores acessam **Usuários**; funcionários não veem funções administrativas.
- Produtos podem ser cadastrados por admin e funcionário; a **exclusão** de produtos é restrita ao admin.
- Relatório calcula total de produtos, quantidade total e valor total do estoque, com botão **Gerar PDF** (usa a biblioteca jsPDF, carregada via CDN).

## Preparado para o backend (Flask + SQLite)

Toda a lógica de dados está isolada em `js/storage.js`, no objeto `StockFlowDB`. Cada função já tem um comentário `// TODO (backend futuro):` indicando exatamente qual chamada `fetch()` deverá substituí-la, por exemplo:

```js
// Hoje:
StockFlowDB.criarProduto({ nome, categoria, quantidade, preco, dataCadastro });

// Amanhã (com Flask):
await fetch('/api/produtos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nome, categoria, quantidade, preco, dataCadastro })
});
```

Como nenhuma página chama `localStorage` diretamente (tudo passa por `StockFlowDB`), a migração para uma API real deve exigir alterações apenas dentro de `storage.js`.

## Tecnologias

HTML5, CSS3 e JavaScript puro (sem frameworks), com design responsivo em tema dark inspirado em dashboards SaaS.
