# Testes

## Testes rápidos do servidor

```bash
cd server && npm test
```

Cobrem validação do anexo (PDF/DOCX reais x arquivo renomeado), roteamento do currículo por empresa, leitura segura de `vagas.json`, login da gestão, ciclo de uma vaga e a página 404. Rodam em menos de 1 s, sem SMTP nem navegador.

## Teste ponta a ponta

Há um teste **ponta a ponta** (`tests/e2e.py`, Playwright) que cobre navegação, gestão de vagas, candidatura com anexo, orçamento e layout mobile, com um SMTP local de captura (`tests/smtp-sink.js`). Os e-mails capturados são lidos e conferidos (destinatário, assunto e anexo).

## Pré-requisitos
- Node 20.12+, Python 3.10+
- `pip install playwright && playwright install chromium`
- `cd server && npm install` (instala também `smtp-server`, devDependency)

## Rodar

Em três terminais, na raiz do repositório:

```bash
# 1) captura de e-mails na porta 2525 (salva em /tmp/mails)
node tests/smtp-sink.js

# 2) servidor apontando para o SMTP de teste
cd server
SMTP_HOST=127.0.0.1 SMTP_PORT=2525 SMTP_SECURE=false MAIL_FROM=site@teste.local \
EMAIL_COMERCIAL=comercial@teste.local EMAIL_RECRUTAMENTO=rh@teste.local \
EMAIL_RECRUTAMENTO_BIG=rh-big@teste.local ADMIN_PASSWORD=senha-teste \
DATA_DIR=/tmp/rtdata PORT=3000 node index.js

# 3) teste (limpe antes: rm -rf /tmp/mails /tmp/rtdata)
python3 tests/e2e.py
```

Variáveis opcionais do teste: `BASE_URL`, `MAIL_DIR`, `ADMIN_PASSWORD`. Capturas de tela ficam em `/tmp/rt-shots`.

## O que é verificado
- Menu e navegação das 5 páginas (desktop) e menu hambúrguer (mobile).
- Gestão: login errado, cadastro, edição, encerramento.
- Vagas públicas listam só as abertas; "Ver detalhes" e "Quero me candidatar" pré-preenchem o formulário.
- Validação de campos vazios e rejeição de arquivo falso com extensão `.pdf`.
- Currículo em PDF e DOCX chega no e-mail certo, com anexo e assunto `Currículo — <vaga> — <empresa> — <nome>`.
- Orçamento chega no e-mail comercial.
- Sem rolagem horizontal em 390 px.

Os erros 401/400 no console são **esperados**: vêm dos cenários de senha errada e anexo falso.

## Não coberto
- Entrega em caixa real (depende do SMTP de produção): teste manualmente após configurar.
- Navegadores além do Chromium.
