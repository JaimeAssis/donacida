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

## Como funciona o Pix

O navegador gera o QR Code e o Pix Copia e Cola a partir da chave e do valor escolhido. O botão ao lado da chave copia somente a chave, para digitar o valor manualmente no banco. Não há integração com Mercado Pago ou atualização automática da arrecadação.

## Créditos

- Fontes Nunito e DM Sans sob a SIL Open Font License. Licenças em `dist/vendor`.
- [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator), de Kazuhiko Arase, licença MIT.
- [Manual de Padrões para Iniciação do Pix](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf), do Banco Central do Brasil.
