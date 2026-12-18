# Pendências para publicar

Marque conforme for validando. Tudo o que está pendente aparece destacado na prévia (`modo: "previa"`).

## Dados (`site/config.js`)
- [ ] WhatsApp comercial (número oficial)
- [ ] Telefone, e-mail e endereço oficiais
- [ ] Perfis das redes sociais (Instagram, Facebook etc.)
- [ ] Widget do feed de redes (`redes.feedEmbedUrl`), opcional
- [ ] Fotografia de destaque da home
- [ ] Fotografia da equipe
- [ ] Fotos dos 6 veículos
- [ ] Vídeo institucional

## Servidor (`server/.env`)
- [ ] SMTP (host, usuário, senha) e `MAIL_FROM`
- [ ] `EMAIL_COMERCIAL`
- [ ] E-mail(s) de recrutamento (único ou por empresa)
- [ ] `ADMIN_PASSWORD` e `SESSION_SECRET`
- [ ] Volume em `/app/server/data` (Easypanel)

## Conteúdo
- [ ] Serviços da Rio Tropical (`pages/servicos.html`)
- [ ] Serviços da Big (`pages/servicos.html`)
- [ ] Cadastrar vagas reais em `/gestao.html`
- [ ] Revisar a política de privacidade (razões sociais, CNPJs, encarregado de dados, prazo de retenção)
- [ ] Confirmar o ano de fundação da Rio Tropical (hoje exibido como "Há 36 anos")

## Antes de ir ao ar
- [ ] `modo: "publico"` em `site/config.js`
- [ ] Teste real: orçamento e currículo chegam nas caixas corretas
- [ ] Conferir `/api/health` em produção
- [ ] Testar WhatsApp flutuante no celular
