# Configuração

Há dois pontos de configuração, separados de propósito:

| Arquivo | O que guarda | Vai para o navegador? |
|---|---|---|
| `site/config.js` | Dados **públicos** (contatos exibidos, redes, fotos, vídeo) | Sim |
| `server/.env` | Segredos e destinos de e-mail (SMTP, senha da gestão) | **Não** |

Nunca coloque senhas ou e-mails internos de recrutamento em `config.js`.

## `site/config.js`

Campos vazios (`""`) são **pendentes**: aparecem destacados na prévia e ficam ocultos no modo público.

| Campo | Exemplo | Efeito |
|---|---|---|
| `modo` | `"previa"` / `"publico"` | Mostra ou oculta os itens pendentes |
| `anosDeHistoria` | `36` | Atualiza "36 anos" em todo o site |
| `contato.whatsappComercial` | `"5564999999999"` | Só dígitos, com DDI e DDD. Ativa o botão flutuante e os botões de WhatsApp |
| `contato.telefone` | `"(64) 3600-0000"` | Rodapé e página Contato |
| `contato.email` | `"contato@empresa.com.br"` | Idem (e-mail **exibido**, independe do `.env`) |
| `contato.endereco` / `mapaUrl` | texto / link do Google Maps | Idem |
| `whatsapp.rotulo` / `mensagem` | textos do briefing | Rótulo do botão e mensagem inicial |
| `redes.instagram`, `facebook`, `linkedin`, `youtube` | URL do perfil | Cartões de redes na home e links do rodapé |
| `midia.fotoDestaque`, `fotoHistoria`, `fotoEquipe` | `"/assets/img/fotos/destaque-v2.webp"` | Fotografias reais |
| `midia.frota.*` | idem, uma por veículo | Foto de cada veículo em Serviços |
| `midia.videoInstitucional` | link YouTube/Vimeo ou `.mp4` | Habilita o vídeo em Nossa história |
| `api` | `""` (padrão) / `null` | `""` usa o mesmo domínio (`/api`). `null` desliga o servidor (prévia estática) |

### Instagram (6 últimos posts)

**Link de conexão com Unified Login (recomendado)**

1. No [Meta for Developers](https://developers.facebook.com/apps), crie um app vinculado ao portfólio empresarial da Amplie com o caso de uso **Manage messaging & content on Instagram**. Abra **Customize → API setup with Unified login**.
2. Crie uma configuração de login de negócios compatível com Instagram. Habilite a permissão `instagram_basic`, que permite ler o perfil e as publicações, e as permissões obrigatórias da configuração. Selecione um token de usuário do sistema sem expiração, quando disponível. Copie o ID da configuração (`config_id`) e cadastre a URL de retorno `https://riotropical.ampliemarketing.com/instagram/retorno`. Ao mudar para o domínio oficial, cadastre a nova URL e atualize a variável correspondente.
3. Para testes, adicione a conta profissional como Instagram Tester e peça que aceite o convite no Instagram em **Configurações → Permissões de sites → Apps e sites → Convites de testador**. Para autorizar clientes externos sem função no app, a Meta exige acesso avançado às permissões e o modo Live. Confira os requisitos no [guia oficial](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started).
4. No Portainer, configure estas variáveis usando o ID e o segredo **do app da Meta** e recrie o contêiner:

   ```dotenv
   INSTAGRAM_API_MODE=unified
   INSTAGRAM_APP_ID=<META_APP_ID>
   INSTAGRAM_APP_SECRET=<META_APP_SECRET>
   INSTAGRAM_CONFIG_ID=<CONFIG_ID>
   INSTAGRAM_REDIRECT_URI=https://riotropical.ampliemarketing.com/instagram/retorno
   INSTAGRAM_USERNAME=riotropicaltransportes
   INSTAGRAM_TOKEN=
   INSTAGRAM_ACCOUNT_ID=
   ```

5. Envie ao responsável pelo Instagram o link `https://riotropical.ampliemarketing.com/instagram/conectar`. Ele poderá abrir pelo celular, entrar pelo Instagram ou Facebook e escolher o portfólio e o perfil profissional da Rio Tropical para autorizar. O servidor valida o perfil, testa a leitura das publicações e guarda o token e os IDs no volume `dados`.
6. Confira `/api/health` (`instagram: true`), `/api/instagram` e a grade da home. O SUAT mantém a validade definida na configuração da Meta. Caso expire ou seja revogado, envie o link de conexão novamente.

**Unified Login com token provisionado manualmente**

Como alternativa, obtenha um SUAT da Meta para o perfil autorizado e consulte `GET https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username` usando o cabeçalho `Authorization: Bearer <TOKEN>`. Use o `id` do registro cujo `username` seja `riotropicaltransportes`, conforme a [documentação de autenticação](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication). Configure no Portainer:

   ```dotenv
   INSTAGRAM_API_MODE=unified
   INSTAGRAM_TOKEN=<SUAT>
   INSTAGRAM_ACCOUNT_ID=<ID_DO_PERFIL>
   ```

Recrie o contêiner e valide o feed. Nesse modo, o token do ambiente é usado diretamente. Caso expire ou seja revogado, substitua-o no Portainer.

**Instagram Login legado**

Para um app existente que ainda usa `graph.instagram.com`, configure `INSTAGRAM_API_MODE=legacy` (padrão para instalações antigas) e mantenha `INSTAGRAM_TOKEN` com o token de 60 dias e permissão `instagram_business_basic`. O link também continua disponível com o ID e segredo **do app do Instagram** legado. Nesse modo, o servidor tenta renovar o token a cada 7 dias quando o feed é consultado. `INSTAGRAM_ACCOUNT_ID` pode ficar vazio.

Os dois modos retornam o mesmo formato de feed ao navegador e usam cache por 1 hora. Sem autorização, a home mostra apenas o cartão do perfil. Os tokens são mantidos no servidor ou no volume de dados.

### Fotografias
Coloque os arquivos em `site/assets/img/fotos/` e informe o caminho. Recomendado: WebP, ~1600 px de largura para o destaque e ~1000 px para frota e equipe. Isso mantém o carregamento rápido.

### Serviços da Rio Tropical e da Big
Estão como espaços editáveis em `pages/servicos.html`, marcados com `class="pend"`. Para publicar: preencha título e descrição, remova `pend pend--grid` e `data-pend-label`, e rode `node tools/build.js`.

## `server/.env`

Copie de `server/.env.example`.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PORT` | não | Porta (padrão `3000`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | sim, para enviar | Servidor SMTP. Hostinger: `smtp.hostinger.com`, `465`, `true` |
| `MAIL_FROM` | sim | Remetente. Use um endereço do domínio do SMTP |
| `EMAIL_COMERCIAL` | sim | Recebe os pedidos de orçamento |
| `EMAIL_RECRUTAMENTO` | uma das duas formas | Endereço único de recrutamento. O assunto identifica vaga e empresa |
| `EMAIL_RECRUTAMENTO_RIO_TROPICAL`, `_MIMO`, `_BIG` | opcional | Um endereço por empresa. O específico tem prioridade sobre o único |
| `ADMIN_PASSWORD` | sim, para a gestão | Senha de `/gestao.html`. Use uma senha longa |
| `SESSION_SECRET` | recomendado | Assina a sessão da gestão. Gere com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Se vazio, muda a cada reinício e derruba a sessão |
| `DATA_DIR` | não | Pasta das vagas (`./data`). No Docker: `/app/server/data` |
| `TRUST_PROXY` | não | Quantos proxies há antes do Node. `1` (padrão): só Traefik/Easypanel. `2`: Cloudflare com nuvem laranja + Traefik. `0`: Node exposto direto. Errar este número faz o limite de envios valer para o site inteiro |
| `INSTAGRAM_API_MODE` | não | `unified` para o Unified Login da Meta; `legacy` (padrão) para instalações com Instagram Login |
| `INSTAGRAM_TOKEN` | sim, se provisionado manualmente | SUAT no modo `unified`, ou token de longa duração com renovação em `DATA_DIR` no modo `legacy`. Vazio para usar o link de conexão |
| `INSTAGRAM_ACCOUNT_ID` | sim, se provisionado manualmente no modo `unified` | ID numérico retornado por `/me/assigned_instagram_accounts` |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | sim, para o link de conexão | ID e segredo do app da Meta (Unified Login) ou do app do Instagram (legado) |
| `INSTAGRAM_CONFIG_ID` | sim, para o link no modo `unified` | ID da configuração de Login para Negócios da Meta |
| `INSTAGRAM_REDIRECT_URI` | sim, para o link no modo `unified` | URL HTTPS de retorno cadastrada na Meta |
| `INSTAGRAM_USERNAME` | não | Conta aceita pelo link (padrão `riotropicaltransportes`) |

**Regra "Sem preferência":** com endereço único de recrutamento, vai para ele. Sem ele, vai para todos os endereços por empresa configurados.

## Colocar no ar (checklist curto)

1. Preencher `.env` no servidor.
2. Preencher `site/config.js` com os dados validados.
3. Trocar `modo` para `"publico"`.
4. Revisar a [política de privacidade](../pages/privacidade.html) com o jurídico (CNPJs e encarregado).
5. Testar o envio real de orçamento e de currículo.

Veja o que falta em [PENDENCIAS.md](PENDENCIAS.md).
