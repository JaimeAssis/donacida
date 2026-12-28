"use strict";

const mensuracao = (() => {
  const painel = document.getElementById("medicao");
  const preferencias = document.getElementById("preferencias");
  const params = new URLSearchParams(location.search);
  const chegada = Date.now();
  const chave = "pote-cheio-medicao";
  let pixel;
  let aceita = false;

  function ativarPixel() {
    if (window.fbq) {
      window.fbq("consent", "grant");
      return;
    }
    const fbq = window.fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    window._fbq = fbq;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.append(script);
    fbq("init", pixel);
    fbq("track", "PageView");
  }

  function escolher(permitir) {
    aceita = permitir;
    painel.hidden = true;
    try {
      localStorage.setItem(chave, permitir ? "sim" : "nao");
    } catch {
      // A escolha continua válida nesta página quando o armazenamento é bloqueado.
    }
    if (permitir) ativarPixel();
    else {
      window.fbq?.("consent", "revoke");
      for (const nome of ["_fbp", "_fbc"]) {
        document.cookie = nome + "=; Max-Age=0; Path=/";
      }
    }
  }

  function iniciar(id) {
    if (!id) return;
    pixel = id;
    preferencias.hidden = false;
    preferencias.onclick = () => { painel.hidden = false; };
    document.getElementById("aceitar-medicao").onclick = () => escolher(true);
    document.getElementById("recusar-medicao").onclick = () => escolher(false);
    let anterior;
    try { anterior = localStorage.getItem(chave); } catch {}
    if (anterior === "sim") escolher(true);
    else if (anterior !== "nao") painel.hidden = false;
  }

  function cookie(nome) {
    return document.cookie.split("; ").find(item => item.startsWith(nome + "="))?.slice(nome.length + 1);
  }

  function atribuicao() {
    if (!aceita) return {};
    const clique = params.get("fbclid");
    return {
      consentimento: true,
      fbp: cookie("_fbp"),
      fbc: clique ? "fb.1." + chegada + "." + clique : cookie("_fbc"),
      anuncio: params.get("utm_content"),
    };
  }

  function checkout(centavos, referencia) {
    if (aceita) {
      window.fbq("track", "InitiateCheckout", {
        value: centavos / 100, currency: "BRL",
      }, { eventID: referencia });
    }
  }

  return { iniciar, atribuicao, checkout };
})();
