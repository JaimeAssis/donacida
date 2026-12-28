import { randomUUID } from "node:crypto";
import { isIP } from "node:net";

const pixel = process.env.META_PIXEL_ID;
const token = process.env.MP_ACCESS_TOKEN;
const site = process.env.SITE_URL;

function atribuir(request, dados) {
  if (dados.consentimento !== true || !pixel) return {};
  const metadata = { meta_consent: true };
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (isIP(ip)) metadata.client_ip_address = ip;
  metadata.client_user_agent = request.headers.get("user-agent")?.slice(0, 512);
  for (const nome of ["fbp", "fbc"]) {
    const valor = dados[nome];
    if (typeof valor === "string" && /^fb\.\d+\.\d{13}\.[\w.-]{1,512}$/.test(valor)) {
      metadata[nome] = valor;
    }
  }
  if (typeof dados.anuncio === "string" && /^[\w-]{1,64}$/.test(dados.anuncio)) {
    metadata.ad_id = dados.anuncio;
  }
  return metadata;
}

export function GET() {
  return Response.json({
    pixel: /^\d+$/.test(pixel) ? pixel : null,
    checkout: Boolean(token),
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  if (!token || !site?.startsWith("https://")) return new Response(null, { status: 503 });
  const origem = new URL(site).origin;
  if (request.headers.get("origin") !== origem) return new Response(null, { status: 403 });
  const dados = await request.json().catch(() => null);
  const centavos = dados?.centavos;
  if (!Number.isSafeInteger(centavos) || centavos < 1 || centavos > 999999999999) {
    return new Response(null, { status: 400 });
  }
  const referencia = "pote-cheio-" + randomUUID();
  const preferencia = {
    external_reference: referencia,
    items: [{
      title: "Doação de ração · Pote Cheio",
      quantity: 1,
      currency_id: "BRL",
      unit_price: centavos / 100,
    }],
    metadata: atribuir(request, dados),
    payment_methods: { default_payment_method_id: "pix" },
    back_urls: { success: origem, pending: origem, failure: origem },
  };
  try {
    const resposta = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(preferencia),
      signal: AbortSignal.timeout(10000),
    });
    if (!resposta.ok) return new Response(null, { status: 502 });
    const { init_point } = await resposta.json();
    const url = new URL(init_point);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".mercadopago.com.br")) {
      return new Response(null, { status: 502 });
    }
    return Response.json({ url: url.href, referencia });
  } catch {
    return new Response(null, { status: 502 });
  }
}
