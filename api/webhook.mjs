import { createHmac, timingSafeEqual } from "node:crypto";

function assinaturaValida(request, id) {
  const assinatura = request.headers.get("x-signature") || "";
  const ts = assinatura.match(/(?:^|,)\s*ts=(\d+)/)?.[1];
  const v1 = assinatura.match(/(?:^|,)\s*v1=([a-f0-9]{64})(?:,|$)/i)?.[1];
  const pedido = request.headers.get("x-request-id");
  if (!ts || !v1 || !pedido) return false;
  const mensagem = `id:${id};request-id:${pedido};ts:${ts};`;
  const hash = createHmac("sha256", process.env.MP_WEBHOOK_SECRET).update(mensagem).digest();
  return timingSafeEqual(hash, Buffer.from(v1, "hex"));
}

async function enviarConversao(pagamento) {
  const { META_PIXEL_ID, META_ACCESS_TOKEN, SITE_URL, META_TEST_EVENT_CODE } = process.env;
  if (!/^\d+$/.test(META_PIXEL_ID) || !META_ACCESS_TOKEN || !SITE_URL) return false;
  if (pagamento.live_mode === false && !META_TEST_EVENT_CODE) return true;
  const { fbp, fbc, client_ip_address, client_user_agent, ad_id } = pagamento.metadata;
  const evento = {
    event_name: "Purchase",
    event_id: "pote-cheio-mp-" + pagamento.id,
    event_time: Math.floor(Date.parse(pagamento.date_approved) / 1000),
    action_source: "website",
    event_source_url: new URL(SITE_URL).origin + "/",
    user_data: { fbp, fbc, client_ip_address, client_user_agent },
    custom_data: {
      value: pagamento.transaction_amount,
      currency: "BRL",
      content_name: "Doação de ração · Pote Cheio",
      order_id: pagamento.external_reference,
      ad_id,
    },
  };
  const resposta = await fetch(`https://graph.facebook.com/v25.0/${META_PIXEL_ID}/events`, {
    method: "POST",
    headers: { Authorization: "Bearer " + META_ACCESS_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ data: [evento], test_event_code: META_TEST_EVENT_CODE }),
    signal: AbortSignal.timeout(7000),
  });
  return resposta.ok && (await resposta.json()).events_received === 1;
}

export async function POST(request) {
  if (!process.env.MP_WEBHOOK_SECRET || !process.env.MP_ACCESS_TOKEN) {
    return new Response(null, { status: 503 });
  }
  const params = new URL(request.url).searchParams;
  const id = params.get("data.id");
  if (!/^\d+$/.test(id) || !assinaturaValida(request, id)) {
    return new Response(null, { status: 401 });
  }
  const aviso = await request.json().catch(() => null);
  if (aviso?.type !== "payment" || String(aviso.data?.id) !== id) {
    return new Response(null, { status: 400 });
  }
  try {
    const resposta = await fetch("https://api.mercadopago.com/v1/payments/" + id, {
      headers: { Authorization: "Bearer " + process.env.MP_ACCESS_TOKEN },
      signal: AbortSignal.timeout(7000),
    });
    if (!resposta.ok) return new Response(null, { status: 502 });
    const pagamento = await resposta.json();
    if (String(pagamento.id) !== id || pagamento.status !== "approved" ||
        pagamento.currency_id !== "BRL" || !(pagamento.transaction_amount > 0) ||
        !pagamento.external_reference?.startsWith("pote-cheio-") ||
        ![true, "true"].includes(pagamento.metadata?.meta_consent)) {
      return new Response(null, { status: 200 });
    }
    // Uma falha temporária deve permitir que o Mercado Pago reenvie o webhook.
    const enviado = await enviarConversao(pagamento);
    return new Response(null, { status: enviado ? 200 : 503 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
