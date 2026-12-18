import sys, json, glob, email, os
from email import policy
from playwright.sync_api import sync_playwright
import pathlib
HERE=pathlib.Path(__file__).resolve().parent
B=os.environ.get('BASE_URL','http://localhost:3000'); errs=[]; os.makedirs('/tmp/rt-shots',exist_ok=True)
def mails(): 
    out=[]
    for f in sorted(glob.glob(os.environ.get('MAIL_DIR','/tmp/mails')+'/*.eml'), key=lambda x:int(os.path.basename(x).split('.')[0])):
        m=email.message_from_bytes(open(f,'rb').read(),policy=policy.default)
        out.append((m['subject'], open(f.replace('.eml','.rcpt')).read(), [p.get_filename() for p in m.iter_attachments()]))
    return out
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1366,'height':900}); pg=ctx.new_page()
    pg.on('console', lambda m: m.type=='error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    # navegação
    pg.goto(B+'/index.html'); 
    for name in ['Nossa história','Serviços','Trabalhe conosco','Contato','Início']:
        pg.click(f'.nav a:text-is("{name}")'); pg.wait_for_load_state(); print('nav',name,'->',pg.url.split('/')[-1], pg.title()[:40])
    # gestão
    pg.goto(B+'/gestao.html'); pg.fill('#l-senha','errada'); pg.click('#f-login button'); pg.wait_for_timeout(400); print('login errado:',pg.inner_text('#f-login .notice'))
    pg.fill('#l-senha',os.environ.get('ADMIN_PASSWORD','senha-teste')); pg.click('#f-login button'); pg.wait_for_selector('#painel:not([hidden])')
    pg.click('#nova'); pg.fill('#v-cargo','Motorista rodoviário'); pg.select_option('#v-empresa','Big'); pg.fill('#v-local','Rio Verde/GO'); pg.fill('#v-req','CNH D\nCurso de transporte coletivo'); pg.fill('#v-desc','Viagens intermunicipais.'); pg.click('#f-vaga button[type=submit]')
    pg.wait_for_selector('#lista td:has-text("Motorista rodoviário")')
    pg.click('[data-ed]'); pg.fill('#v-cargo','Motorista rodoviário sênior'); pg.click('#f-vaga button[type=submit]'); pg.wait_for_selector('#lista td:has-text("sênior")'); print('vaga criada e editada')
    pg.click('#nova'); pg.fill('#v-cargo','Auxiliar administrativo'); pg.select_option('#v-empresa','Mimo'); pg.fill('#v-local','Rio Verde/GO'); pg.fill('#v-req','Ensino médio'); pg.click('#f-vaga button[type=submit]'); pg.wait_for_selector('#lista td:has-text("Auxiliar")')
    pg.locator('tr:has-text("Auxiliar") [data-st]').click(); pg.wait_for_selector('tr:has-text("Auxiliar") .pill--off'); print('vaga encerrada')
    pg.screenshot(path='/tmp/rt-shots/gestao.png', full_page=True)
    # trabalhe conosco
    pg.goto(B+'/trabalhe-conosco.html'); pg.wait_for_selector('.job'); print('vagas públicas:', pg.locator('.job').count())
    pg.click('[data-detalhe]'); pg.wait_for_selector('dialog[open]'); print('detalhe:', pg.inner_text('#job-dlg-title'))
    pg.click('dialog [data-candidatar]'); pg.wait_for_timeout(700)
    print('preselect:', pg.input_value('#c-vaga'), '|', pg.input_value('#c-empresa'))
    # validação vazia
    pg.click('#form-curriculo button[type=submit]'); print('erros:', pg.locator('#form-curriculo .err:not(:empty)').count())
    pg.fill('#c-nome','Maria da Silva'); pg.fill('#c-email','maria@teste.com'); pg.type('#c-tel','64999998888'); pg.fill('#c-cidade','Rio Verde/GO'); pg.check('#c-lgpd')
    pg.set_input_files('#c-cv',str(HERE/'fixtures/falso.pdf')); pg.click('#form-curriculo button[type=submit]'); pg.wait_for_selector('#form-curriculo .notice.fail'); print('falso pdf:', pg.inner_text('#form-curriculo .notice'))
    pg.set_input_files('#c-cv',str(HERE/'fixtures/cv.pdf')); pg.click('#form-curriculo button[type=submit]'); pg.wait_for_selector('#form-curriculo .notice.ok'); print('cv ok:', pg.inner_text('#form-curriculo .notice')[:60])
    pg.screenshot(path='/tmp/rt-shots/cv-ok.png')
    # banco de talentos docx, Mimo
    pg.fill('#c-nome','João Souza'); pg.fill('#c-email','joao@teste.com'); pg.type('#c-tel','6433334444'); pg.fill('#c-cidade','Jataí/GO'); pg.select_option('#c-empresa','Mimo'); pg.check('#c-lgpd'); pg.set_input_files('#c-cv',str(HERE/'fixtures/cv.docx'))
    pg.click('#form-curriculo button[type=submit]'); pg.wait_for_selector('#form-curriculo .notice.ok'); print('docx ok')
    # orçamento
    pg.goto(B+'/servicos.html'); pg.click('text=Consultar transporte eventual'); pg.wait_for_load_state(); print('prefill:', pg.input_value('#o-desc').strip())
    pg.fill('#o-nome','Carlos'); pg.fill('#o-email','carlos@empresa.com'); pg.type('#o-tel','64988887777'); pg.fill('#o-origem','Rio Verde'); pg.fill('#o-destino','Goiânia'); pg.fill('#o-data','20/01/2027'); pg.fill('#o-pax','40'); pg.fill('#o-desc','Interesse: eventual. Ida e volta no mesmo dia.')
    pg.click('#form-orcamento button[type=submit]'); pg.wait_for_selector('#form-orcamento .notice.ok'); print('orcamento:', pg.inner_text('#form-orcamento .notice'))
    # mobile
    m=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True).new_page()
    m.goto(B+'/index.html'); m.click('.burger'); m.wait_for_timeout(350); m.screenshot(path='/tmp/rt-shots/m-menu.png'); m.click('.nav a:text-is("Contato")'); m.wait_for_load_state(); print('mobile nav ->', m.url.split('/')[-1])
    # overflow horizontal
    for u in ['index','nossa-historia','servicos','trabalhe-conosco','contato','privacidade']:
        m.goto(B+f'/{u}.html'); w=m.evaluate('document.documentElement.scrollWidth'); print('mobile',u,'scrollWidth',w)
    b.close()
print('MAILS:'); [print(' ',x) for x in mails()]
print('console errors:', errs)
