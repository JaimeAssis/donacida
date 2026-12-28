"use strict";

const config = window.campanha;
const el = id => document.getElementById(id);
const formato = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"});
const reais = valor => formato.format(valor);
const { meta, arrecadado, fotos, pix } = config;
const taxa = arrecadado * 100 / meta;
const progresso = Math.min(100, Math.max(0, taxa));
const percentual = Number(taxa.toFixed(1)).toLocaleString("pt-BR") + "%";

el("descricao").textContent = config.descricao;
for (const trecho of config.historia) {
  const p = document.createElement("p");
  p.textContent = trecho;
  el("historia").append(p);
}
el("foto-destaque").src = fotos.destaque;
el("foto-cao").src = fotos.cao;
el("foto-gato").src = fotos.gato;
el("foto-cida").src = fotos.donaCida;

const galeria = document.querySelector(".destaque");
const imagens = galeria.querySelectorAll("img");
const indicadores = document.querySelectorAll(".album-controls button:not(#pausar-fotos)");
const controle = el("pausar-fotos");
let atual = 0;
let intervalo;

function exibirFoto(indice) {
  imagens[atual].hidden = true;
  indicadores[atual].removeAttribute("aria-current");
  atual = (indice + imagens.length) % imagens.length;
  imagens[atual].hidden = false;
  indicadores[atual].setAttribute("aria-current", "true");
}

function alternarReproducao(ativa) {
  clearInterval(intervalo);
  controle.classList.toggle("pausado", !ativa);
  controle.setAttribute("aria-label", ativa ? "Pausar carrossel" : "Reproduzir carrossel");
  galeria.setAttribute("aria-live", ativa ? "off" : "polite");
  if (ativa) {
    intervalo = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]")) exibirFoto(atual + 1);
    }, 6000);
  }
}

function selecionarFoto(indice) {
  alternarReproducao(false);
  exibirFoto(indice);
}

el("foto-anterior").addEventListener("click", () => selecionarFoto(atual - 1));
el("foto-proxima").addEventListener("click", () => selecionarFoto(atual + 1));
indicadores.forEach((botao, indice) => {
  botao.addEventListener("click", () => selecionarFoto(indice));
});
controle.addEventListener("click", () => alternarReproducao(controle.classList.contains("pausado")));
alternarReproducao(!matchMedia("(prefers-reduced-motion: reduce)").matches);

let inicioToque;
galeria.addEventListener("pointerdown", evento => {
  inicioToque = evento.clientX;
  galeria.setPointerCapture(evento.pointerId);
});
galeria.addEventListener("pointerup", evento => {
  const distancia = evento.clientX - inicioToque;
  if (Math.abs(distancia) > 40) selecionarFoto(atual + (distancia < 0 ? 1 : -1));
});

el("arrecadado").textContent = reais(arrecadado);
el("meta").textContent = reais(meta);
el("percentual").textContent = percentual;
el("progresso").style.setProperty("--level", progresso + "%");
el("progresso").setAttribute("aria-valuenow", progresso.toFixed(2));
el("progresso").setAttribute("aria-valuetext", reais(arrecadado) + " arrecadados de " + reais(meta));
if (arrecadado < meta) {
  const destaque = document.createElement("b");
  destaque.textContent = reais(meta - arrecadado);
  el("falta").append("Faltam ", destaque, " para atingir a meta");
} else {
  el("falta").textContent = "Meta alcançada! Obrigado por ajudar.";
}
if (!progresso) document.querySelector(".marker").hidden = true;

const doacao = el("doar");
const formulario = el("escolher");
const entrada = el("valor");
const pagamento = el("pagar");
el("chave").value = pix.chave;

async function configurarDoacao() {
  if (location.protocol === "file:") return false;
  const resposta = await fetch("/api/doacao", { signal: AbortSignal.timeout(8000) });
  if (resposta.status === 404) return false;
  if (!resposta.ok) throw new Error("Configuração indisponível");
  const { pixel, checkout } = await resposta.json();
  mensuracao.iniciar(pixel);
  if (checkout) {
    el("metodo").textContent = "Doe via Pix pelo Mercado Pago";
    el("acao-doar").textContent = "Continuar para o Mercado Pago";
    el("instrucoes-pix").textContent = "Escolha Pix no Mercado Pago e use o QR Code ou o código no aplicativo do seu banco.";
  }
  return checkout;
}

const configuracao = configurarDoacao().catch(() => null);

function limparErro() {
  entrada.removeAttribute("aria-invalid");
  el("erro").textContent = "";
}

function escolherValor() {
  limparErro();
  doacao.querySelector(".status").textContent = "";
  pagamento.hidden = true;
  formulario.hidden = false;
  doacao.setAttribute("aria-labelledby", "titulo-doar");
  doacao.scrollTop = 0;
}

function abrirJanela(id) {
  const anterior = document.querySelector("dialog[open]");
  if (anterior) anterior.close();
  const janela = el(id);
  const status = janela.querySelector(".status");
  if (status) status.textContent = "";
  if (id === "doar") {
    formulario.reset();
    escolherValor();
  }
  janela.showModal();
  janela.scrollTop = 0;
}

for (const botao of document.querySelectorAll("[data-dialog]")) {
  botao.setAttribute("aria-haspopup", "dialog");
  botao.addEventListener("click", () => abrirJanela(botao.dataset.dialog));
}
for (const janela of document.querySelectorAll("dialog")) {
  janela.querySelector("[data-close]").addEventListener("click", () => janela.close());
  janela.addEventListener("click", evento => {
    if (evento.target !== janela) return;
    const r = janela.getBoundingClientRect();
    if (evento.clientX < r.left || evento.clientX > r.right ||
        evento.clientY < r.top || evento.clientY > r.bottom) janela.close();
  });
}

async function iniciarDoacao(centavos) {
  const botoes = formulario.querySelectorAll("button");
  for (const botao of botoes) botao.disabled = true;
  try {
    const checkout = await configuracao;
    if (checkout === false) return gerarPix(centavos);
    if (!checkout) throw new Error("Configuração indisponível");
    el("erro").textContent = "Preparando sua doação…";
    const resposta = await fetch("/api/doacao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ centavos, ...mensuracao.atribuicao() }),
      signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) throw new Error("Checkout indisponível");
    const { url, referencia } = await resposta.json();
    if (!doacao.open) return;
    mensuracao.checkout(centavos, referencia);
    location.assign(url);
  } catch {
    el("erro").textContent = "Não foi possível iniciar a doação. Recarregue a página e tente novamente.";
  } finally {
    for (const botao of botoes) botao.disabled = false;
  }
}

function gerarPix(centavos) {
  try {
    const codigo = pixEstatico(pix, centavos);
    const qr = qrcode(0, "M");
    qr.addData(codigo, "Byte");
    qr.make();
    el("qr").innerHTML = qr.createSvgTag({scalable:true, cellSize:4, margin:16});
    el("payload").value = codigo;
    el("total").textContent = reais(centavos / 100);
    formulario.hidden = true;
    pagamento.hidden = false;
    doacao.setAttribute("aria-labelledby", "titulo-pix");
    doacao.scrollTop = 0;
    el("titulo-pix").focus({preventScroll:true});
  } catch (erro) {
    el("erro").textContent = "Não foi possível gerar o Pix. Confira o valor ou tente novamente mais tarde.";
    console.error(erro);
  }
}

for (const botao of formulario.querySelectorAll("[data-value]")) {
  botao.addEventListener("click", () => {
    entrada.value = botao.dataset.value + ",00";
    limparErro();
    iniciarDoacao(lerCentavos(entrada.value));
  });
}
el("outro").addEventListener("click", () => {
  entrada.focus();
  entrada.select();
});
el("alterar").addEventListener("click", () => {
  escolherValor();
  entrada.focus();
  entrada.select();
});
entrada.addEventListener("input", limparErro);
formulario.addEventListener("submit", evento => {
  evento.preventDefault();
  const centavos = lerCentavos(entrada.value);
  if (centavos === null) {
    entrada.setAttribute("aria-invalid", "true");
    el("erro").textContent = "Digite um valor maior que zero com até duas casas decimais, como 12,50.";
    entrada.focus();
    return;
  }
  iniciarDoacao(centavos);
});

const endereco = new URL(location.href);
endereco.search = "";
endereco.hash = "";
const local = location.protocol === "file:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const convite = "Ajude a Dona Cida a comprar ração para cães e gatos em situação de rua na campanha Pote Cheio.";
if (local) {
  el("share-hint").textContent = "Copie o convite e envie com o link da campanha quando a página estiver publicada.";
  el("convite").value = convite;
  document.querySelector('[data-copy="convite"] span').textContent = "Copiar convite";
} else {
  el("convite").value = endereco.href;
  if (navigator.share) {
    el("share-native").hidden = false;
    el("share-native").addEventListener("click", async () => {
      try {
        await navigator.share({title:"Pote Cheio", text:convite, url:endereco.href});
      } catch (erro) {
        if (erro.name !== "AbortError") {
          el("divulgar").querySelector(".status").textContent = "Use o botão Copiar link para compartilhar.";
        }
      }
    });
  }
}

for (const campo of document.querySelectorAll(".selectable")) {
  campo.addEventListener("click", () => campo.select());
}
const avisos = {payload:"Código Pix copiado!", chave:"Chave Pix copiada!", convite:local ? "Convite copiado!" : "Link copiado!"};
for (const botao of document.querySelectorAll("[data-copy]")) {
  botao.addEventListener("click", async () => {
    const campo = el(botao.dataset.copy);
    const status = botao.closest("dialog").querySelector(".status");
    let copiado = false;
    try {
      await navigator.clipboard.writeText(campo.value);
      copiado = true;
    } catch {
      campo.focus();
      campo.select();
      try { copiado = document.execCommand("copy"); } catch {}
    }
    status.textContent = copiado ? avisos[campo.id] : "Selecione e copie o texto acima manualmente.";
    status.scrollIntoView({block:"nearest"});
  });
}
