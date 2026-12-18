# Deploy

O projeto roda como **um único serviço Node** que serve o site estático e a API. Não há banco de dados: as vagas ficam em `vagas.json`, no volume `dados`.

## Produção atual: Portainer no VPS da Amplie

- **Stack:** `riotropical-site` no Portainer (`portainer.ampliemarketing.com`), editor web com o conteúdo de `docker-compose.yml` (sem a linha `build`), usando a imagem local `riotropical-site:latest`.
- **Rede:** o Traefik da rede `web` cuida do HTTPS (Let's Encrypt, `myresolver`). O DNS fica **sem proxy do Cloudflare** (nuvem cinza): o Traefik emite o certificado pelo desafio TLS-ALPN, que não passa pelo proxy do Cloudflare. Por isso `TRUST_PROXY=1`.
- **Endereços:**
  - Prévia: `https://riotropical.ampliemarketing.com` (DNS no Cloudflare, zona ampliemarketing.com, nuvem cinza)
  - Final: `https://riotropical.com.br` (`www` redireciona para sem www)
- **Variáveis:** definidas na tela da stack, no Portainer. A lista e a explicação de cada uma estão em [CONFIGURACAO.md](CONFIGURACAO.md) e em `server/.env.example`.

### Atualizar o site
Hoje a imagem é construída a partir de um pacote enviado ao Portainer, porque a conta do GitHub usada no deploy não tinha permissão de push. Quando o repositório puder receber push, troque para uma stack Git (mesmo modelo da `fortlog-site`) e use **Pull and redeploy**.

Até lá:
1. Gere o pacote: `git archive --format=tar -o rt.tar HEAD Dockerfile .dockerignore server/package.json server/package-lock.json server/index.js site`
2. Portainer → Images → **Build a new image** → aba *Upload* → envie `rt.tar` com o nome `riotropical-site:latest`.
3. Stacks → `riotropical-site` → **Update the stack** com "Re-pull image" desmarcado, para recriar o container com a nova imagem.
4. Confira `https://<domínio>/api/health`.

### Ligar o domínio final (quando o registro.br estiver acessível)
1. No registro.br (ou no Cloudflare, se mover a zona para lá), crie os registros `A` de `riotropical.com.br` e `www` → `147.79.111.2`. No Cloudflare, deixe a **nuvem cinza** (DNS only).
2. Espere o DNS propagar (`nslookup riotropical.com.br` mostra `147.79.111.2`).
3. No Portainer, abra a stack `riotropical-site` e clique em **Update the stack** (sem mudar nada) para o Traefik emitir o certificado.
4. Se um dia ligar a nuvem laranja, o certificado não renova sozinho (o desafio TLS-ALPN não passa pelo proxy) e `TRUST_PROXY` precisa ir para `2`.

## Docker local

```bash
docker build -t riotropical-site .
docker run --rm -p 3000:3000 --env-file server/.env -v rt-data:/app/server/data riotropical-site
```

## Sem Docker

```bash
cd server && npm ci --omit=dev && npm start
```

Use um gerenciador de processos (systemd, pm2) e um proxy reverso com HTTPS (nginx, Caddy).

## Atualizar conteúdo

- **Conteúdo público** (contatos, redes, fotos): edite `site/config.js`, commit e redeploy.
- **Textos/páginas:** edite `pages/`, rode `node tools/build.js`, commite `pages/` e `site/`.
- **Segredos:** só nas variáveis da stack. Nunca versione o `.env`.

## Backup

O único dado persistente é o volume `dados` da stack (`vagas.json` e o token renovado do Instagram). Inclua-o no backup do VPS.
