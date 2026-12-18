# Deploy

O projeto roda como **um único serviço Node** que serve o site estático e a API. Não há banco de dados: as vagas ficam em `vagas.json`, no volume `dados`.

## Produção atual: Portainer no VPS da Amplie

- **Stack:** `riotropical-site` no Portainer (`portainer.ampliemarketing.com`), criada a partir deste repositório Git (`main`, arquivo `docker-compose.yml`).
- **Rede:** o Traefik da rede `web` cuida do HTTPS (Let's Encrypt, `myresolver`). O Cloudflare fica na frente (nuvem laranja), por isso `TRUST_PROXY=2`.
- **Endereços:**
  - Prévia: `https://riotropical.ampliemarketing.com` (DNS no Cloudflare, zona ampliemarketing.com)
  - Final: `https://riotropical.com.br` (`www` redireciona para sem www)
- **Variáveis:** definidas na tela da stack, no Portainer. A lista e a explicação de cada uma estão em [CONFIGURACAO.md](CONFIGURACAO.md) e em `server/.env.example`.

### Atualizar o site
1. Commit e push na `main`.
2. Portainer → Stacks → `riotropical-site` → **Pull and redeploy** (marque "Re-pull image" se quiser reconstruir do zero).
3. Confira `https://<domínio>/api/health`.

### Ligar o domínio final (quando o registro.br estiver acessível)
1. Recomendado: no Cloudflare, adicione a zona `riotropical.com.br` e troque os nameservers no registro.br pelos que o Cloudflare indicar. É o padrão dos outros sites do VPS e mantém `TRUST_PROXY=2` correto.
2. Crie os registros `A` de `riotropical.com.br` e `www` → `147.79.111.2`, com proxy ligado (nuvem laranja).
3. No Portainer, **Pull and redeploy** a stack para o Traefik emitir o certificado.
4. Se preferir usar o DNS do registro.br sem Cloudflare, aponte os mesmos registros `A` e mude `TRUST_PROXY` para `1` na stack.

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
