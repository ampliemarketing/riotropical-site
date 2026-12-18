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
- [ ] Gerar o `INSTAGRAM_TOKEN` (passo a passo em [CONFIGURACAO.md](CONFIGURACAO.md#instagram-6-últimos-posts)). Sem ele, a home mostra só o cartão do perfil

### Domínio
- [ ] Hoje `riotropical.com.br` está no Cloudflare de **outra conta** (responde página vazia). Descobrir quem administra e, no registro.br, trocar os nameservers ou apontar o DNS
- [ ] Registro.br: apontar `riotropical.com.br` e `www` para `147.79.111.2`, sem proxy do Cloudflare (passo a passo em [DEPLOY.md](DEPLOY.md))
- [ ] Depois do DNS: Portainer → stack `riotropical-site` → Update the stack (emite o certificado)
- [ ] Dar permissão de push no repositório `ampliemarketing/riotropical-site` à conta usada aqui (Louizricard), para enviar os commits locais e migrar a stack para Git

### Conteúdo
- [ ] Serviços da Rio Tropical e da Big (`pages/servicos.html`, hoje ocultos)
- [ ] Fotos do **Fly 12** e do **rodoviário convencional** (hoje aparece a ilustração da estrada). Confirmar também se o ônibus 1310 é o "rodoviário 48 poltronas" e o 1370 é o micro-ônibus
- [ ] Política de privacidade: razões sociais completas, CNPJs e contato do encarregado de dados
- [ ] Confirmar a grafia do endereço ("Benígno Rocha") e o ano de fundação ("Há 36 anos")
- [ ] Cadastrar as vagas reais em `/gestao.html`

## Antes de divulgar
- [ ] Teste real: orçamento e currículo chegam nas caixas corretas
- [ ] `https://riotropical.com.br/api/health` mostra `envio`, `gestao` e `instagram` como `true`
- [ ] WhatsApp flutuante no celular
