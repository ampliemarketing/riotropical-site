# Site institucional — Rio Tropical · Mimo · Big

Site institucional das empresas **Rio Tropical Transportes**, **Mimo Agência de Turismo Sociedade Unipessoal** e **Big Fretamento e Transportes Ltda.**, com apresentação da história, serviços e frota, pedido de orçamento, candidatura a vagas com envio de currículo e área restrita para gestão de vagas.

- Conteúdo 100% em português do Brasil, fundo branco, visual minimalista.
- Responsivo (celular, tablet e computador), sem framework de front-end e sem etapa de build obrigatória.
- Servidor Node/Express mínimo para envio de e-mails e vagas (sem banco de dados).

## Estrutura do repositório

```
.
├── site/                  Site publicado (HTML/CSS/JS estáticos)
│   ├── config.js          ★ Dados públicos editáveis (WhatsApp, redes, fotos, vídeo…)
│   ├── *.html             Páginas geradas a partir de pages/
│   └── assets/            style.css, app.js, vagas.js, gestao.js e imagens
├── server/                API + servidor estático (Node 20.12+)
│   ├── index.js           Rotas: orçamento, currículo, vagas, gestão
│   └── .env.example       ★ Variáveis de ambiente (SMTP, e-mails, senha)
├── pages/                 Fonte das páginas (corpo) + _head.html compartilhado
├── tools/build.js         Gera site/*.html, sitemap.xml e robots.txt a partir de pages/
├── tests/                 Teste ponta a ponta (Playwright) e SMTP local de teste
├── docs/                  Documentação e briefing original
├── Dockerfile             Deploy (Easypanel / qualquer host com Docker)
└── CHANGELOG.md
```

## Início rápido

```bash
cd server
npm install
cp .env.example .env     # preencha SMTP, e-mails e ADMIN_PASSWORD
npm start                # http://localhost:3000
```

Sem `.env`, o site abre normalmente; os formulários avisam que o envio ainda não está configurado.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md) | Todos os campos de `config.js` e do `.env`, e como publicar |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Deploy no Easypanel/Hostinger e Docker |
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Decisões técnicas, trade-offs, API e segurança |
| [docs/GESTAO-DE-VAGAS.md](docs/GESTAO-DE-VAGAS.md) | Uso da área restrita `/gestao.html` |
| [docs/TESTES.md](docs/TESTES.md) | Como rodar o teste ponta a ponta |
| [docs/PENDENCIAS.md](docs/PENDENCIAS.md) | Checklist do que falta para publicar |
| [docs/briefing/](docs/briefing/) | Briefing original, dados da frota e logotipos |

## Modo prévia x público

`site/config.js` tem `modo: "previa"` ou `"publico"`.

- **prévia:** itens pendentes (fotos, contatos, redes, vídeo, serviços da Rio Tropical e da Big) aparecem com contorno amarelo e rótulo "PENDENTE".
- **público:** esses itens ficam ocultos. Só o conteúdo validado aparece.

Para alternar sem editar o arquivo, use `?modo=publico` ou `?modo=previa` na URL.

## Editar páginas

As páginas em `site/*.html` são geradas. Edite o corpo em `pages/*.html` (as 2 primeiras linhas, iniciadas por `@@`, são título e descrição) e rode:

```bash
node tools/build.js
```

O `<head>` comum (fonte, favicon, meta tags) está em `pages/_head.html`. Os arquivos gerados em `site/` são versionados, porque o servidor os serve diretamente.

## Formulários e e-mails

| Formulário | Destino |
|---|---|
| Orçamento (`/contato.html`) | `EMAIL_COMERCIAL` |
| Currículo (`/trabalhe-conosco.html`) | `EMAIL_RECRUTAMENTO_<EMPRESA>` ou, se vazio, `EMAIL_RECRUTAMENTO` |

A confirmação de sucesso só aparece depois que o servidor SMTP aceita o e-mail. Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Licença

Projeto proprietário. Todos os direitos reservados. Logotipos e textos pertencem às respectivas empresas.
