# Arquitetura e decisões técnicas

## Visão geral

```
Navegador ──► Express (server/index.js)
               ├─ /*            arquivos estáticos de site/
               ├─ /api/orcamento   ─► SMTP ─► EMAIL_COMERCIAL
               ├─ /api/curriculo   ─► SMTP ─► e-mail de recrutamento (+ anexo)
               ├─ /api/vagas       ◄─ server/data/vagas.json
               └─ /api/admin/*     (senha) ─► server/data/vagas.json
```

## Decisões e trade-offs

| Decisão | Por quê | Custo / limite |
|---|---|---|
| **HTML/CSS/JS puros**, sem framework nem bundler | Site institucional de 6 páginas; carregamento rápido, nenhuma dependência de build, fácil de manter por qualquer pessoa | Cabeçalho, rodapé e menu são montados por JS (`app.js`). Sem JS, o miolo das páginas aparece, mas sem menu. Para SEO o conteúdo principal está no HTML estático |
| **`pages/` → `site/`** via `tools/build.py` | Evita repetir o `<head>` em 7 arquivos | Dois diretórios para entender. Os gerados são versionados porque o servidor os serve direto |
| **Um servidor Node** em vez de funções serverless ou PHP | Mesmo deploy (Docker/Easypanel) que os outros projetos do estúdio; envio de e-mail com anexo e sessão de gestão exigem backend | Precisa de um processo Node rodando |
| **Vagas em arquivo JSON** | Poucas vagas, um único editor, zero infraestrutura | Não serve para várias instâncias ou muitas gravações simultâneas. Escrita é atômica (arquivo temporário + `rename`). Se crescer, migrar para SQLite/Postgres mantendo as mesmas rotas |
| **Currículo em memória, enviado por e-mail** | Não armazena dados pessoais no servidor (menor risco LGPD) | Se o SMTP falhar, o envio falha e o candidato tenta de novo. Nada fica guardado |
| **Sessão por cookie assinado (HMAC)** em vez de usuários/JWT | Um único perfil de gestão | Senha única compartilhada. Sem recuperação de senha, troca-se `ADMIN_PASSWORD` |
| **Limite de tentativas em memória** | Simples | Zera ao reiniciar e vale por instância |
| **Dependências mínimas** | Menos superfície de ataque e manutenção | `express`, `multer`, `nodemailer` (e `smtp-server` só para teste) |

## Segurança

- **Anexo:** extensão e **conteúdo** são conferidos (assinatura `%PDF-` ou ZIP com `word/`), limite de 5 MB, um arquivo por envio. O nome do arquivo enviado por e-mail é gerado pelo servidor.
- **Entrada:** campos são limpos e limitados; texto vai para o e-mail escapado em HTML (`esc`). Valores exibidos no site passam por escape antes de entrar no DOM.
- **Anti-spam:** campo oculto (honeypot) que descarta o envio sem avisar o robô; limite de 8 envios por IP a cada 10 min.
- **Gestão:** comparação de senha em tempo constante, cookie `HttpOnly` + `SameSite=Strict` + `Secure` (em HTTPS), expira em 8 h, rotas sob `/api/admin`.
- **Cabeçalhos:** `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`. `x-powered-by` desligado.
- **Segredos** só em variáveis de ambiente; `.env` está no `.gitignore`.
- **Confirmação honesta:** a mensagem de sucesso só aparece depois que o SMTP aceita o e-mail. Em falha, o usuário vê a mensagem de erro do briefing.

### Pontos de atenção
- A fonte (Schibsted Grotesk) é carregada do **Google Fonts**, o que envia o IP do visitante ao Google. Para eliminar isso (LGPD) e ganhar velocidade, hospede a fonte em `site/assets/fonts/` e troque o `<link>` em `pages/_head.html`.
- Não há CSP configurada: foi mantida a flexibilidade para embutir o feed e o vídeo. Defina uma CSP quando os domínios finais (feed, vídeo) estiverem fechados.
- A senha da gestão é única. Se mais pessoas passarem a gerir vagas, considere contas individuais.

## API

| Rota | Entrada | Resposta |
|---|---|---|
| `GET /api/health` | — | `{ok, envio:{orcamento, curriculo}, gestao}` |
| `POST /api/orcamento` | `multipart/form-data` com os campos do formulário | `{ok:true}` ou erro |
| `POST /api/curriculo` | `multipart/form-data` + arquivo `curriculo` | `{ok:true}` ou `{ok:false, campo, mensagem}` |
| `GET /api/vagas` | — | `{ok, vagas:[…]}` só abertas |
| `/api/admin/*` | JSON | ver [GESTAO-DE-VAGAS.md](GESTAO-DE-VAGAS.md) |

Códigos: `400` validação, `429` limite, `503` envio/gestão não configurados, `502` falha do SMTP.

## Front-end

| Arquivo | Responsabilidade |
|---|---|
| `config.js` | Dados públicos editáveis |
| `assets/app.js` | Cabeçalho/rodapé, WhatsApp flutuante, modo prévia, fotos/vídeo/redes, máscara e validação de formulários, envio |
| `assets/vagas.js` | Camada de vagas (servidor ou demonstração local) e página *Trabalhe conosco* |
| `assets/gestao.js` | Área de gestão |
| `assets/style.css` | Estilos (tokens no `:root`, mobile first no que importa) |

**Prévia sem servidor:** `app.js` consulta `/api/health`. Se não responder, os formulários explicam que o envio depende da configuração e **não simulam sucesso**.

**Acessibilidade:** link "pular para o conteúdo", foco visível, rótulos em todos os campos, erros ligados por `aria-describedby`, `role="status"` nas mensagens, alvos de toque de 44 px+, `prefers-reduced-motion`.

## Identidade visual

Fundo branco, tinta `#1f1d33` (do logotipo da Rio Tropical), vermelho `#d3242a` (Mimo) e amarelo `#efe31f` (Big), usados só como acento (a faixa de três cores). Logotipos recortados e convertidos em `site/assets/img/` (WebP para uso, PNG de reserva). Originais em `docs/briefing/logos-originais/`.
