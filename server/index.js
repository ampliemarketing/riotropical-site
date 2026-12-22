/* Servidor do site — Rio Tropical · Mimo · Big
   - serve o site estático (../site)
   - POST /api/orcamento   → e-mail comercial
   - POST /api/curriculo   → e-mail de recrutamento (com anexo PDF/DOCX)
   - GET  /api/vagas       → vagas abertas
   - /api/admin/*          → gestão de vagas (senha)                      */
"use strict";
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const nodemailer = require("nodemailer");

try { process.loadEnvFile && process.loadEnvFile(path.join(__dirname, ".env")); } catch (_) { /* .env opcional */ }
const env = (k, d = "") => (process.env[k] || d).trim();

const PORT = Number(env("PORT", "3000"));
const SITE_DIR = path.resolve(__dirname, env("SITE_DIR", "../site"));
const DATA_DIR = path.resolve(__dirname, env("DATA_DIR", "./data"));
const VAGAS_FILE = path.join(DATA_DIR, "vagas.json");
const MAX_FILE = 5 * 1024 * 1024;

const MAIL = {
  comercial: env("EMAIL_COMERCIAL"),
  recrutamento: env("EMAIL_RECRUTAMENTO"),
  porEmpresa: {
    "Rio Tropical": env("EMAIL_RECRUTAMENTO_RIO_TROPICAL"),
    "Mimo": env("EMAIL_RECRUTAMENTO_MIMO"),
    "Big": env("EMAIL_RECRUTAMENTO_BIG")
  },
  from: env("MAIL_FROM") || env("SMTP_USER")
};
const smtpOk = !!(env("SMTP_HOST") && MAIL.from);
const transport = smtpOk ? nodemailer.createTransport({
  host: env("SMTP_HOST"),
  port: Number(env("SMTP_PORT", "587")),
  secure: env("SMTP_SECURE") === "true",
  auth: env("SMTP_USER") ? { user: env("SMTP_USER"), pass: env("SMTP_PASS") } : undefined
}) : null;

const ADMIN_PASSWORD = env("ADMIN_PASSWORD");
const SESSION_SECRET = env("SESSION_SECRET") || crypto.randomBytes(32).toString("hex");
const IG_MODE = env("INSTAGRAM_API_MODE", "legacy");
const IG_TOKEN = env("INSTAGRAM_TOKEN");
const IG_ACCOUNT_ID = env("INSTAGRAM_ACCOUNT_ID");
const IG_APP_ID = env("INSTAGRAM_APP_ID"), IG_APP_SECRET = env("INSTAGRAM_APP_SECRET");
const IG_CONFIG_ID = env("INSTAGRAM_CONFIG_ID");
const IG_REDIRECT_URI = env("INSTAGRAM_REDIRECT_URI");
const IG_USERNAME = env("INSTAGRAM_USERNAME", "riotropicaltransportes").toLowerCase();
const igConfigured = () => IG_MODE === "unified" ? !!igUnifiedCredentials() : IG_MODE === "legacy" && !!(IG_TOKEN || igSaved()?.token);

const EMPRESAS = ["Rio Tropical", "Mimo", "Big", "Sem preferência"];

/* ---------------- utilitários ---------------- */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (s, max = 500) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
const oneLine = (s, max = 200) => clean(s, max).replace(/[\r\n]+/g, " ");
const isEmail = (s) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(s);
const digits = (s) => String(s || "").replace(/\D/g, "");

function table(rows) {
  return '<table cellpadding="8" style="border-collapse:collapse;font:14px/1.5 Arial,sans-serif;color:#1f1d33">' +
    rows.map(([k, v]) => `<tr><td style="border-bottom:1px solid #eee;color:#666;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="border-bottom:1px solid #eee;white-space:pre-line">${esc(v || "—")}</td></tr>`).join("") +
    "</table>";
}
const text = (rows) => rows.map(([k, v]) => `${k}: ${v || "—"}`).join("\n");

// limite simples por IP
const buckets = new Map();
function limiter(name, max, windowMs) {
  return (req, res, next) => {
    const key = name + ":" + req.ip, now = Date.now();
    const b = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    if (b.length >= max) return res.status(429).json({ ok: false, mensagem: "Muitas tentativas. Aguarde alguns minutos." });
    b.push(now); buckets.set(key, b); next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some((t) => now - t < 3600e3)) buckets.delete(k); }, 600e3).unref();

/* ---------------- vagas (arquivo JSON) ---------------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
// Arquivo ausente = nenhuma vaga. Arquivo ilegível lança erro, para a gestão não gravar por cima e apagar as vagas.
function readVagas() {
  try { return JSON.parse(fs.readFileSync(VAGAS_FILE, "utf8")); } catch (e) { if (e.code === "ENOENT") return []; throw e; }
}
function writeVagas(list) {
  const tmp = VAGAS_FILE + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2)); fs.renameSync(tmp, VAGAS_FILE);
}
function vagaFrom(body) {
  const v = {
    cargo: oneLine(body.cargo, 120), empresa: oneLine(body.empresa, 40), local: oneLine(body.local, 120), regime: oneLine(body.regime, 80),
    requisitos: (Array.isArray(body.requisitos) ? body.requisitos : String(body.requisitos || "").split("\n")).map((r) => oneLine(r, 200)).filter(Boolean).slice(0, 30),
    descricao: clean(body.descricao, 4000), beneficios: clean(body.beneficios, 2000)
  };
  if (!v.cargo || !v.local || !v.requisitos.length || !["Rio Tropical", "Mimo", "Big"].includes(v.empresa)) return null;
  return v;
}

/* ---------------- sessão da gestão ---------------- */
const COOKIE = "rt_adm";
const sign = (v) => crypto.createHmac("sha256", SESSION_SECRET).update(v).digest("base64url");
function makeToken() { const exp = String(Date.now() + 8 * 3600e3); return exp + "." + sign(exp); }
function validToken(t) {
  if (!t) return false; const [exp, sig] = t.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function getCookie(req, name) {
  const m = (req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(name + "="));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : "";
}
function requireAdmin(req, res, next) {
  if (validToken(getCookie(req, COOKIE))) return next();
  res.status(401).json({ ok: false, mensagem: "Sessão expirada. Entre novamente." });
}
function safeEqual(a, b) { const x = crypto.createHash("sha256").update(a).digest(), y = crypto.createHash("sha256").update(b).digest(); return crypto.timingSafeEqual(x, y); }

/* ---------------- app ---------------- */
const app = express();
app.disable("x-powered-by");
// Número de proxies à frente do Node: 1 = só Traefik/Easypanel; 2 = Cloudflare (nuvem laranja) + Traefik; 0 = Node exposto direto.
const PROXIES = Number(env("TRUST_PROXY", "1")) || 0;
if (PROXIES) app.set("trust proxy", PROXIES);
app.use((req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN" });
  next();
});
app.use("/api", express.json({ limit: "64kb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE, files: 1, fields: 20, fieldSize: 8 * 1024 }
});
const noFile = multer({ limits: { files: 0, fields: 20, fieldSize: 8 * 1024 } }).none();

app.get("/api/health", (req, res) => {
  res.set("Cache-Control", "no-store").json({
    ok: true,
    envio: {
      orcamento: smtpOk && isEmail(MAIL.comercial),
      curriculo: smtpOk && (isEmail(MAIL.recrutamento) || Object.values(MAIL.porEmpresa).some(isEmail))
    },
    gestao: !!ADMIN_PASSWORD,
    instagram: igConfigured() && ig.nextAt !== Infinity
  });
});

/* orçamento */
app.post("/api/orcamento", limiter("form", 8, 10 * 60e3), noFile, async (req, res) => {
  const b = req.body || {};
  if (b.site) return res.json({ ok: true }); // honeypot: descarta silenciosamente
  const d = {
    nome: oneLine(b.nome, 120), empresa: oneLine(b.empresa, 120), email: oneLine(b.email, 160), telefone: oneLine(b.telefone, 30),
    origem: oneLine(b.origem, 120), destino: oneLine(b.destino, 120), periodo: oneLine(b.periodo, 120),
    passageiros: oneLine(b.passageiros, 6), descricao: clean(b.descricao, 3000)
  };
  if (!d.nome || !isEmail(d.email) || digits(d.telefone).length < 10 || !d.origem || !d.destino || !d.periodo || !(Number(d.passageiros) > 0) || d.descricao.length < 10) {
    return res.status(400).json({ ok: false, mensagem: "Confira os campos do formulário." });
  }
  if (!transport || !isEmail(MAIL.comercial)) return res.status(503).json({ ok: false, mensagem: "Envio não configurado." });
  const rows = [["Nome", d.nome], ["Empresa", d.empresa], ["E-mail", d.email], ["Telefone/WhatsApp", d.telefone], ["Origem", d.origem], ["Destino", d.destino], ["Data/período", d.periodo], ["Passageiros", d.passageiros], ["Necessidade", d.descricao]];
  try {
    await transport.sendMail({
      from: MAIL.from, to: MAIL.comercial, replyTo: `${d.nome} <${d.email}>`,
      subject: `Orçamento pelo site — ${d.origem} → ${d.destino} — ${d.nome}`,
      text: "Nova solicitação de orçamento pelo site\n\n" + text(rows),
      html: "<p><strong>Nova solicitação de orçamento pelo site</strong></p>" + table(rows)
    });
    res.json({ ok: true });
  } catch (e) {
    console.error("[orcamento] falha no envio:", e.message);
    res.status(502).json({ ok: false });
  }
});

/* currículo */
function recrutamentoPara(empresa) {
  const especifico = MAIL.porEmpresa[empresa];
  if (isEmail(especifico)) return [especifico];
  if (isEmail(MAIL.recrutamento)) return [MAIL.recrutamento];
  const todos = [...new Set(Object.values(MAIL.porEmpresa).filter(isEmail))];
  return todos; // "Sem preferência" sem endereço central → todas as empresas
}
function fileKind(buf, name) {
  const ext = path.extname(name || "").toLowerCase();
  if (ext === ".pdf" && buf.slice(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (ext === ".docx" && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 && buf.includes("word/"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return null;
}
app.post("/api/curriculo", limiter("form", 8, 10 * 60e3), (req, res) => {
  upload.single("curriculo")(req, res, async (err) => {
    if (err) {
      const big = err.code === "LIMIT_FILE_SIZE";
      return res.status(400).json({ ok: false, campo: "curriculo", mensagem: big ? "O arquivo deve ter no máximo 5 MB." : "Não foi possível ler o anexo." });
    }
    const b = req.body || {};
    if (b.site) return res.json({ ok: true });
    const d = {
      nome: oneLine(b.nome, 120), email: oneLine(b.email, 160), telefone: oneLine(b.telefone, 30), cidade: oneLine(b.cidade, 120),
      vaga: oneLine(b.vaga, 200) || "Banco de talentos", empresa: oneLine(b.empresa, 40), mensagem: clean(b.mensagem, 2000)
    };
    if (!d.nome || !isEmail(d.email) || digits(d.telefone).length < 10 || !d.cidade || !EMPRESAS.includes(d.empresa) || b.consentimento !== "sim") {
      return res.status(400).json({ ok: false, mensagem: "Confira os campos do formulário." });
    }
    if (!req.file) return res.status(400).json({ ok: false, campo: "curriculo", mensagem: "Anexe seu currículo em PDF ou DOCX." });
    const type = fileKind(req.file.buffer, req.file.originalname);
    if (!type) return res.status(400).json({ ok: false, campo: "curriculo", mensagem: "Envie o currículo em PDF ou DOCX." });

    const to = recrutamentoPara(d.empresa);
    if (!transport || !to.length) return res.status(503).json({ ok: false, mensagem: "Envio não configurado." });

    const safeName = (d.nome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "") || "candidato");
    const ext = type === "application/pdf" ? ".pdf" : ".docx";
    const rows = [["Nome", d.nome], ["E-mail", d.email], ["Telefone/WhatsApp", d.telefone], ["Cidade/UF", d.cidade], ["Vaga de interesse", d.vaga], ["Empresa de interesse", d.empresa], ["Mensagem", d.mensagem], ["Consentimento LGPD", "Sim — uso em processos seletivos"]];
    try {
      await transport.sendMail({
        from: MAIL.from, to, replyTo: `${d.nome} <${d.email}>`,
        subject: `Currículo — ${d.vaga} — ${d.empresa} — ${d.nome}`,
        text: "Nova candidatura pelo site\n\n" + text(rows),
        html: "<p><strong>Nova candidatura pelo site</strong></p>" + table(rows),
        attachments: [{ filename: `Curriculo-${safeName}${ext}`, content: req.file.buffer, contentType: type }]
      });
      res.json({ ok: true });
    } catch (e) {
      console.error("[curriculo] falha no envio:", e.message);
      res.status(502).json({ ok: false });
    }
  });
});

/* vagas públicas */
app.get("/api/vagas", (req, res) => {
  const vagas = readVagas().filter((v) => v.status === "aberta")
    .map(({ id, cargo, empresa, local, regime, requisitos, descricao, beneficios }) => ({ id, cargo, empresa, local, regime, requisitos, descricao, beneficios }));
  res.set("Cache-Control", "no-store").json({ ok: true, vagas });
});

/* Instagram: últimos 6 posts via Unified Login ou Instagram Login legado. */
const IG_FILE = path.join(DATA_DIR, "instagram.json");
const IG_UNIFIED_FILE = path.join(DATA_DIR, "instagram-unified.json");
const IG_API = "https://graph.instagram.com";
const IG_UNIFIED_API = "https://graph.facebook.com/v27.0";
let ig = { nextAt: 0, posts: [] }, igPending = null;
function igSaved(file = IG_FILE) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } }
function igUnifiedCredentials() {
  if (IG_TOKEN) return /^\d+$/.test(IG_ACCOUNT_ID) ? { token: IG_TOKEN, accountId: IG_ACCOUNT_ID } : null;
  const saved = igSaved(IG_UNIFIED_FILE);
  if (!saved?.token || !/^\d+$/.test(saved.accountId) || saved.username !== IG_USERNAME ||
      saved.appId !== IG_APP_ID || saved.configId !== IG_CONFIG_ID ||
      (saved.expiresAt && saved.expiresAt <= Date.now())) return null;
  return saved;
}
async function igLegacyToken() {
  const base = IG_TOKEN;
  let t = igSaved();
  if (!t || t.base !== base) t = { base, token: base, renovadoEm: 0 }; // token novo no ambiente substitui o salvo
  if (Date.now() - t.renovadoEm > 7 * 864e5) {
    try {
      const response = await fetch(`${IG_API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(t.token)}`, { signal: AbortSignal.timeout(10000) });
      const r = await response.json();
      if (!response.ok || !r.access_token) throw new Error("Meta recusou a renovação do token");
      t.token = r.access_token; t.renovadoEm = Date.now();
    } catch { console.error("[instagram] falha ao renovar o token legado."); t.renovadoEm = Date.now() - 6 * 864e5; } // tenta de novo em 1 dia
    fs.writeFileSync(IG_FILE, JSON.stringify(t));
  }
  return t.token;
}
async function igFetch() {
  const unified = IG_MODE === "unified";
  const credentials = unified ? igUnifiedCredentials() : null;
  if (unified ? !credentials : !igConfigured()) return [];
  const endpoint = unified ? `${IG_UNIFIED_API}/${credentials.accountId}/media` : `${IG_API}/me/media`;
  const token = unified ? credentials.token : await igLegacyToken();
  return igFetchMedia(endpoint, token, unified);
}
async function igMetaJson(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10000) });
  const r = await response.json();
  if (!response.ok || r.error) {
    const code = Number(r.error?.code) || 0;
    const error = new Error(`Meta retornou HTTP ${response.status}${code ? ` (código ${code})` : ""}`);
    error.code = code;
    throw error;
  }
  return r;
}
async function igFetchMedia(endpoint, token, unified) {
  const url = new URL(endpoint);
  url.searchParams.set("fields", "media_type,media_url,thumbnail_url,permalink,caption");
  url.searchParams.set("limit", "6");
  // O SUAT do Unified Login é gerenciado pela Meta e não usa a renovação de Instagram Login.
  const options = {};
  if (unified) options.headers = { Authorization: `Bearer ${token}` };
  else url.searchParams.set("access_token", token);
  const r = await igMetaJson(url, options);
  if (!Array.isArray(r.data)) throw new Error("Resposta de mídia inválida");
  const https = (u) => (/^https:\/\//.test(u || "") ? u : "");
  return r.data.slice(0, 6).map((p) => ({ img: https(p.media_type === "VIDEO" ? p.thumbnail_url : p.media_url), url: https(p.permalink), legenda: oneLine(p.caption, 140), video: p.media_type === "VIDEO" }))
    .filter((p) => p.img && p.url);
}
/* Conectar o Instagram sem senha: o dono abre /instagram/conectar no celular e clica em Permitir.
   Só aceita a conta IG_USERNAME, então um visitante não consegue trocar o feed pela conta dele. */
function igConnectOn() {
  if (!IG_APP_ID || !IG_APP_SECRET) return false;
  if (IG_MODE === "legacy") return true;
  if (IG_MODE !== "unified" || !IG_CONFIG_ID || IG_TOKEN) return false;
  try {
    const url = new URL(IG_REDIRECT_URI);
    return url.protocol === "https:" && url.pathname === "/instagram/retorno" &&
      !url.username && !url.password && !url.search && !url.hash;
  } catch { return false; }
}
const igRequestOrigin = (req) => `${req.protocol}://${req.get("host")}`;
const igRedirect = (req) => IG_MODE === "unified" ? IG_REDIRECT_URI : `${igRequestOrigin(req)}/instagram/retorno`;
const igPage = (res, status, msg) => res.status(status).type("html").send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Instagram</title><p style="font:18px system-ui;max-width:32em;margin:3em auto;padding:0 1em">${esc(msg)}</p>`);
app.use("/instagram", (req, res, next) => {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  next();
});
app.get("/instagram/conectar", (req, res) => {
  if (!igConnectOn()) return igPage(res, 404, "Conexão do Instagram indisponível.");
  const unified = IG_MODE === "unified";
  if (unified && igRequestOrigin(req) !== new URL(IG_REDIRECT_URI).origin) {
    return res.redirect(new URL("/instagram/conectar", IG_REDIRECT_URI).href);
  }
  const state = crypto.randomBytes(16).toString("hex");
  const url = new URL(unified ? "https://www.facebook.com/dialog/oauth" : "https://www.instagram.com/oauth/authorize");
  const params = { client_id: IG_APP_ID, redirect_uri: igRedirect(req), response_type: "code", state };
  if (unified) Object.assign(params, { config_id: IG_CONFIG_ID, display: "popup", prompt: "login" });
  else Object.assign(params, { scope: "instagram_business_basic", enable_fb_login: "0", force_reauth: "true" });
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  res.set("Set-Cookie", `rt_ig=${state}; Path=/instagram; HttpOnly; SameSite=Lax; Max-Age=900${req.secure ? "; Secure" : ""}`).redirect(url.href);
});

async function igUnifiedAuthorize(code) {
  const exchange = new URL(`${IG_UNIFIED_API}/oauth/access_token`);
  for (const [k, v] of Object.entries({ client_id: IG_APP_ID, client_secret: IG_APP_SECRET, redirect_uri: IG_REDIRECT_URI, code })) exchange.searchParams.set(k, v);
  const result = await igMetaJson(exchange);
  const token = result.access_token;
  if (typeof token !== "string" || !token) throw new Error("Código recusado");
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const business = await igMetaJson(`${IG_UNIFIED_API}/me?fields=client_business_id`, auth);
  if (!/^\d+$/.test(business.client_business_id)) throw new Error("Portfólio não identificado");

  const accounts = new URL(`${IG_UNIFIED_API}/me/assigned_instagram_accounts`);
  accounts.searchParams.set("fields", "id,username");
  const seen = new Set();
  while (true) {
    const page = await igMetaJson(accounts, auth);
    if (!Array.isArray(page.data)) throw new Error("Contas não identificadas");
    const account = page.data.find((item) => typeof item.username === "string" && item.username.toLowerCase() === IG_USERNAME && /^\d+$/.test(item.id));
    if (account) {
      const expiresAt = Number(result.expires_in) > 0 ? Date.now() + Number(result.expires_in) * 1000 : null;
      return { token, accountId: String(account.id), username: IG_USERNAME, businessId: String(business.client_business_id), appId: IG_APP_ID, configId: IG_CONFIG_ID, expiresAt };
    }
    const after = page.paging?.next && page.paging.cursors?.after;
    if (!after || seen.has(after)) return null;
    seen.add(after);
    accounts.searchParams.set("after", after);
  }
}

app.get("/instagram/retorno", async (req, res) => {
  if (!igConnectOn()) return igPage(res, 404, "Conexão do Instagram indisponível.");
  const state = getCookie(req, "rt_ig");
  res.set("Set-Cookie", `rt_ig=; Path=/instagram; HttpOnly; SameSite=Lax; Max-Age=0${req.secure ? "; Secure" : ""}`);
  if (!state || req.query.state !== state) return igPage(res, 400, "Link expirado. Abra o link de conexão de novo.");
  if (typeof req.query.code !== "string" || !req.query.code) return igPage(res, 400, "A autorização foi cancelada. Para conectar, abra o link de novo e toque em Permitir.");
  try {
    if (IG_MODE === "unified") {
      if (igRequestOrigin(req) !== new URL(IG_REDIRECT_URI).origin) return igPage(res, 400, "Abra o link de conexão no endereço correto.");
      const credentials = await igUnifiedAuthorize(req.query.code);
      if (!credentials) return igPage(res, 403, `Selecione a conta @${IG_USERNAME} e tente novamente.`);
      const posts = await igFetchMedia(`${IG_UNIFIED_API}/${credentials.accountId}/media`, credentials.token, true);
      // Aguarda uma consulta em andamento antes de trocar o token e o cache do feed.
      if (igPending) await igPending;
      const tmp = `${IG_UNIFIED_FILE}.${crypto.randomUUID()}.tmp`;
      try {
        fs.writeFileSync(tmp, JSON.stringify(credentials), { mode: 0o600 });
        fs.renameSync(tmp, IG_UNIFIED_FILE);
      } finally { fs.rmSync(tmp, { force: true }); }
      ig = { nextAt: Date.now() + 3600e3, posts };
      console.log("[instagram] conta conectada pelo Unified Login.");
      return igPage(res, 200, "Pronto! O Instagram foi conectado ao site. Pode fechar esta página.");
    }
    const opt = { signal: AbortSignal.timeout(10000) };
    const r1 = await (await fetch("https://api.instagram.com/oauth/access_token", { ...opt, method: "POST", body: new URLSearchParams({ client_id: IG_APP_ID, client_secret: IG_APP_SECRET, grant_type: "authorization_code", redirect_uri: igRedirect(req), code: String(req.query.code) }) })).json();
    const short = r1.access_token || r1.data?.[0]?.access_token;
    if (!short) throw new Error("código recusado");
    const r2 = await (await fetch(`${IG_API}/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(IG_APP_SECRET)}&access_token=${encodeURIComponent(short)}`, opt)).json();
    if (!r2.access_token) throw new Error("troca pelo token longo recusada");
    const me = await (await fetch(`${IG_API}/me?fields=username&access_token=${encodeURIComponent(r2.access_token)}`, opt)).json();
    if ((me.username || "").toLowerCase() !== IG_USERNAME) return igPage(res, 403, `Esta conta (@${oneLine(me.username, 40) || "?"}) não é a @${IG_USERNAME}. Entre com a conta certa e tente de novo.`);
    fs.writeFileSync(IG_FILE, JSON.stringify({ base: IG_TOKEN, token: r2.access_token, renovadoEm: Date.now() }));
    ig = { nextAt: 0, posts: [] };
    console.log("[instagram] conta conectada pelo link de autorização.");
    igPage(res, 200, "Pronto! O Instagram foi conectado ao site. Pode fechar esta página.");
  } catch (e) {
    console.error("[instagram] falha ao conectar:", typeof e.code === "number" ? e.message : "Falha ao concluir a autorização da Meta.");
    igPage(res, 502, "Não foi possível concluir a conexão agora. Tente de novo em alguns minutos.");
  }
});

app.get("/api/instagram", async (req, res) => {
  if (Date.now() >= ig.nextAt) {
    igPending = igPending || igFetch()
      .then((posts) => { ig = { nextAt: Date.now() + 3600e3, posts }; })
      .catch((e) => {
        if (IG_MODE === "unified" && e.code === 190) {
          ig = { nextAt: Infinity, posts: [] };
          console.error("[instagram] token do Unified Login inválido; reconecte a conta e atualize o token.");
        } else {
          // Falha temporária: mantém a última resposta e aguarda antes de tentar novamente.
          ig.nextAt = Date.now() + 60e3;
          console.error("[instagram]", typeof e.code === "number" ? e.message : "Falha ao consultar a Meta.");
        }
      }).finally(() => { igPending = null; });
    await igPending;
  }
  res.set("Cache-Control", "public, max-age=600").json({ ok: true, posts: ig.posts });
});

/* gestão */
app.post("/api/admin/login", limiter("login", 8, 15 * 60e3), (req, res) => {
  const senha = String((req.body || {}).senha || "");
  if (!ADMIN_PASSWORD) return res.status(503).json({ ok: false, mensagem: "Gestão não configurada (ADMIN_PASSWORD)." });
  if (!senha || !safeEqual(senha, ADMIN_PASSWORD)) return res.status(401).json({ ok: false, mensagem: "Senha incorreta." });
  res.set("Set-Cookie", `${COOKIE}=${makeToken()}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=28800${req.secure ? "; Secure" : ""}`);
  res.json({ ok: true });
});
app.post("/api/admin/logout", (req, res) => {
  res.set("Set-Cookie", `${COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0`).json({ ok: true });
});
app.get("/api/admin/me", requireAdmin, (req, res) => res.json({ ok: true }));
app.get("/api/admin/vagas", requireAdmin, (req, res) => res.set("Cache-Control", "no-store").json({ ok: true, vagas: readVagas() }));
app.post("/api/admin/vagas", requireAdmin, (req, res) => {
  const v = vagaFrom(req.body || {}); if (!v) return res.status(400).json({ ok: false, mensagem: "Preencha cargo, empresa, local e requisitos." });
  const list = readVagas(); const nova = { id: crypto.randomUUID(), status: "aberta", criadaEm: new Date().toISOString(), ...v };
  list.unshift(nova); writeVagas(list); res.json({ ok: true, vaga: nova });
});
app.put("/api/admin/vagas/:id", requireAdmin, (req, res) => {
  const v = vagaFrom(req.body || {}); if (!v) return res.status(400).json({ ok: false, mensagem: "Preencha cargo, empresa, local e requisitos." });
  const list = readVagas(); const i = list.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ ok: false, mensagem: "Vaga não encontrada." });
  list[i] = { ...list[i], ...v, atualizadaEm: new Date().toISOString() }; writeVagas(list); res.json({ ok: true, vaga: list[i] });
});
app.post("/api/admin/vagas/:id/:acao", requireAdmin, (req, res) => {
  if (!["encerrar", "reabrir"].includes(req.params.acao)) return res.status(404).json({ ok: false });
  const list = readVagas(); const v = list.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ ok: false, mensagem: "Vaga não encontrada." });
  v.status = req.params.acao === "encerrar" ? "encerrada" : "aberta"; v.atualizadaEm = new Date().toISOString();
  writeVagas(list); res.json({ ok: true, vaga: v });
});
app.use("/api", (req, res) => res.status(404).json({ ok: false }));

/* site estático */
// endereços sem ".html": os antigos redirecionam. Só nomes simples, para não virar redirecionamento aberto.
app.get(/^\/([a-z0-9-]+)\.html$/, (req, res) => {
  const nome = req.params[0] === "index" ? "" : req.params[0];
  res.redirect(301, "/" + nome + req.originalUrl.slice(req.path.length));
});
app.use(express.static(SITE_DIR, {
  extensions: ["html"],
  setHeaders(res, file) {
    if (/\.(webp|png|jpg|jpeg|svg|woff2?|mp4)$/i.test(file)) res.set("Cache-Control", "public, max-age=2592000");
    else res.set("Cache-Control", "no-cache");
  }
}));
app.use((req, res) => res.status(404).sendFile(path.join(SITE_DIR, "index.html")));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Site em http://localhost:${PORT}`);
    console.log(`E-mail SMTP: ${smtpOk ? "configurado" : "PENDENTE"} | comercial: ${MAIL.comercial || "PENDENTE"} | recrutamento: ${MAIL.recrutamento || Object.values(MAIL.porEmpresa).filter(Boolean).join(", ") || "PENDENTE"} | gestão: ${ADMIN_PASSWORD ? "ativa" : "PENDENTE"} | instagram: ${igConfigured() ? `configurado (${IG_MODE})` : "PENDENTE"}`);
  });
}
module.exports = { app, fileKind, recrutamentoPara, readVagas };
