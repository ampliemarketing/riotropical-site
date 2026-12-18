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
1. Em [developers.facebook.com](https://developers.facebook.com), crie um app do tipo **Business** e adicione o produto **Instagram** (API com login do Instagram).
2. Em *Gerar tokens de acesso*, adicione a conta @riotropicaltransportes (precisa ser conta profissional) e gere o token.
3. Cole o token em `INSTAGRAM_TOKEN` no ambiente do servidor e reinicie. Confira em `/api/health` (`"instagram": true`) e em `/api/instagram`.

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
| `INSTAGRAM_TOKEN` | não | Token de longa duração da API do Instagram (login do Instagram, permissão `instagram_business_basic`). Mostra os 6 últimos posts na home. O servidor renova o token sozinho a cada 7 dias e guarda a versão renovada em `DATA_DIR`. Vazio = só o cartão com link do perfil |

**Regra "Sem preferência":** com endereço único de recrutamento, vai para ele. Sem ele, vai para todos os endereços por empresa configurados.

## Colocar no ar (checklist curto)

1. Preencher `.env` no servidor.
2. Preencher `site/config.js` com os dados validados.
3. Trocar `modo` para `"publico"`.
4. Revisar a [política de privacidade](../pages/privacidade.html) com o jurídico (CNPJs e encarregado).
5. Testar o envio real de orçamento e de currículo.

Veja o que falta em [PENDENCIAS.md](PENDENCIAS.md).
