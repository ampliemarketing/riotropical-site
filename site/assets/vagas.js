/* Vagas: camada de dados (servidor ou demonstração local na prévia) + página Trabalhe conosco */
(function () {
  "use strict";
  var RT = window.RT, esc = RT.esc, $ = RT.$, $$ = RT.$$;
  var DEMO_KEY = "rt-vagas-demo";
  var SEED = [{
    id: "exemplo-1", exemplo: true, status: "aberta", cargo: "Motorista de ônibus rodoviário", empresa: "Mimo",
    local: "Rio Verde/GO", regime: "CLT",
    requisitos: ["CNH categoria D ou E", "Curso de transporte coletivo de passageiros", "Experiência com viagens rodoviárias"],
    descricao: "Vaga de exemplo exibida apenas na prévia de edição. Cadastre as vagas reais pela área de gestão.",
    beneficios: "", criadaEm: new Date().toISOString()
  }];
  var demo = {
    all: function () { try { var v = JSON.parse(RT.store.get(DEMO_KEY)); if (Array.isArray(v)) return v; } catch (e) {} return SEED.slice(); },
    save: function (list) { RT.store.set(DEMO_KEY, JSON.stringify(list)); }
  };
  function j(r) { return r.json().catch(function () { return {}; }).then(function (b) { if (!r.ok || !b.ok) { var e = new Error(b.mensagem || "Falha na solicitação"); e.status = r.status; throw e; } return b; }); }
  function send(path, method, body) {
    return fetch(RT.api + path, { method: method || "GET", credentials: "same-origin", headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined }).then(j);
  }

  RT.vagas = {
    // modo: "servidor" | "demo" | "indisponivel"
    modo: function () { return RT.detectApi().then(function (ok) { return ok ? "servidor" : (RT.PREVIA ? "demo" : "indisponivel"); }); },
    publicas: function () {
      return RT.vagas.modo().then(function (m) {
        if (m === "servidor") return send("/vagas").then(function (b) { return b.vagas; });
        if (m === "demo") return demo.all().filter(function (v) { return v.status === "aberta"; });
        return [];
      });
    },
    demo: demo, send: send
  };

  /* ---------- página Trabalhe conosco ---------- */
  var box = $("#jobs");
  if (!box) return;
  var sel = $("#c-vaga"), selEmp = $("#c-empresa"), dlg = $("#job-dlg"), dlgBody = $("#job-dlg-body");
  var cache = [];

  function render(list) {
    cache = list;
    if (!list.length) {
      box.innerHTML = '<p class="empty">No momento, estamos recebendo currículos para nosso banco de talentos. Envie o seu para futuras oportunidades.</p>' +
        '<p style="margin-top:20px"><a class="btn" href="#candidatura">Enviar currículo</a></p>';
      return;
    }
    box.innerHTML = '<div class="jobs">' + list.map(function (v) {
      var req = (v.requisitos || []).slice(0, 3).join(" · ");
      return '<article class="job' + (v.exemplo ? ' pend pend--grid" data-pend-label="vaga de exemplo — não aparece na versão pública' : "") + '">' +
        '<div><span class="job__lbl">Cargo</span><h3>' + esc(v.cargo) + "</h3></div>" +
        '<div><span class="job__lbl">Empresa</span>' + esc(v.empresa) + "</div>" +
        '<div><span class="job__lbl">Local de trabalho</span>' + esc(v.local) + "</div>" +
        '<div class="btns"><button class="btn btn--ghost" type="button" data-detalhe="' + esc(v.id) + '">Ver detalhes</button>' +
        '<button class="btn" type="button" data-candidatar="' + esc(v.id) + '">Quero me candidatar</button></div>' +
        (req ? '<p class="job__req"><strong>Requisitos:</strong> ' + esc(req) + "</p>" : "") +
        "</article>";
    }).join("") + "</div>";
    list.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v.cargo + " (" + v.local + ")"; o.textContent = v.cargo + " — " + v.empresa; o.dataset.id = v.id; o.dataset.empresa = v.empresa;
      sel.appendChild(o);
    });
  }
  function byId(id) { return cache.filter(function (v) { return v.id === id; })[0]; }
  function candidatar(id) {
    var v = byId(id); if (!v) return;
    $$("option", sel).forEach(function (o) { if (o.dataset.id === id) sel.value = o.value; });
    selEmp.value = v.empresa;
    if (dlg.open) dlg.close();
    $("#candidatura").scrollIntoView({ behavior: "smooth" });
    setTimeout(function () { $("#c-nome").focus({ preventScroll: true }); }, 500);
  }
  function detalhe(id) {
    var v = byId(id); if (!v) return;
    dlgBody.innerHTML = '<span class="job__lbl">' + esc(v.empresa) + " · " + esc(v.local) + (v.regime ? " · " + esc(v.regime) : "") + "</span>" +
      '<h2 id="job-dlg-title">' + esc(v.cargo) + "</h2>" +
      (v.descricao ? '<h4>Sobre a vaga</h4><p class="muted" style="white-space:pre-line">' + esc(v.descricao) + "</p>" : "") +
      ((v.requisitos || []).length ? "<h4>Requisitos</h4><ul>" + v.requisitos.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" : "") +
      (v.beneficios ? '<h4>Benefícios</h4><p class="muted" style="white-space:pre-line">' + esc(v.beneficios) + "</p>" : "") +
      '<div class="btns" style="margin-top:28px"><button class="btn" type="button" data-candidatar="' + esc(v.id) + '">Quero me candidatar</button></div>';
    dlg.showModal();
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-candidatar],[data-detalhe]"); if (!t) return;
    if (t.dataset.candidatar) candidatar(t.dataset.candidatar); else detalhe(t.dataset.detalhe);
  });
  $(".dlg__close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  sel.addEventListener("change", function () { var o = sel.selectedOptions[0]; if (o && o.dataset.empresa) selEmp.value = o.dataset.empresa; });

  RT.vagas.publicas().then(render).catch(function () { render([]); });

  // anexo
  var file = $("#c-cv"), fname = $("#c-cv-name");
  var MAX = 5 * 1024 * 1024;
  file.addEventListener("change", function () { fname.textContent = file.files[0] ? file.files[0].name + " (" + Math.round(file.files[0].size / 1024) + " KB)" : "Nenhum arquivo selecionado"; });
  RT.bindForm($("#form-curriculo"), {
    endpoint: "/curriculo",
    validate: function (el) {
      if (el !== file || !file.files[0]) return "";
      var f = file.files[0];
      if (!/\.(pdf|docx)$/i.test(f.name)) return "Envie o currículo em PDF ou DOCX.";
      if (f.size > MAX) return "O arquivo deve ter no máximo 5 MB.";
      return "";
    },
    ok: "Currículo enviado com sucesso! Agradecemos seu interesse em fazer parte da nossa equipe. Se houver uma oportunidade compatível com seu perfil, entraremos em contato.",
    fail: "Não foi possível enviar seu currículo agora. Tente novamente em alguns instantes."
  });
})();
