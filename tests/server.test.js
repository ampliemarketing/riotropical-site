// Testes rápidos das regras do servidor (sem SMTP nem navegador). Rode com: cd server && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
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

  const ir = (p) => fetch(B + p, { redirect: "manual" });
  assert.strictEqual((await ir("/servicos")).status, 200);
  assert.strictEqual((await ir("/contato.html?servico=big")).headers.get("location"), "/contato?servico=big");
  assert.strictEqual((await ir("/index.html")).headers.get("location"), "/");
  assert.strictEqual((await ir("//exemplo.com.html")).headers.get("location"), null); // sem redirecionamento aberto

  const nf = await fetch(B + "/pasta/inexistente");
  assert.strictEqual(nf.status, 404);
  assert.match(await nf.text(), /href="\/assets\/style\.css"/); // caminho absoluto: estilo carrega em qualquer URL
});

function instagramServer(t, config, metaFetch) {
  const keys = ["INSTAGRAM_API_MODE", "INSTAGRAM_ACCOUNT_ID", "INSTAGRAM_TOKEN", "INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET", "INSTAGRAM_CONFIG_ID", "INSTAGRAM_REDIRECT_URI", "INSTAGRAM_USERNAME"];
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
  t.mock.method(globalThis, "fetch", metaFetch);
  const srv = instagramApp.listen(0);
  t.after(() => new Promise((resolve) => srv.close(resolve)));
  const request = (route, options = {}) => new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${srv.address().port}${route}`, { headers: options.headers }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => resolve(new Response(Buffer.concat(chunks), { status: response.statusCode, headers: response.headers })));
    }).on("error", reject);
  });
  return { request, get: async (route) => (await request(`/api/${route}`)).json() };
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
  const { get } = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: accountId, INSTAGRAM_TOKEN: token }, async (url, options) => {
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
  const { get } = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: "riotropicaltransportes", INSTAGRAM_TOKEN: "SUAT-teste" }, async () => {
    assert.fail("O servidor não deveria consultar a Meta sem o ID da conta.");
  });
  assert.strictEqual((await get("health")).instagram, false);
  assert.deepStrictEqual(await get("instagram"), { ok: true, posts: [] });
  assert.strictEqual(globalThis.fetch.mock.callCount(), 0);
});

test("Instagram Unified: token revogado desativa o feed e aguarda reconexão", async (t) => {
  const { get } = instagramServer(t, { INSTAGRAM_API_MODE: "unified", INSTAGRAM_ACCOUNT_ID: "123", INSTAGRAM_TOKEN: "SUAT-revogado" }, async () => {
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
  const { get } = instagramServer(t, { INSTAGRAM_TOKEN: "token-legado" }, async (url) => {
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

const UNIFIED_CONFIG = {
  INSTAGRAM_API_MODE: "unified",
  INSTAGRAM_APP_ID: "123",
  INSTAGRAM_APP_SECRET: "segredo-teste",
  INSTAGRAM_CONFIG_ID: "456",
  INSTAGRAM_REDIRECT_URI: "https://riotropical.ampliemarketing.com/instagram/retorno"
};

test("Instagram Unified: link do cliente valida estado, perfil e mídia antes de armazenar o SUAT", async (t) => {
  const file = path.join(DATA, "instagram-unified.json");
  t.after(() => fs.rmSync(file, { force: true }));
  const token = "SUAT-link-teste";
  const accountId = "17841400000000001";
  const post = { media_type: "IMAGE", media_url: "https://example.com/foto", permalink: "https://www.instagram.com/p/teste/" };
  let allowAccount = false, allowMedia = false;
  const calls = [];
  const { request, get } = instagramServer(t, UNIFIED_CONFIG, async (url, options) => {
    const u = new URL(url);
    calls.push(u.pathname);
    assert.strictEqual(u.origin, "https://graph.facebook.com");
    if (u.pathname === "/v27.0/oauth/access_token") {
      assert.strictEqual(u.searchParams.get("client_id"), "123");
      assert.strictEqual(u.searchParams.get("client_secret"), "segredo-teste");
      assert.strictEqual(u.searchParams.get("redirect_uri"), UNIFIED_CONFIG.INSTAGRAM_REDIRECT_URI);
      assert.strictEqual(u.searchParams.get("code"), "abc");
      return Response.json({ access_token: token });
    }
    assert.strictEqual(options.headers.Authorization, `Bearer ${token}`);
    assert.strictEqual(u.searchParams.has("access_token"), false);
    if (u.pathname === "/v27.0/me") return Response.json({ client_business_id: "789" });
    if (u.pathname === "/v27.0/me/assigned_instagram_accounts") {
      if (allowAccount && u.searchParams.get("after") === "next") return Response.json({ data: [{ id: accountId, username: "RioTropicalTransportes" }] });
      return Response.json({ data: [{ id: "999", username: "outraconta" }], paging: allowAccount ? { next: "https://graph.facebook.com/next", cursors: { after: "next" } } : {} });
    }
    assert.strictEqual(u.pathname, `/v27.0/${accountId}/media`);
    return allowMedia ? Response.json({ data: [post] }) : Response.json({ error: { code: 10 } }, { status: 403 });
  });
  const headers = { Host: "riotropical.ampliemarketing.com", "X-Forwarded-Proto": "https" };
  const start = async () => {
    const response = await request("/instagram/conectar", { headers, redirect: "manual" });
    assert.strictEqual(response.status, 302);
    assert.strictEqual(response.headers.get("cache-control"), "no-store");
    const auth = new URL(response.headers.get("location"));
    assert.strictEqual(auth.origin + auth.pathname, "https://www.facebook.com/dialog/oauth");
    assert.strictEqual(auth.searchParams.get("client_id"), "123");
    assert.strictEqual(auth.searchParams.get("config_id"), "456");
    assert.strictEqual(auth.searchParams.get("prompt"), "login");
    assert.strictEqual(auth.searchParams.get("redirect_uri"), UNIFIED_CONFIG.INSTAGRAM_REDIRECT_URI);
    assert.strictEqual(auth.searchParams.has("client_secret"), false);
    assert.match(response.headers.get("set-cookie"), /HttpOnly; SameSite=Lax; Max-Age=900; Secure/);
    return { state: auth.searchParams.get("state"), cookie: response.headers.get("set-cookie").split(";")[0] };
  };
  const callback = (state, cookie) => request(`/instagram/retorno?code=abc&state=${state}`, { headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}) } });

  assert.strictEqual((await get("health")).instagram, false);
  const alternateHost = await request("/instagram/conectar", { redirect: "manual" });
  assert.strictEqual(alternateHost.headers.get("location"), "https://riotropical.ampliemarketing.com/instagram/conectar");
  let { state, cookie } = await start();
  assert.strictEqual((await callback(state)).status, 400);
  assert.strictEqual((await callback("errado", cookie)).status, 400);
  assert.strictEqual(calls.length, 0);
  assert.strictEqual((await callback(state, cookie)).status, 403);
  assert.strictEqual(fs.existsSync(file), false);

  allowAccount = true;
  ({ state, cookie } = await start());
  assert.strictEqual((await callback(state, cookie)).status, 502);
  assert.strictEqual(fs.existsSync(file), false);
  assert.strictEqual((await get("health")).instagram, false);

  allowMedia = true;
  ({ state, cookie } = await start());
  const success = await callback(state, cookie);
  assert.strictEqual(success.status, 200);
  assert.strictEqual(success.headers.get("cache-control"), "no-store");
  const html = await success.text();
  assert.match(html, /Instagram foi conectado/);
  assert.ok(!html.includes(token));
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(file, "utf8")), {
    token, accountId, username: "riotropicaltransportes", businessId: "789", appId: "123", configId: "456", expiresAt: null
  });
  assert.strictEqual((await get("health")).instagram, true);
  const count = calls.length;
  assert.deepStrictEqual(await get("instagram"), { ok: true, posts: [{ img: post.media_url, url: post.permalink, legenda: "", video: false }] });
  assert.strictEqual(calls.length, count);
  assert.strictEqual(calls.includes("/refresh_access_token"), false);
  assert.strictEqual(fs.existsSync(path.join(DATA, "instagram.json")), false);
});

test("Instagram Unified: carrega a conexão salva após reiniciar", async (t) => {
  const file = path.join(DATA, "instagram-unified.json");
  fs.writeFileSync(file, JSON.stringify({ token: "SUAT-persistido", accountId: "123456789", username: "riotropicaltransportes", appId: "123", configId: "456", businessId: "789", expiresAt: null }));
  t.after(() => fs.rmSync(file, { force: true }));
  const { get } = instagramServer(t, UNIFIED_CONFIG, async (url, options) => {
    assert.strictEqual(new URL(url).pathname, "/v27.0/123456789/media");
    assert.strictEqual(options.headers.Authorization, "Bearer SUAT-persistido");
    return Response.json({ data: [{ media_type: "IMAGE", media_url: "https://example.com/foto", permalink: "https://www.instagram.com/p/teste/" }] });
  });
  assert.strictEqual((await get("health")).instagram, true);
  assert.strictEqual((await get("instagram")).posts.length, 1);
  assert.strictEqual(globalThis.fetch.mock.callCount(), 1);
});
