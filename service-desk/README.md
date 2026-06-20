# Gestão de Contratos

Aplicação web estática em HTML, CSS e JavaScript para cadastro de contratos, consulta de vencimentos e acompanhamento de indicadores.

## Como abrir sem servidor

Este projeto não precisa de servidor local, Node.js, Python ou instalação de dependências.

Opção mais simples:

1. Dê dois cliques no arquivo `abrir-service-desk.bat`.
2. O navegador padrão abrirá o arquivo `index.html`.

Também é possível abrir diretamente o arquivo `index.html` com dois cliques.

## Funcionalidades

- Aba de entrada de dados para cadastrar ID do contrato, início da obra, prazo de vigência ou data de fim, área, escopo e prazo de pagamento.
- Cálculo automático do vencimento com a regra: fim da obra + prazo de pagamento + 10% em dias.
- Lista de contratos com filtros.
- Tela de vencimentos com tabela consolidada.
- Resumo com indicadores por área.
- Persistência simples usando `localStorage`.

## Arquivos principais

- `index.html`: estrutura das abas e telas.
- `styles.css`: aparência do aplicativo.
- `app.js`: regras de interação, cálculo e persistência local.
- `abrir-service-desk.bat`: atalho para abrir o app no navegador sem subir servidor.
