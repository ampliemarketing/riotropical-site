# Pendências para publicar

Atualizado em 18/12/2026. Itens vazios em `site/config.js` ficam ocultos no modo público. Para revê-los destacados, abra o site com `?modo=previa`.

## Feito
- [x] WhatsApp comercial, telefone e endereço (com link do mapa)
- [x] Instagram (único perfil exibido) e grade dos 6 últimos posts (falta o token, abaixo)
- [x] Foto de destaque, foto da equipe, vista aérea em Nossa história
- [x] Fotos do ônibus rodoviário, micro-ônibus, van e double decker
- [x] Vídeo institucional (clipe do double decker, em loop e sem áudio)
- [x] `modo: "publico"`
- [x] Deploy no VPS (Portainer + Traefik), prévia em https://riotropical.ampliemarketing.com
- [x] SEO básico: `robots.txt`, `sitemap.xml`, canonical e imagem de compartilhamento (`og.jpg`)

## Depende de você

### Para os formulários enviarem e-mail (o site já está no ar sem isso, mas os formulários respondem "não foi possível enviar")
- [ ] Conta de e-mail de envio (ex.: `site@riotropical.com.br` na Hostinger): `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
- [ ] `EMAIL_COMERCIAL` (recebe os orçamentos)
- [ ] E-mail(s) de recrutamento: um único ou um por empresa
- [ ] E-mail comercial **exibido** no site (`contato.email` em `config.js`), se quiser mostrar

### Instagram
- [ ] Caminho recomendado: link de conexão (`/instagram/conectar`), passo a passo em [CONFIGURACAO.md](CONFIGURACAO.md#instagram-6-últimos-posts). Alternativa abaixo.
- [ ] Obter acesso ao perfil profissional `@riotropicaltransportes` no portfólio empresarial da Meta.
- [ ] Configurar o Unified Login e obter o SUAT (`INSTAGRAM_TOKEN`) e o ID do perfil (`INSTAGRAM_ACCOUNT_ID`). Ativar `INSTAGRAM_API_MODE=unified` no Portainer e validar os 6 posts na home (passo a passo em [CONFIGURACAO.md](CONFIGURACAO.md#instagram-6-últimos-posts)).

### Domínio
- [ ] Hoje `riotropical.com.br` está no Cloudflare de **outra conta** (responde página vazia). Descobrir quem administra e, no registro.br, trocar os nameservers ou apontar o DNS
- [ ] Registro.br: apontar `riotropical.com.br` e `www` para `147.79.111.2`, sem proxy do Cloudflare (passo a passo em [DEPLOY.md](DEPLOY.md))
- [ ] Depois do DNS: Portainer → stack `riotropical-site` → Pull and redeploy (emite o certificado)

### Conteúdo
- [ ] Serviços da Rio Tropical e da Big (`pages/servicos.html`, hoje ocultos)
- [ ] Fly 12 e convencional usam fotos provisórias do ônibus 1310 (mesmo veículo do rodoviário, outros ângulos). Trocar quando houver fotos desses modelos
- [ ] Política de privacidade: razões sociais completas, CNPJs e contato do encarregado de dados
- [ ] Confirmar a grafia do endereço ("Benígno Rocha") e o ano de fundação ("Há 36 anos")
- [ ] Cadastrar as vagas reais em `/gestao.html`

## Antes de divulgar
- [ ] Teste real: orçamento e currículo chegam nas caixas corretas
- [ ] `https://riotropical.com.br/api/health` mostra `envio`, `gestao` e `instagram` como `true`
- [ ] WhatsApp flutuante no celular
