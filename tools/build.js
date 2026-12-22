// Gera site/*.html a partir de pages/*.html + pages/_head.html.
// Cada arquivo em pages/ começa com 2 linhas: @@<título> e @@<descrição>, seguidas do <body>.
// Uso (na raiz do repositório): node tools/build.js
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const SITE_URL = "https://riotropical.com.br"; // usado em canonical/og:url e no sitemap
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const head = fs.readFileSync(path.join(ROOT, "pages", "_head.html"), "utf8");
// dados estruturados (buscadores e IAs leem sem executar JavaScript)
const win = {};
require("vm").runInNewContext(fs.readFileSync(path.join(ROOT, "site", "config.js"), "utf8"), { window: win });
const CFG = win.SITE_CONFIG;
const org = (type, id, name, logo, extra) => ({ "@type": type, "@id": `${SITE_URL}/#${id}`, name, url: `${SITE_URL}/nossa-historia#${id}`, logo: `${SITE_URL}/assets/img/logo-${logo}.png`, ...extra });
const ldjson = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    org("LocalBusiness", "rio-tropical", "Rio Tropical Transportes", "rio-tropical", {
      description: "Transporte de passageiros em Rio Verde/GO.",
      image: `${SITE_URL}/assets/img/og.jpg`,
      telephone: "+" + CFG.contato.whatsappComercial,
      // mantenha igual a contato.endereco em site/config.js
      address: { "@type": "PostalAddress", streetAddress: "R. Benígno Rocha, Qd 3, Lt 01 — Vila Mariana", addressLocality: "Rio Verde", addressRegion: "GO", postalCode: "75906-610", addressCountry: "BR" },
      sameAs: Object.values(CFG.redes).filter(Boolean)
    }),
    org("Organization", "mimo", "Mimo Agência de Turismo Sociedade Unipessoal", "mimo", { foundingDate: "2008" }),
    org("Organization", "big", "Big Fretamento e Transportes Ltda.", "big", { foundingDate: "2026" }),
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: `${SITE_URL}/`, name: "Rio Tropical Transportes", inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#rio-tropical` } }
  ]
}).replace(/</g, "\\u003c");
const urls = [];
for (const name of fs.readdirSync(path.join(ROOT, "pages")).filter((n) => n.endsWith(".html") && !n.startsWith("_")).sort()) {
  const lines = fs.readFileSync(path.join(ROOT, "pages", name), "utf8").split("\n");
  const url = SITE_URL + (name === "index.html" ? "/" : "/" + name.replace(/\.html$/, ""));
  let h = head.replace(/__TITLE__/g, esc(lines[0].slice(2))).replace(/__DESC__/g, esc(lines[1].slice(2))).replace(/__URL__/g, url).replace("__LDJSON__", () => ldjson);
  if (name === "gestao.html") h = h.replace('<meta name="theme-color"', '<meta name="robots" content="noindex,nofollow">\n<meta name="theme-color"'); // área restrita
  else urls.push(url);
  fs.writeFileSync(path.join(ROOT, "site", name), h + lines.slice(2).join("\n")
    // blocos ainda sem texto ("[Nome do serviço]") ficam só na fonte: buscadores leriam os marcadores
    .replace(/[ \t]*<article class="[^"]*\bpend\b[\s\S]*?<\/article>\r?\n/g, ""));
  console.log("ok", name);
}
fs.writeFileSync(path.join(ROOT, "site", "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(ROOT, "site", "robots.txt"), `User-agent: *\nDisallow: /gestao\nDisallow: /api/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log("ok sitemap.xml, robots.txt");
