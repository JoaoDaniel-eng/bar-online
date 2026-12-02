# Bar On-line do Cruzeiro

Aplicação de delivery do Bar On-line do Cruzeiro, em Teresópolis. A loja permite consultar o cardápio e enviar pedidos; o painel reúne as ferramentas usadas na operação do bar.

## Como rodar

Você precisa do Node.js 20 ou mais recente e de um banco PostgreSQL. Copie `.env.example` para `.env` e preencha os dados do banco e as credenciais. Depois, instale as dependências e inicie o servidor:

```sh
cp .env.example .env
npm install
npm start
```

A loja abre em `http://localhost:3000` e o painel em `http://localhost:3000/admin`. Na primeira inicialização, o servidor cria as tabelas necessárias e inclui o catálogo inicial se o banco ainda não tiver produtos.

## Configuração

- `DATABASE_URL`: endereço de conexão PostgreSQL.
- `ADMIN_PASSWORD`: senha usada para entrar no painel.
- `SESSION_SECRET`: segredo aleatório usado para assinar sessões. Defina um valor próprio, diferente da senha do painel.
- `WHATSAPP_NUMBER`: número do bar com DDI e DDD, só com algarismos.
- `STORE_NAME`: nome exibido pela loja.

Não envie o `.env` ao GitHub. Em produção, configure essas variáveis no serviço de hospedagem e use HTTPS para que a instalação como PWA funcione corretamente.

## Organização

- `src/server.js`: servidor Express, API e inicialização do banco.
- `src/`: módulos de catálogo, clientes, cupons, estoque, caixa, funcionamento e backup.
- `public/`: páginas, estilos, scripts e recursos da loja e do painel.
- `render.yaml`: configuração de implantação no Render.

Os estilos e scripts da loja ficam em `public/css/` e `public/js/`; as páginas HTML concentram a estrutura de cada tela.

## Catálogo e fotos

O catálogo inicial está em `src/catalogo.js`. Para substituir os produtos e marcas do banco por esse catálogo, rode:

```sh
npm run catalogo
```

Esse comando apaga e recria os produtos e as marcas cadastrados. Faça um backup antes de usá-lo em um banco com dados reais.

As fotos enviadas pelo painel ficam no banco. Também é possível incluir arquivos em `public/produtos/` e `public/brands/`, usando nomes minúsculos, sem acentos e com hífens, como `heineken-long-neck.jpg`. Rode `npm run fotos` para gerar uma lista dos produtos e marcas sem imagem.

## Implantação no Render

Crie um Web Service conectado ao repositório. Use `npm install` como comando de build e `npm start` para iniciar. Cadastre no painel do Render as mesmas variáveis descritas acima. `SESSION_SECRET` pode ser gerado pelo próprio Render.

## Testes

```sh
npm test
```
