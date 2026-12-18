// Gera site/*.html a partir de pages/*.html + pages/_head.html.
// Cada arquivo em pages/ começa com 2 linhas: @@<título> e @@<descrição>, seguidas do <body>.
// Uso (na raiz do repositório): node tools/build.js
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const SITE_URL = "https://riotropical.com.br"; // usado em canonical/og:url e no sitemap
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const head = fs.readFileSync(path.join(ROOT, "pages", "_head.html"), "utf8");
const urls = [];
for (const name of fs.readdirSync(path.join(ROOT, "pages")).filter((n) => n.endsWith(".html") && !n.startsWith("_")).sort()) {
  const lines = fs.readFileSync(path.join(ROOT, "pages", name), "utf8").split("\n");
  const url = SITE_URL + (name === "index.html" ? "/" : "/" + name);
  let h = head.replace(/__TITLE__/g, esc(lines[0].slice(2))).replace(/__DESC__/g, esc(lines[1].slice(2))).replace(/__URL__/g, url);
  if (name === "gestao.html") h = h.replace('<meta name="theme-color"', '<meta name="robots" content="noindex,nofollow">\n<meta name="theme-color"'); // área restrita
  else urls.push(url);
  fs.writeFileSync(path.join(ROOT, "site", name), h + lines.slice(2).join("\n"));
  console.log("ok", name);
}
fs.writeFileSync(path.join(ROOT, "site", "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(ROOT, "site", "robots.txt"), `User-agent: *\nDisallow: /gestao.html\nDisallow: /api/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log("ok sitemap.xml, robots.txt");
