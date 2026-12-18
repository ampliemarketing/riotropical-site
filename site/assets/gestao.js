/* Área de gestão de vagas */
(function () {
  "use strict";
  var RT = window.RT, V = RT.vagas, esc = RT.esc, $ = RT.$;
  var modo = "indisponivel", lista = [];
  var info = $("#modo-info"), fv = $("#f-vaga");

  function api(path, method, body) { return V.send("/admin" + path, method, body); }
  function load() {
    if (modo === "demo") { lista = V.demo.all(); return Promise.resolve(render()); }
    return api("/vagas").then(function (b) { lista = b.vagas; render(); });
  }
  function render() {
    var tb = $("#lista");
    if (!lista.length) { tb.innerHTML = '<tr><td colspan="5" class="muted">Nenhuma vaga cadastrada. Sem vagas abertas, o site exibe a mensagem do banco de talentos.</td></tr>'; return; }
    tb.innerHTML = lista.map(function (v) {
      var on = v.status === "aberta";
      return "<tr><td><strong>" + esc(v.cargo) + "</strong></td><td>" + esc(v.empresa) + "</td><td>" + esc(v.local) + "</td>" +
        '<td><span class="pill ' + (on ? "pill--on" : "pill--off") + '">' + (on ? "Aberta" : "Encerrada") + "</span></td>" +
        '<td class="btns"><button class="btn btn--ghost btn--sm" data-ed="' + esc(v.id) + '">Editar</button>' +
        '<button class="btn btn--ghost btn--sm" data-st="' + esc(v.id) + '">' + (on ? "Encerrar" : "Reabrir") + "</button></td></tr>";
    }).join("");
  }
  function openForm(v) {
    fv.hidden = false; fv.reset();
    $(".notice", fv).className = "notice";
    $("#f-titulo").textContent = v ? "Editar vaga" : "Cadastrar vaga";
    fv.id.value = v ? v.id : "";
    if (v) {
      fv.cargo.value = v.cargo; fv.empresa.value = v.empresa; fv.local.value = v.local; fv.regime.value = v.regime || "";
      fv.requisitos.value = (v.requisitos || []).join("\n"); fv.descricao.value = v.descricao || ""; fv.beneficios.value = v.beneficios || "";
    }
    fv.scrollIntoView({ behavior: "smooth" }); fv.cargo.focus({ preventScroll: true });
  }
  function payload() {
    return {
      cargo: fv.cargo.value.trim(), empresa: fv.empresa.value, local: fv.local.value.trim(), regime: fv.regime.value.trim(),
      requisitos: fv.requisitos.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean),
      descricao: fv.descricao.value.trim(), beneficios: fv.beneficios.value.trim()
    };
  }
  function fail(e) {
    if (e && e.status === 401) { return showLogin(); }
    var n = $(".notice", fv); n.className = "notice fail"; n.textContent = (e && e.message) || "Não foi possível salvar.";
  }

  $("#nova").addEventListener("click", function () { openForm(null); });
  $("#cancelar").addEventListener("click", function () { fv.hidden = true; });
  document.addEventListener("click", function (e) {
    var ed = e.target.closest("[data-ed]"), st = e.target.closest("[data-st]");
    if (ed) openForm(lista.filter(function (v) { return v.id === ed.dataset.ed; })[0]);
    if (st) {
      var v = lista.filter(function (x) { return x.id === st.dataset.st; })[0]; if (!v) return;
      var acao = v.status === "aberta" ? "encerrar" : "reabrir";
      if (modo === "demo") { v.status = acao === "encerrar" ? "encerrada" : "aberta"; V.demo.save(lista); render(); return; }
      api("/vagas/" + encodeURIComponent(v.id) + "/" + acao, "POST").then(load).catch(fail);
    }
  });
  fv.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = ["cargo", "empresa", "local", "requisitos"].filter(function (k) { return !fv[k].value.trim(); });
    ["cargo", "empresa", "local", "requisitos"].forEach(function (k) { fv[k].setAttribute("aria-invalid", bad.indexOf(k) > -1 ? "true" : "false"); });
    if (bad.length) { var n = $(".notice", fv); n.className = "notice fail"; n.textContent = "Preencha cargo, empresa, local e requisitos."; fv[bad[0]].focus(); return; }
    var id = fv.id.value, data = payload();
    if (modo === "demo") {
      if (id) lista = lista.map(function (v) { return v.id === id ? Object.assign({}, v, data) : v; });
      else lista.unshift(Object.assign({ id: "demo-" + Date.now(), status: "aberta", criadaEm: new Date().toISOString() }, data));
      V.demo.save(lista); fv.hidden = true; render(); return;
    }
    (id ? api("/vagas/" + encodeURIComponent(id), "PUT", data) : api("/vagas", "POST", data))
      .then(function () { fv.hidden = true; return load(); }).catch(fail);
  });

  function showLogin() { $("#painel").hidden = true; $("#login").hidden = false; $("#sair").hidden = true; $("#l-senha").focus(); }
  function showPanel() { $("#login").hidden = true; $("#painel").hidden = false; $("#sair").hidden = modo !== "servidor"; load().catch(fail); }

  $("#f-login").addEventListener("submit", function (e) {
    e.preventDefault();
    var n = $(".notice", this), senha = $("#l-senha").value;
    if (!senha) { n.className = "notice fail"; n.textContent = "Informe a senha."; return; }
    api("/login", "POST", { senha: senha }).then(function () { $("#l-senha").value = ""; showPanel(); })
      .catch(function (err) { n.className = "notice fail"; n.textContent = err.status === 429 ? "Muitas tentativas. Aguarde alguns minutos." : "Senha incorreta."; });
  });
  $("#sair").addEventListener("click", function () { api("/logout", "POST").finally(showLogin); });

  V.modo().then(function (m) {
    modo = m;
    if (m === "servidor") {
      info.textContent = "Cadastre, edite e encerre as vagas exibidas em Trabalhe conosco.";
      api("/me").then(showPanel).catch(showLogin);
    } else if (m === "demo") {
      info.innerHTML = "<strong>Demonstração da prévia:</strong> sem servidor ativo, as alterações ficam apenas neste navegador. Com o servidor configurado, esta área exige senha e grava as vagas no site.";
      showPanel();
    } else {
      info.textContent = "A gestão de vagas fica disponível quando o servidor do site estiver ativo.";
    }
  });
})();
