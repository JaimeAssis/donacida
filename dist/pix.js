"use strict";

// BR Code estático. Os tamanhos abaixo são em bytes, com conteúdo ASCII.
// Manual de Padrões para Iniciação do Pix, Banco Central do Brasil.
function campo(id, texto) {
  return id + String(texto.length).padStart(2, "0") + texto;
}

function campoAlfanumerico(texto, limite) {
  const normalizado = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/ +/g, " ").trim();
  return normalizado.slice(0, limite).trim();
}

function crc16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = ((crc << 1) ^ ((crc & 0x8000) ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// O valor é tratado em centavos inteiros. Não arredondar a escolha do doador.
function lerCentavos(valor) {
  const entrada = valor.trim().replace(/^R\$\s*/i, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+(?=,))(?:[,.]\d{1,2})?$/.test(entrada)) return null;
  const decimal = entrada.includes(",") ? entrada.replaceAll(".", "").replace(",", ".") : entrada;
  const [inteiro, fracao = ""] = decimal.split(".");
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, "0"));
  return centavos > 0 && centavos <= 999999999999 ? centavos : null;
}

function pixEstatico({ chave, nome, cidade }, centavos) {
  if (!Number.isSafeInteger(centavos) || centavos < 1 || centavos > 999999999999) {
    throw new Error("Valor de doação inválido.");
  }
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(chave)) {
    throw new Error("A chave aleatória configurada é inválida.");
  }
  const recebedor = campoAlfanumerico(nome, 25);
  const municipio = campoAlfanumerico(cidade, 15);
  if (!recebedor || !municipio) throw new Error("Preencha o nome e a cidade do recebedor.");
  const valor = Math.floor(centavos / 100) + "." + String(centavos % 100).padStart(2,"0");
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
  const dados = campo("00", "01") + campo("26", conta) + campo("52", "0000") +
    campo("53", "986") + campo("54", valor) + campo("58", "BR") +
    campo("59", recebedor) + campo("60", municipio) + campo("62", campo("05", "***")) + "6304";
  return dados + crc16(dados);
}
