// Testes rápidos das regras do servidor (sem SMTP nem navegador). Rode com: cd server && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path");

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), "rt-test-"));
Object.assign(process.env, {
  DATA_DIR: DATA, ADMIN_PASSWORD: "senha-teste", SESSION_SECRET: "x".repeat(64), SMTP_HOST: "",
  EMAIL_RECRUTAMENTO: "", EMAIL_RECRUTAMENTO_RIO_TROPICAL: "rt@exemplo.com", EMAIL_RECRUTAMENTO_MIMO: "", EMAIL_RECRUTAMENTO_BIG: "big@exemplo.com"
});
const { app, fileKind, recrutamentoPara, readVagas } = require("../server/index.js");
const FIX = path.join(__dirname, "fixtures");

test("anexo: aceita PDF e DOCX reais, recusa arquivo renomeado", () => {
  assert.strictEqual(fileKind(fs.readFileSync(path.join(FIX, "cv.pdf")), "cv.pdf"), "application/pdf");
  assert.match(fileKind(fs.readFileSync(path.join(FIX, "cv.docx")), "cv.docx"), /wordprocessingml/);
  assert.strictEqual(fileKind(fs.readFileSync(path.join(FIX, "falso.pdf")), "falso.pdf"), null);
  assert.strictEqual(fileKind(fs.readFileSync(path.join(FIX, "cv.pdf")), "cv.docx"), null);
});

test("currículo: vai para o e-mail da empresa; sem preferência vai para todas", () => {
  assert.deepStrictEqual(recrutamentoPara("Rio Tropical"), ["rt@exemplo.com"]);
  assert.deepStrictEqual(recrutamentoPara("Mimo"), ["rt@exemplo.com", "big@exemplo.com"]); // Mimo sem endereço próprio
  assert.deepStrictEqual(recrutamentoPara("Sem preferência"), ["rt@exemplo.com", "big@exemplo.com"]);
});

test("vagas: arquivo ausente = lista vazia; arquivo corrompido lança erro (não apaga)", () => {
  assert.deepStrictEqual(readVagas(), []);
  fs.writeFileSync(path.join(DATA, "vagas.json"), "{quebrado");
  assert.throws(() => readVagas());
  fs.unlinkSync(path.join(DATA, "vagas.json"));
});

test("HTTP: login, vagas e página 404", async (t) => {
  const srv = app.listen(0); t.after(() => srv.close());
  const B = `http://127.0.0.1:${srv.address().port}`;
  const post = (p, body, h = {}) => fetch(B + p, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(body) });

  assert.strictEqual((await post("/api/admin/login", { senha: "errada" })).status, 401);
  assert.strictEqual((await fetch(B + "/api/admin/vagas")).status, 401);
  const ok = await post("/api/admin/login", { senha: "senha-teste" });
  assert.strictEqual(ok.status, 200);
  const cookie = ok.headers.get("set-cookie").split(";")[0];

  const nova = await (await post("/api/admin/vagas", { cargo: "Motorista", empresa: "Big", local: "Rio Verde/GO", requisitos: "CNH D" }, { Cookie: cookie })).json();
  assert.ok(nova.ok);
  assert.strictEqual((await (await fetch(B + "/api/vagas")).json()).vagas.length, 1);
  await post(`/api/admin/vagas/${nova.vaga.id}/encerrar`, {}, { Cookie: cookie });
  assert.strictEqual((await (await fetch(B + "/api/vagas")).json()).vagas.length, 0);

  const nf = await fetch(B + "/pasta/inexistente");
  assert.strictEqual(nf.status, 404);
  assert.match(await nf.text(), /href="\/assets\/style\.css"/); // caminho absoluto: estilo carrega em qualquer URL
});
