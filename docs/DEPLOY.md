# Deploy

O projeto roda como **um único serviço Node** que serve o site estático e a API. Não há banco de dados: as vagas ficam em `vagas.json`, no volume `dados`.

## Produção atual: Portainer no VPS da Amplie

- **Stack:** `riotropical-site` no Portainer (`portainer.ampliemarketing.com`), criada a partir deste repositório Git (`main`, arquivo `docker-compose.yml`). O Portainer clona o repositório e constrói a imagem.
- **Rede:** o Traefik da rede `web` cuida do HTTPS (Let's Encrypt, `myresolver`). O DNS fica **sem proxy do Cloudflare** (nuvem cinza): o Traefik emite o certificado pelo desafio TLS-ALPN, que não passa pelo proxy do Cloudflare. Por isso `TRUST_PROXY=1`.
- **Endereços:**
  - Prévia: `https://riotropical.ampliemarketing.com` (DNS no Cloudflare, zona ampliemarketing.com, nuvem cinza)
  - Final: `https://riotropical.com.br` (`www` redireciona para sem www)
- **Variáveis:** definidas na tela da stack, no Portainer. A lista e a explicação de cada uma estão em [CONFIGURACAO.md](CONFIGURACAO.md) e em `server/.env.example`.

### Atualizar o site
1. Merge na `main` (via pull request).
2. Portainer → Stacks → `riotropical-site` → **Pull and redeploy**. Deixe "Re-pull image" desmarcado. O Compose usa `pull_policy: build` para reconstruir a imagem local a partir do Git.
3. Confira `https://<domínio>/api/health`.

### Ligar o domínio final (quando o registro.br estiver acessível)
1. No registro.br (ou no Cloudflare, se mover a zona para lá), crie os registros `A` de `riotropical.com.br` e `www` → `147.79.111.2`. No Cloudflare, deixe a **nuvem cinza** (DNS only).
2. Espere o DNS propagar (`nslookup riotropical.com.br` mostra `147.79.111.2`).
3. No Portainer, abra a stack `riotropical-site` e clique em **Pull and redeploy** para o Traefik emitir o certificado.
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

- **Conteúdo público** (contatos, redes, fotos): edite `site/config.js`, commit e redeploy. Ao mudar contatos, redes ou frota, atualize também `site/llms.txt` (resumo lido por IAs) e rode `node tools/build.js` (dados estruturados; o endereço fica em `tools/build.js`).
- **Textos/páginas:** edite `pages/`, rode `node tools/build.js`, commite `pages/` e `site/`.
- **Segredos:** só nas variáveis da stack. Nunca versione o `.env`.

## Backup

O único dado persistente é o volume `dados` da stack (`vagas.json`, `instagram.json` para o token legado e `instagram-unified.json` para a conexão via Unified Login). Inclua-o no backup do VPS e restrinja o acesso, pois contém credenciais.
