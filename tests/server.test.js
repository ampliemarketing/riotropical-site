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

function instagramServer(t, config, metaFetch) {
  const keys = ["INSTAGRAM_API_MODE", "INSTAGRAM_ACCOUNT_ID", "INSTAGRAM_TOKEN"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const filename = require.resolve("../server/index.js");
  const cached = require.cache[filename];
  let instagramApp;
  try {
    for (const key of keys) process.env[key] = config[key] || "";
    delete require.cache[filename];
    instagramApp = require(filename).app;
  } finally {
    require.cache[filename] = cached;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
  const localFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", metaFetch);
  const srv = instagramApp.listen(0);
  t.after(() => new Promise((resolve) => srv.close(resolve)));
  return async (route) => (await localFetch(`http://127.0.0.1:${srv.address().port}/api/${route}`)).json();
}

test("Instagram Unified: usa a conta explícita, SUAT e cache dos seis posts", async (t) => {
  const token = "SUAT-teste";
  const accountId = "17841400000000001";
  const posts = Array.from({ length: 7 }, (_, i) => ({
    media_type: i === 1 ? "VIDEO" : i === 2 ? "CAROUSEL_ALBUM" : "IMAGE",
    media_url: `https://example.com/media/${i}`,
    thumbnail_url: `https://example.com/thumb/${i}`,
    permalink: `https://www.instagram.com/p/teste${i}/`,
    caption: `Post ${i}`
  }));
  const calls = [];
  const get = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: accountId, INSTAGRAM_TOKEN: token }, async (url, options) => {
    calls.push({ url: new URL(url), options });
    return Response.json({ data: posts });
  });

  assert.strictEqual((await get("health")).instagram, true);
  const [feed, concurrentFeed] = await Promise.all([get("instagram"), get("instagram")]);
  assert.deepStrictEqual(concurrentFeed, feed);
  assert.strictEqual(feed.ok, true);
  assert.strictEqual(feed.posts.length, 6);
  assert.deepStrictEqual(feed.posts[1], { img: posts[1].thumbnail_url, url: posts[1].permalink, legenda: "Post 1", video: true });
  assert.strictEqual(feed.posts[2].img, posts[2].media_url);
  assert.ok(!JSON.stringify(feed).includes(token));
  assert.deepStrictEqual(await get("instagram"), feed);
  assert.strictEqual(calls.length, 1);
  const { url, options } = calls[0];
  assert.strictEqual(url.origin, "https://graph.facebook.com");
  assert.strictEqual(url.pathname, `/v27.0/${accountId}/media`);
  assert.strictEqual(url.searchParams.get("limit"), "6");
  assert.strictEqual(url.searchParams.get("fields"), "media_type,media_url,thumbnail_url,permalink,caption");
  assert.strictEqual(options.headers.Authorization, `Bearer ${token}`);
  assert.strictEqual(url.searchParams.has("access_token"), false);
  assert.strictEqual(fs.existsSync(path.join(DATA, "instagram.json")), false);
});

test("Instagram Unified: sem ID válido, mantém o feed desativado", async (t) => {
  const get = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: "riotropicaltransportes", INSTAGRAM_TOKEN: "SUAT-teste" }, async () => {
    assert.fail("O servidor não deveria consultar a Meta sem o ID da conta.");
  });
  assert.strictEqual((await get("health")).instagram, false);
  assert.deepStrictEqual(await get("instagram"), { ok: true, posts: [] });
  assert.strictEqual(globalThis.fetch.mock.callCount(), 0);
});

test("Instagram Unified: token revogado desativa o feed e aguarda reconexão", async (t) => {
  const get = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: "123", INSTAGRAM_TOKEN: "SUAT-revogado" }, async () => {
    return Response.json({ error: { code: 190, message: "Invalid OAuth access token" } }, { status: 400 });
  });
  assert.deepStrictEqual(await get("instagram"), { ok: true, posts: [] });
  assert.strictEqual((await get("health")).instagram, false);
  assert.deepStrictEqual(await get("instagram"), { ok: true, posts: [] });
  assert.strictEqual(globalThis.fetch.mock.callCount(), 1);
});

test("Instagram legado: mantém renovação e consulta no graph.instagram.com", async (t) => {
  const file = path.join(DATA, "instagram.json");
  t.after(() => fs.rmSync(file, { force: true }));
  const calls = [];
  const get = instagramServer(t, { INSTAGRAM_TOKEN: "token-legado" }, async (url) => {
    const parsed = new URL(url);
    calls.push(parsed);
    if (parsed.pathname === "/refresh_access_token") return Response.json({ access_token: "token-renovado" });
    return Response.json({ data: [{ media_type: "IMAGE", media_url: "https://example.com/foto", permalink: "https://www.instagram.com/p/teste/" }] });
  });
  assert.strictEqual((await get("health")).instagram, true);
  assert.strictEqual((await get("instagram")).posts.length, 1);
  assert.deepStrictEqual(calls.map((url) => `${url.origin}${url.pathname}`), ["https://graph.instagram.com/refresh_access_token", "https://graph.instagram.com/me/media"]);
  assert.strictEqual(calls[0].searchParams.get("access_token"), "token-legado");
  assert.strictEqual(calls[1].searchParams.get("access_token"), "token-renovado");
  assert.strictEqual(JSON.parse(fs.readFileSync(file, "utf8")).token, "token-renovado");
});

test("Instagram: link de conexão grava o token só da conta certa", async (t) => {
  const file = path.join(DATA, "instagram.json");
  fs.rmSync(file, { force: true });
  t.after(() => fs.rmSync(file, { force: true }));
  let username = "outraconta";
  const calls = [];
  const keys = ["INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET", "INSTAGRAM_TOKEN", "INSTAGRAM_API_MODE"];
  const prev = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const filename = require.resolve("../server/index.js"), cached = require.cache[filename];
  let igApp;
  try {
    Object.assign(process.env, { INSTAGRAM_APP_ID: "123", INSTAGRAM_APP_SECRET: "segredo", INSTAGRAM_TOKEN: "", INSTAGRAM_API_MODE: "" });
    delete require.cache[filename];
    igApp = require(filename).app;
  } finally {
    require.cache[filename] = cached;
    for (const k of keys) prev[k] === undefined ? delete process.env[k] : (process.env[k] = prev[k]);
  }
  const localFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url, opt) => {
    const u = new URL(url); calls.push(u.origin + u.pathname);
    if (u.pathname === "/oauth/access_token") { assert.strictEqual(opt.body.get("code"), "abc"); return Response.json({ data: [{ access_token: "curto" }] }); }
    if (u.pathname === "/access_token") return Response.json({ access_token: "longo" });
    if (u.pathname === "/me") return Response.json({ username });
    return Response.json({ data: [] });
  });
  const srv = igApp.listen(0);
  t.after(() => new Promise((r) => srv.close(r)));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const health = async () => (await (await localFetch(B + "/api/health")).json()).instagram;

  assert.strictEqual(await health(), false);
  const ida = await localFetch(B + "/instagram/conectar", { redirect: "manual" });
  assert.strictEqual(ida.status, 302);
  const auth = new URL(ida.headers.get("location"));
  assert.strictEqual(auth.origin + auth.pathname, "https://www.instagram.com/oauth/authorize");
  assert.strictEqual(auth.searchParams.get("redirect_uri"), B + "/instagram/retorno");
  const state = auth.searchParams.get("state");
  const cookie = ida.headers.get("set-cookie").split(";")[0];
  const volta = (st, ck) => localFetch(`${B}/instagram/retorno?code=abc&state=${st}`, { headers: ck ? { Cookie: ck } : {} });

  assert.strictEqual((await volta(state)).status, 400); // sem o cookie do navegador que iniciou
  assert.strictEqual((await volta("outro", cookie)).status, 400);
  assert.strictEqual((await volta(state, cookie)).status, 403); // conta errada
  assert.strictEqual(fs.existsSync(file), false);

  username = "RioTropicalTransportes";
  assert.strictEqual((await volta(state, cookie)).status, 200);
  assert.strictEqual(JSON.parse(fs.readFileSync(file, "utf8")).token, "longo");
  assert.strictEqual(await health(), true);
  assert.ok(calls.includes("https://api.instagram.com/oauth/access_token"));
});
