# Pote Cheio

Abra [dist/index.html](dist/index.html) no navegador para visualizar a campanha. A página é estática e funciona também sem servidor. As fontes, as imagens e a biblioteca do QR Code estão incluídas.

## Atualizar a arrecadação

1. Abra [dist/campanha.js](dist/campanha.js) no Bloco de Notas ou em um editor de texto.
2. Troque o número na linha `arrecadado: 145,` pelo total recebido. Para cento e sessenta reais e cinquenta centavos, escreva `arrecadado: 160.50,`. Mantenha a vírgula no fim da linha.
3. Se a meta mudar, edite `meta: 500,`. O percentual, a barra e o valor que falta são calculados pela página.
4. Salve o arquivo em UTF-8 e recarregue a página. Para atualizar uma versão hospedada, publique a alteração também.

A descrição e a história estão no mesmo arquivo. Edite os trechos entre aspas.

## Antes de divulgar

- As fotos originais estão em `assets/img/`. Para trocar uma foto, coloque a versão otimizada em `dist/assets/` e atualize o caminho em `campanha.js` nas propriedades `cao`, `gato` ou `donaCida`.
- Os campos do Pix usam provisoriamente o nome DONA CIDA e a cidade NAO INFORMADA. Confirme e atualize os dados da conta em `pix`. Confira a chave aleatória.
- Gere um Pix na página. Abra o aplicativo do banco e confira se o destinatário e o valor exibidos estão corretos. Você pode parar antes de confirmar qualquer transferência. A página não consulta a titularidade nem confirma pagamentos.
- Para hospedar em outro serviço de páginas estáticas, envie o conteúdo da pasta `dist` mantendo os subdiretórios. Prefira HTTPS para as funções de cópia e compartilhamento. Enquanto a página estiver privada, só o proprietário poderá abrir o link da prévia.

## Pix e doações pelo Mercado Pago

Ao abrir o arquivo localmente ou hospedar apenas a pasta `dist`, a página gera o Pix estático. Esse modo permite copiar a chave ou o código, mas a página não recebe confirmação do banco.

Na Vercel, publique a raiz do repositório com a pasta `api` e mantenha `dist` como diretório de saída. Com o token do Mercado Pago configurado, a página encaminha o doador ao Checkout Pro com o valor escolhido. O doador pode pagar por Pix. O total da campanha continua sendo atualizado manualmente.

## Ativar a medição na Vercel

Em **Settings → Environment Variables**, configure estas variáveis no ambiente de produção. Use a mesma aplicação do Mercado Pago para o token e o webhook.

| Variável | Valor |
| --- | --- |
| `SITE_URL` | Origem HTTPS do site, por exemplo `https://campanha.exemplo.com`, sem caminho |
| `META_PIXEL_ID` | ID numérico do Pixel ou conjunto de dados da campanha |
| `META_ACCESS_TOKEN` | Token da API de Conversões gerado nas configurações da fonte de dados da Meta |
| `MP_ACCESS_TOKEN` | Access Token de produção da aplicação do Mercado Pago |
| `MP_WEBHOOK_SECRET` | Assinatura secreta da configuração de Webhooks da mesma aplicação |

No Mercado Pago, em **Suas integrações → Webhooks**, selecione **Pagamentos** e cadastre a URL de produção `https://SEU-DOMINIO/api/webhook`. Copie a assinatura secreta para a variável acima. Faça um novo deploy após configurar as variáveis. Os tokens e a assinatura são exclusivos do servidor.

O endpoint `GET /api/doacao` deve mostrar o ID público e `checkout: true`. O navegador carrega o Pixel após a aceitação da medição. O botão **Privacidade** permite rever a escolha. Com consentimento, a preferência de pagamento leva os identificadores disponíveis do clique e do navegador, IP, agente do navegador e o código de anúncio. Sem consentimento, a doação continua disponível.

O Pixel envia `PageView` e `InitiateCheckout`. O webhook valida a assinatura, consulta o pagamento pelo ID e envia `Purchase` à Meta apenas para uma doação aprovada desta campanha com consentimento. O valor vem do Mercado Pago em BRL. Reenvios usam o mesmo `event_id`. O retorno do checkout não confirma pagamentos.

## Conferir a atribuição

1. Nos parâmetros de URL dos anúncios, use `utm_source=meta&utm_medium=paid_social&utm_content={{ad.id}}`. O site também lê o `fbclid` da visita. Confira se os redirecionamentos preservam a URL.
2. Em **Gerenciador de Eventos → Testar eventos**, abra o site, aceite a medição e escolha um valor. Verifique `PageView` e `InitiateCheckout`. O Pix pendente não deve gerar `Purchase`.
3. Para um teste com contas de teste do Mercado Pago, use um ambiente separado, o webhook de teste e a variável `META_TEST_EVENT_CODE` com o código da Meta. Verifique se o pagamento aprovado gera um evento do servidor com o valor correto. Retire o código de teste antes da publicação em produção.
4. No Gerenciador de Anúncios, compare no nível **Anúncios** as colunas **Compras no site**, **Valor de conversão das compras** e **Custo por compra**. A quantidade atribuída depende do consentimento e da janela de atribuição. Para conferir o total recebido, consulte o Mercado Pago.

[Variáveis na Vercel](https://vercel.com/docs/environment-variables) · [Checkout Pro](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/create-preference/post) · [Webhooks](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications) · [API de Conversões](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0/)

## Créditos

- Fontes Nunito e DM Sans sob a SIL Open Font License. Licenças em `dist/vendor`.
- [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator), de Kazuhiko Arase, licença MIT.
- [Manual de Padrões para Iniciação do Pix](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf), do Banco Central do Brasil.
