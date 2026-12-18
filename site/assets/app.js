/* Rio Tropical · Mimo · Big — scripts do site */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- modo prévia x público ---------- */
  var qs = new URLSearchParams(location.search);
  var modo = qs.get("modo") || store.get("rt-modo") || CFG.modo || "publico";
  if (qs.get("modo")) store.set("rt-modo", qs.get("modo"));
  var PREVIA = modo === "previa";
  if (PREVIA) document.body.classList.add("is-previa");

  /* ---------- ícones ---------- */
  var I = {
    arrow: '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 19.8l1.2-4.1A8.3 8.3 0 1 1 8.6 19l-4.4.8z"/><path d="M9.2 8.4c.2-.4.5-.5.8-.5h.5l.9 2c.1.3 0 .5-.2.7l-.5.6c.5 1 1.3 1.8 2.3 2.3l.6-.5c.2-.2.4-.3.7-.2l2 .9v.5c0 .4-.2.7-.6.9-.6.3-1.4.4-2.3 0-1.9-.8-3.5-2.4-4.3-4.3-.3-.9-.3-1.8.1-2.4z" fill="currentColor" stroke="none"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M15.5 8H14a2 2 0 0 0-2 2v11M9.5 13h5"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10.5V17M8 7.5v.01M12 17v-6.5M12 13.5c0-1.7 1-3 2.5-3s2 1 2 2.6V17"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>'
  };
  window.RT_ICONS = I;

  /* ---------- helpers de configuração ---------- */
  var C = CFG.contato || {};
  var W = CFG.whatsapp || {};
  var R = CFG.redes || {};
  var M = CFG.midia || {};
  var waNum = String(C.whatsappComercial || "").replace(/\D/g, "");
  function waLink(msg) { return waNum ? "https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg || W.mensagem || "") : ""; }

  var page = document.body.getAttribute("data-page") || "";
  var NAV = [
    ["inicio", "/index.html", "Início"],
    ["historia", "/nossa-historia.html", "Nossa história"],
    ["servicos", "/servicos.html", "Serviços"],
    ["trabalhe", "/trabalhe-conosco.html", "Trabalhe conosco"],
    ["contato", "/contato.html", "Contato"]
  ];
  var SOCIAL = [
    ["instagram", "Instagram"], ["facebook", "Facebook"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"]
  ];
  var LOGOS = [
    ["rio-tropical", "Rio Tropical Transportes"],
    ["mimo", "Mimo Agência de Turismo"],
    ["big", "Big Fretamento e Transportes"]
  ];
  function logo(slug, alt, h) {
    return '<img src="/assets/img/logo-' + slug + '.webp" alt="' + esc(alt) + '"' + (h ? ' height="' + h + '"' : "") + ' loading="lazy" decoding="async">';
  }

  /* ---------- cabeçalho, rodapé, WhatsApp ---------- */
  function header() {
    var bar = '<div class="previa-bar" role="note"><span><strong>Prévia de edição.</strong> Itens com contorno amarelo estão pendentes e não aparecem na versão pública.</span>' +
      '<button type="button" data-modo="publico">Ver versão pública</button></div>';
    if (!PREVIA && CFG.modo === "previa") {
      bar = '<div class="previa-bar on" role="note"><span>Você está vendo a versão pública.</span><button type="button" data-modo="previa">Voltar à prévia de edição</button></div>';
    }
    var links = NAV.map(function (n) {
      return '<a href="' + n[1] + '"' + (page === n[0] ? ' aria-current="page"' : "") + ">" + n[2] + "</a>";
    }).join("");
    return bar + '<header class="hdr" id="hdr"><div class="wrap hdr__in">' +
      '<a class="hdr__logo" href="/index.html" aria-label="Rio Tropical Transportes — página inicial">' +
      '<img src="/assets/img/logo-rio-tropical.webp" alt="Rio Tropical Transportes" width="112" height="56"></a>' +
      '<button class="burger" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav"><span></span></button>' +
      '<nav class="nav" id="nav" aria-label="Menu principal">' + links +
      '<a class="btn" href="/contato.html#orcamento">Solicite um orçamento</a></nav></div></header>';
  }

  function contactItems() {
    var out = [];
    if (waNum) out.push('<li><a href="' + waLink() + '" target="_blank" rel="noopener">WhatsApp</a></li>');
    if (C.telefone) out.push('<li><a href="tel:' + esc(C.telefone.replace(/[^\d+]/g, "")) + '">' + esc(C.telefone) + "</a></li>");
    if (C.email) out.push('<li><a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a></li>");
    if (C.endereco) out.push("<li>" + esc(C.endereco) + "</li>");
    return out.join("");
  }

  function socialLinksList() {
    var out = SOCIAL.filter(function (s) { return R[s[0]]; }).map(function (s) {
      return '<li><a href="' + esc(R[s[0]]) + '" target="_blank" rel="noopener">' + s[1] + "</a></li>";
    });
    return out.length ? out.join("") : '<li>Instagram · Facebook</li>';
  }

  function footer() {
    var hasSocial = SOCIAL.some(function (s) { return R[s[0]]; });
    return '<footer class="ftr"><div class="wrap">' +
      '<div class="ftr__logos">' + LOGOS.map(function (l) { return logo(l[0], l[1], 60); }).join("") + "</div>" +
      '<p class="ftr__phrase">Rio Tropical, Mimo e Big. União, compromisso e respeito em cada caminho.</p>' +
      '<div class="ftr__grid">' +
      '<div><h4>Navegação</h4><ul>' + NAV.map(function (n) { return '<li><a href="' + n[1] + '">' + n[2] + "</a></li>"; }).join("") + "</ul></div>" +
      (contactItems() ? "<div><h4>Contato</h4><ul>" + contactItems() + "</ul></div>" : '<div class="pend" data-pend-label="contatos oficiais"><h4>Contato</h4><ul><li><a href="/contato.html">Fale conosco</a></li></ul></div>') +
      '<div' + (hasSocial ? "" : ' class="pend" data-pend-label="links das redes"') + "><h4>Redes sociais</h4><ul>" + socialLinksList() + "</ul></div>" +
      '<div><h4>Institucional</h4><ul><li><a href="/trabalhe-conosco.html">Trabalhe conosco</a></li><li><a href="/privacidade.html">Política de privacidade</a></li></ul></div>' +
      "</div>" +
      '<div class="ftr__bottom"><span>© ' + new Date().getFullYear() + " Rio Tropical Transportes · Mimo Agência de Turismo Sociedade Unipessoal · Big Fretamento e Transportes Ltda.</span>" +
      '<a href="/privacidade.html">Política de privacidade</a></div>' +
      "</div></footer>";
  }

  function waFloat() {
    if (!waNum && !PREVIA) return "";
    var href = waNum ? waLink() : "/contato.html#orcamento";
    return '<a class="wa-float' + (waNum ? "" : "") + '" href="' + href + '"' + (waNum ? ' target="_blank" rel="noopener"' : ' title="Número do WhatsApp comercial pendente"') +
      ' aria-label="' + esc(W.rotulo || "Solicite seu orçamento") + ' pelo WhatsApp">' + I.wa + "<span>" + esc(W.rotulo || "Solicite seu orçamento") + "</span></a>";
  }

  var hdrSlot = $("#site-header"), ftrSlot = $("#site-footer");
  if (hdrSlot) hdrSlot.outerHTML = header();
  if (ftrSlot) ftrSlot.outerHTML = footer() + waFloat();

  $$("[data-modo]").forEach(function (b) {
    b.addEventListener("click", function () {
      store.set("rt-modo", b.getAttribute("data-modo"));
      var u = new URL(location.href); u.searchParams.delete("modo"); location.href = u.toString();
    });
  });

  var hdr = $("#hdr"), burger = $(".burger");
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }
  if (burger) {
    burger.addEventListener("click", function () {
      var open = document.documentElement.classList.toggle("menu-open");
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    $$(".nav a").forEach(function (a) { a.addEventListener("click", function () { document.documentElement.classList.remove("menu-open"); document.body.classList.remove("menu-open"); }); });
  }

  /* ---------- dados dinâmicos ---------- */
  $$("[data-anos]").forEach(function (el) { el.textContent = CFG.anosDeHistoria || 36; });

  // Botões de WhatsApp: com número → wa.me; sem número → contato (e marcados como pendentes na prévia)
  $$("[data-wa]").forEach(function (a) {
    var msg = a.getAttribute("data-wa") || W.mensagem;
    if (waNum) { a.href = waLink(msg); a.target = "_blank"; a.rel = "noopener"; }
    else { a.href = "/contato.html#orcamento"; if (PREVIA) a.title = "Número do WhatsApp comercial pendente — por ora leva ao formulário"; }
  });

  // Fotografias / vídeo
  var ROAD = '<svg class="road" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-40 520 C 120 360, 180 220, 440 120" stroke="#2f2c4a" stroke-width="90" fill="none"/><path d="M-40 520 C 120 360, 180 220, 440 120" stroke="#efe31f" stroke-width="5" stroke-dasharray="22 20" fill="none"/></svg>';
  function getPath(obj, path) { return path.split(".").reduce(function (o, k) { return o && o[k]; }, obj); }
  $$("[data-foto]").forEach(function (el) {
    var src = getPath(M, el.getAttribute("data-foto"));
    var alt = el.getAttribute("data-alt") || "";
    if (src) {
      el.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="' + (el.hasAttribute("data-eager") ? "eager" : "lazy") + '" decoding="async">';
    } else {
      el.classList.add("media--empty");
      el.innerHTML = ROAD + (PREVIA ? '<span class="media__cap">Fotografia pendente: ' + esc(alt) + "</span>" : "");
    }
  });
  function videoEmbed(url) {
    var m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return '<iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '" title="Vídeo institucional" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    var v = url.match(/vimeo\.com\/(\d+)/);
    if (v) return '<iframe src="https://player.vimeo.com/video/' + v[1] + '" title="Vídeo institucional" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    // clipe curto sem áudio: toca em loop, exceto para quem pede menos movimento
    var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    return '<video src="' + esc(url) + '" poster="/assets/img/fotos/video-poster.webp" muted playsinline preload="metadata" aria-label="Ônibus double decker da Rio Tropical"' + (calmo ? " controls" : " autoplay loop") + "></video>";
  }
  $$("[data-video]").forEach(function (sec) {
    var url = M.videoInstitucional;
    if (url) { sec.classList.remove("pend"); sec.removeAttribute("data-pend-label"); $(".media", sec).innerHTML = videoEmbed(url); }
  });

  // Redes sociais (página inicial)
  var socialBox = $("#social-box");
  if (socialBox) {
    var tiles = SOCIAL.filter(function (s) { return R[s[0]]; });
    var html = "";
    if (tiles.length) {
      html += '<div class="social-grid">' + tiles.map(function (s) {
        var handle = R[s[0]].replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
        return '<a class="social" href="' + esc(R[s[0]]) + '" target="_blank" rel="noopener"><span>' + I[s[0]] + "<span>" + s[1] + "<small>" + esc(handle) + "</small></span></span>" + I.arrow + "</a>";
      }).join("") + "</div>";
    }
    if (!html) {
      html = '<div class="social-grid pend pend--grid" data-pend-label="perfis oficiais e integração do feed">' + SOCIAL.slice(0, 2).map(function (s) {
        return '<a class="social" href="#"><span>' + I[s[0]] + "<span>" + s[1] + "<small>perfil a informar</small></span></span>" + I.arrow + "</a>";
      }).join("") + "</div>";
      if (!PREVIA) { var sec = socialBox.closest("section"); if (sec) sec.hidden = true; }
    }
    socialBox.innerHTML = html;
  }

  // Canais de contato (página Contato)
  var ch = $("#channels");
  if (ch) {
    var rows = [
      ["WhatsApp comercial", waNum ? '<a href="' + waLink() + '" target="_blank" rel="noopener">' + esc(fmtPhone(waNum)) + "</a>" : ""],
      ["Telefone", C.telefone ? '<a href="tel:' + esc(C.telefone.replace(/[^\d+]/g, "")) + '">' + esc(C.telefone) + "</a>" : ""],
      ["E-mail", C.email ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>" : ""],
      ["Endereço", C.endereco ? (C.mapaUrl ? '<a href="' + esc(C.mapaUrl) + '" target="_blank" rel="noopener">' + esc(C.endereco) + "</a>" : '<span class="v">' + esc(C.endereco) + "</span>") : ""]
    ];
    ch.innerHTML = rows.map(function (r) {
      return r[1] ? '<li><span class="k">' + r[0] + "</span>" + r[1] + "</li>"
        : '<li class="pend" data-pend-label="' + r[0].toLowerCase() + '"><span class="k">' + r[0] + '</span><span class="v">A informar</span></li>';
    }).join("");
  }
  function fmtPhone(d) {
    var m = d.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
    return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : "+" + d;
  }

  /* ---------- API (envio de formulários e vagas) ---------- */
  var API_BASE = CFG.api === null ? null : String(CFG.api || "").replace(/\/$/, "") + "/api";
  var apiReady = null;
  function detectApi() {
    if (apiReady) return apiReady;
    if (API_BASE === null) return (apiReady = Promise.resolve(false));
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var t = setTimeout(function () { ctrl && ctrl.abort(); }, 4000);
    apiReady = fetch(API_BASE + "/health", { signal: ctrl && ctrl.signal, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return !!(j && j.ok); })
      .catch(function () { return false; })
      .finally(function () { clearTimeout(t); });
    return apiReady;
  }
  // Feed do Instagram: últimos 6 posts servidos por /api/instagram (vazio = só o link do perfil)
  if (socialBox && API_BASE !== null) {
    fetch(API_BASE + "/instagram").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var posts = (j && j.posts) || []; if (!posts.length) return;
      socialBox.insertAdjacentHTML("afterbegin", '<div class="ig-grid">' + posts.slice(0, 6).map(function (p) {
        return '<a class="ig" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.legenda || "Ver publicação no Instagram") + '">' +
          '<img src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async">' + (p.video ? '<span class="ig__play" aria-hidden="true">▶</span>' : "") + "</a>";
      }).join("") + "</div>");
      var sec = socialBox.closest("section"); if (sec) sec.hidden = false;
    }).catch(function () {});
  }
  window.RT = { api: API_BASE, detectApi: detectApi, esc: esc, PREVIA: PREVIA, I: I, store: store, $: $, $$: $$ };

  /* ---------- formulários ---------- */
  var MSG = {
    valueMissing: "Preencha este campo.",
    typeMismatch: "Confira o formato informado.",
    tooShort: "Texto muito curto.",
    patternMismatch: "Confira o formato informado.",
    rangeUnderflow: "Informe um número maior que zero."
  };
  function fieldError(el) {
    var v = el.validity; if (v.valid) return "";
    if (el.type === "email" && v.typeMismatch) return "Informe um e-mail válido.";
    if (el.type === "file" && v.valueMissing) return "Anexe seu currículo.";
    if (el.type === "checkbox" && v.valueMissing) return "É necessário concordar para continuar.";
    for (var k in MSG) if (v[k]) return MSG[k];
    return el.validationMessage;
  }
  function showErr(el, msg) {
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    var box = el.closest(".fld") || el.parentNode;
    var e = $(".err", box);
    if (!e) { e = document.createElement("p"); e.className = "err"; e.id = (el.id || el.name) + "-err"; box.appendChild(e); }
    e.textContent = msg || "";
    if (msg) el.setAttribute("aria-describedby", e.id); else el.removeAttribute("aria-describedby");
  }
  // máscara simples de telefone
  $$('input[type="tel"]').forEach(function (el) {
    el.addEventListener("input", function () {
      var d = el.value.replace(/\D/g, "").slice(0, 11);
      el.value = d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3")
        : d.length > 6 ? d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3")
        : d.length > 2 ? d.replace(/(\d{2})(\d{0,5})/, "($1) $2") : d;
    });
  });

  window.RT.bindForm = function (form, opts) {
    var notice = $(".notice", form), btn = $('button[type="submit"]', form);
    var label = btn.textContent;
    $$("input,select,textarea", form).forEach(function (el) {
      el.addEventListener("blur", function () { if (el.value || el.type === "file") showErr(el, fieldError(el)); });
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") showErr(el, fieldError(el)); });
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      notice.className = "notice"; notice.textContent = "";
      var first = null;
      $$("input,select,textarea", form).forEach(function (el) {
        if (el.closest(".hp")) return;
        var m = fieldError(el) || (opts.validate && opts.validate(el)) || "";
        showErr(el, m); if (m && !first) first = el;
      });
      if (first) { first.focus(); return; }
      btn.disabled = true; btn.textContent = "Enviando…";
      detectApi().then(function (ok) {
        if (!ok) {
          if (PREVIA) { notice.className = "notice info"; notice.textContent = "Prévia sem servidor de envio: este formulário passa a enviar após a configuração do serviço de e-mail. Nenhum dado foi enviado."; }
          else { notice.className = "notice fail"; notice.textContent = opts.fail; }
          return;
        }
        return fetch(API_BASE + opts.endpoint, { method: "POST", body: new FormData(form) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok === true, j: j }; }); })
          .then(function (res) {
            if (res.ok) {
              form.reset(); $$(".file__name", form).forEach(function (n) { n.textContent = "Nenhum arquivo selecionado"; });
              notice.className = "notice ok"; notice.textContent = opts.ok;
            } else {
              notice.className = "notice fail"; notice.textContent = (res.j && res.j.campo) ? res.j.mensagem : opts.fail;
            }
          });
      }).catch(function () {
        notice.className = "notice fail"; notice.textContent = opts.fail;
      }).finally(function () {
        btn.disabled = false; btn.textContent = label;
        notice.setAttribute("tabindex", "-1"); notice.focus({ preventScroll: true });
        notice.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    });
  };
})();
