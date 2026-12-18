# Deploy

O projeto roda como **um único serviço Node** que serve o site estático e a API. Não há banco de dados: as vagas ficam em `server/data/vagas.json`.

## Easypanel (Hostinger VPS)

1. Crie um **App** apontando para este repositório, com build pelo `Dockerfile` da raiz.
2. Em **Environment**, cadastre as variáveis de [`server/.env.example`](../server/.env.example) (veja [CONFIGURACAO.md](CONFIGURACAO.md)).
3. Em **Mounts**, crie um **volume** em `/app/server/data`. Sem ele, as vagas se perdem a cada novo deploy.
4. Em **Domains**, aponte o domínio para a porta `3000` e ative HTTPS.
5. Confirme com `GET https://seu-dominio/api/health`. A resposta mostra se o envio e a gestão estão configurados:

```json
{"ok":true,"envio":{"orcamento":true,"curriculo":true},"gestao":true}
```

> Atrás do proxy do Easypanel, mantenha `TRUST_PROXY=1`. Ele é necessário para que o limite de tentativas por IP funcione e para o cookie `Secure` da gestão.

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

## Atualizar o site

- **Conteúdo público** (contatos, redes, fotos): edite `site/config.js`, faça commit e redeploy.
- **Textos/páginas:** edite `pages/`, rode `python3 tools/build.py`, commite `pages/` e `site/`.
- **Segredos:** só no ambiente do servidor. Nunca versione o `.env`.

## Backup

Só há um dado persistente: `server/data/vagas.json`. Inclua o volume no backup do Easypanel/VPS.
