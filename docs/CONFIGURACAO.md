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
| `midia.fotoDestaque`, `fotoHistoria`, `fotoEquipe` | `"/assets/img/fotos/destaque.webp"` | Fotografias reais |
| `midia.frota.*` | idem, uma por veículo | Foto de cada veículo em Serviços |
| `midia.videoInstitucional` | link YouTube/Vimeo ou `.mp4` | Habilita o vídeo em Nossa história |
| `api` | `""` (padrão) / `null` | `""` usa o mesmo domínio (`/api`). `null` desliga o servidor (prévia estática) |

### Instagram (6 últimos posts)

**Link de conexão (recomendado: ninguém precisa da senha do cliente)**

1. No [Meta for Developers](https://developers.facebook.com/apps), com a conta da Amplie, crie um app com o produto **Instagram → API com login do Instagram**. Em *Configurar login comercial*, cadastre a URL de redirecionamento `https://<domínio>/instagram/retorno` (uma por domínio: prévia e oficial).
2. Em **Funções do app → Testadores do Instagram**, adicione `riotropicaltransportes`. O cliente aceita em Instagram → Configurações → *Apps e sites* → *Convites de testador* (ou em instagram.com/accounts/manage_access).
3. No Portainer: `INSTAGRAM_API_MODE=legacy`, `INSTAGRAM_APP_ID` e `INSTAGRAM_APP_SECRET` (ID e chave secreta **do app do Instagram**). Pull and redeploy.
4. Mande ao cliente `https://<domínio>/instagram/conectar`. Ele abre no celular, entra no Instagram dele e toca em **Permitir**. O servidor só aceita a conta `INSTAGRAM_USERNAME` (padrão `riotropicaltransportes`), guarda o token no volume de dados e renova sozinho a cada 7 dias.
5. Confira `/api/health` (`instagram: true`) e a home. Se o token for revogado, basta mandar o link de novo.

**Unified Login** (novos apps da Meta)

1. Confirme o acesso administrativo ao portfólio empresarial que possui o perfil profissional `@riotropicaltransportes`.
2. No [Meta for Developers](https://developers.facebook.com/apps), selecione ou crie um app vinculado a um portfólio empresarial, com o caso de uso **Manage messaging & content on Instagram**. Abra **Customize → API setup with Unified login**.
3. Configure a autorização do perfil, com `instagram_basic` para leitura de perfil e publicações. Em desenvolvimento, adicione a conta como Instagram Tester, aceite o convite no Instagram e use **Generate token**. Para produção, conclua a autorização e a revisão/modo Live exigidos pela Meta para a conta. Siga o [guia oficial de Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started) para obter o Business Integration System User Access Token (SUAT).
4. Com o SUAT, consulte `GET https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username` usando o cabeçalho `Authorization: Bearer <TOKEN>`. Use o `id` do registro cujo `username` seja `riotropicaltransportes`, conforme a [documentação de autenticação](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication).
5. No Portainer, configure estas variáveis e recrie o contêiner para aplicar o ambiente:

   ```dotenv
   INSTAGRAM_API_MODE=unified
   INSTAGRAM_TOKEN=<SUAT>
   INSTAGRAM_ACCOUNT_ID=<ID_DO_PERFIL>
   ```

6. Confira `/api/health` (a configuração deve habilitar `instagram`) e `/api/instagram` (até 6 publicações da conta autorizada). Valide as imagens, miniaturas de Reels e links na home.

O site utiliza o token provisionado no ambiente. O prazo de validade do SUAT depende da configuração escolhida na Meta. Prefira um token sem expiração quando oferecido. Se houver expiração ou revogação, atualize o token no Portainer após a renovação ou reconexão pela Meta. O servidor não aplica a renovação do login antigo a esse tipo de token.

**Instagram Login legado**

Para um app existente que ainda usa `graph.instagram.com`, configure `INSTAGRAM_API_MODE=legacy` (padrão para instalações antigas) e mantenha `INSTAGRAM_TOKEN` com o token de 60 dias e permissão `instagram_business_basic`. Nesse modo, o servidor tenta renovar o token a cada 7 dias quando o feed é consultado. `INSTAGRAM_ACCOUNT_ID` pode ficar vazio.

Os dois modos retornam o mesmo formato de feed ao navegador e usam cache por 1 hora. Sem as variáveis necessárias, a home mostra apenas o cartão do perfil. Guarde tokens exclusivamente no ambiente do servidor.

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
| `INSTAGRAM_TOKEN` | sim, para o feed | SUAT no modo `unified`, ou token de longa duração com renovação em `DATA_DIR` no modo `legacy` |
| `INSTAGRAM_ACCOUNT_ID` | sim, no modo `unified` | ID numérico do perfil profissional retornado por `/me/assigned_instagram_accounts` |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | sim, para o link de conexão | App da Meta com Instagram Login; liga `/instagram/conectar` (modo `legacy`) |
| `INSTAGRAM_USERNAME` | não | Conta aceita pelo link (padrão `riotropicaltransportes`) |

**Regra "Sem preferência":** com endereço único de recrutamento, vai para ele. Sem ele, vai para todos os endereços por empresa configurados.

## Colocar no ar (checklist curto)

1. Preencher `.env` no servidor.
2. Preencher `site/config.js` com os dados validados.
3. Trocar `modo` para `"publico"`.
4. Revisar a [política de privacidade](../pages/privacidade.html) com o jurídico (CNPJs e encarregado).
5. Testar o envio real de orçamento e de currículo.

Veja o que falta em [PENDENCIAS.md](PENDENCIAS.md).
