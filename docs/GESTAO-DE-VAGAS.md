# Gestão de vagas

Área restrita em **`/gestao.html`** (não indexada por buscadores e sem link no site).

## Acesso
Informe a senha definida em `ADMIN_PASSWORD`. A sessão dura 8 horas e usa cookie `HttpOnly`/`SameSite=Strict`. Há limite de 8 tentativas de login por IP a cada 15 minutos.

## O que dá para fazer
| Ação | Efeito no site |
|---|---|
| **Cadastrar vaga** | Aparece em *Trabalhe conosco* com cargo, empresa, local e requisitos |
| **Editar** | Atualiza os dados da vaga |
| **Encerrar** | Remove da lista pública, mas mantém no cadastro |
| **Reabrir** | Volta a ser exibida |

Campos: cargo, empresa (Rio Tropical, Mimo ou Big), local de trabalho, regime (opcional), requisitos (um por linha), descrição e benefícios (opcionais).

Quando não há vaga aberta, o site exibe: *"No momento, estamos recebendo currículos para nosso banco de talentos…"*.

## Candidatura
Em cada vaga, **Ver detalhes** abre os requisitos e **Quero me candidatar** leva ao formulário já com vaga e empresa preenchidas. O formulário também aceita **Banco de talentos**.

## Modo demonstração
Sem servidor ativo (prévia estática), a gestão funciona só no navegador (`localStorage`) para demonstrar o fluxo. Nada é publicado. Com o servidor, a gestão exige senha e grava em `server/data/vagas.json`.

## API (referência)
Todas em `/api/admin/*`, exceto `/api/vagas` (pública).

| Método e rota | Descrição |
|---|---|
| `POST /admin/login` `{senha}` | Inicia sessão |
| `POST /admin/logout` | Encerra sessão |
| `GET /admin/me` | Verifica sessão |
| `GET /admin/vagas` | Lista todas |
| `POST /admin/vagas` | Cria |
| `PUT /admin/vagas/:id` | Edita |
| `POST /admin/vagas/:id/encerrar` · `/reabrir` | Altera status |
| `GET /vagas` | Vagas abertas (público) |
