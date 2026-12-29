# Site DIAFER × Husqvarna

Site estático (HTML, CSS e JavaScript). Não precisa de banco de dados nem de PHP, então roda em qualquer plano da Hostgator.

## Páginas

- `index.html`: Home com toda a linha Husqvarna, oferta, a DIAFER, vídeo, episódio e lojas.
- `tratores-e-giro-zero.html`: página principal da campanha, com catálogo de tratores, giro zero e robôs, "Qual é a minha?", vídeo, serviços e dúvidas.
  - Link direto para os robôs: `tratores-e-giro-zero.html#catalogo-robos`.
- `linha-completa.html`: catálogo do resto da linha Husqvarna (116 modelos), com abas por categoria e busca por modelo.
  - Link direto para uma categoria: `linha-completa.html#rocadeiras` (também `#motosserras`, `#cortadores`, `#sopradores`, `#podadores`, `#aparadores`, `#motocultivadores`, `#agricola`, `#forca`, `#construcao`, `#oleo`).
  - Os dados ficam em `assets/js/linha.js` e as fotos em `assets/img/produtos/`. Tudo veio do site oficial da Husqvarna Brasil (dez/2026), sem preços.
  - Para tirar um modelo que a DIAFER não trabalha, apague o bloco dele em `linha.js` (de `{` até `}`).
- `assistencia-tecnica.html`: página da DIAFER Peças e Serviços.
  - Tem o catálogo "O que você pode encontrar", com 641 acessórios, lubrificantes e ferramentas Husqvarna, sem preço (dados em `assets/js/pecas-dados.js`, fotos em `assets/img/pecas/`). O texto avisa que o estoque varia.
  - Cada item é uma linha: `c` código, `n` nome, `g` grupo, `t` tipo, `a` em que máquinas serve, `i` foto (sem `i` aparece um desenho), `m` modelos do site. Para tirar um item, apague a linha dele.
  - Links prontos para divulgar: `assistencia-tecnica.html#pecas-rocadeiras` (abre um grupo), `?q=fio#pecas` (já busca) e `?para=143rs#pecas` (o que serve naquele modelo).
  - O número `acess` de cada modelo em `linha.js` e `produtos.js` é quantos itens servem nele. É ele que faz aparecer o botão "Acessórios para o..." na ficha.

## Como publicar na Hostgator

1. Entre no cPanel da Hostgator e abra o **Gerenciador de Arquivos**.
2. Abra a pasta `public_html`, ou a pasta do subdomínio, se for usar um (ex.: `husqvarna.diafer.com.br`).
3. Envie **todo o conteúdo** da pasta `site` mantendo as pastas: os quatro `.html`, `.htaccess`, a pasta `assets` e a pasta `m`.
   - Dica: compacte a pasta `site` em .zip, envie o .zip e use "Extrair" no próprio Gerenciador.
   - O `.htaccess` começa com ponto e pode ficar oculto. Ative "Mostrar arquivos ocultos" nas configurações do Gerenciador.
4. Ative o SSL gratuito (AutoSSL) no cPanel. Depois, no `.htaccess`, apague o `#` das 3 linhas de "Força HTTPS".

## Onde trocar telefones, regras e vídeos

Tudo fica em **`assets/js/config.js`**. Para editar, abra o arquivo no Gerenciador de Arquivos e use o botão "Editar".

| O quê | Onde no `config.js` |
| --- | --- |
| **Número único que recebe todos os atendimentos** (hoje (15) 99653-0956) | `whatsappUnico` (vazio = volta a dividir por loja) |
| WhatsApp de cada unidade | `whatsapp:` dentro de cada loja (55 + DDD + número, só números) |
| WhatsApp do atendimento do site | `vendaOnline.whatsapp` |
| Raio máximo das lojas (hoje 150 km) | `atendimento.raioKm` |
| Estados atendidos só por loja do mesmo estado (hoje SP) | `atendimento.mesmoEstado` |
| Divisão Matriz x DIAFER Pro (hoje desligada) | `divisaoItapeva` |
| Vídeo do player e link do episódio | `videoYoutubeId` e `episodioUrl` |

### Como o contato decide quem atende

**Hoje todos os atendimentos por WhatsApp caem no (15) 99653-0956** (`whatsappUnico` no `config.js`), inclusive Automower e os PDFs. O número também está escrito em `privacidade.html`. As regras abaixo continuam definindo só o nome da loja da região nos relatórios (campo `atendimento`), e voltam a definir o número se `whatsappUnico` ficar vazio.

A pessoa digita só a cidade; o estado vem junto (a busca cobre SP e PR). Quem mora em outro estado clica em "Moro fora de SP e PR". O visitante não vê qual unidade vai atender: o cartão diz só "Especialista DIAFER".

1. **Tratores e giro zero:** a loja mais próxima atende se a cidade estiver a até 150 km (`raioKm`).
2. **Demais máquinas** (roçadeira, robô, motosserra...): a loja mais próxima atende se estiver a até 100 km (`raioKmOutras`).
3. Mais longe que isso, o lead vai para o atendimento do site.
4. **Cidade de SP só é atendida por loja de SP, e cidade do PR só por loja do PR** (`mesmoEstado`).
5. **Fora de SP e PR**, sempre o atendimento do site.
6. Só lojas com WhatsApp recebem leads. A DIAFER Peças e Serviços (assistência técnica do Jardim Maringá) aparece no mapa e na lista, mas não recebe leads.
6b. **Robôs Automower:** sempre vão para o WhatsApp (15) 99762-5379, seja qual for a cidade ou o estado do cliente (`automower` no `config.js`).
6c. A pessoa também pode escolher a cidade tocando no nome ou no ícone de uma loja no mapa (no contato e no mapa da Home). Na lista de lojas da Home, tocar numa loja abre o contato já com aquela cidade.
7. **Itapeva:** todos os leads vão para a Matriz. A DIAFER Pro aparece no mapa e na lista com o telefone dela, mas não recebe leads (`whatsapp: ""` e `divisaoItapeva: null`).
8. A mensagem do WhatsApp já vem pronta e cita o modelo quando a pessoa chegou por um modelo (e a área, quando veio do seletor de área). No site ela só aparece para leitura; a pessoa edita no próprio WhatsApp.
9. A oferta de 20% / 18x só aparece para tratores e giro zero.

### Vídeos dos modelos

Os vídeos de cada ficha de produto ficam na lista `VIDEOS`, no começo de `assets/js/catalogo.js`.
- `yt`: o código do vídeo no YouTube.
- `insta`: o link do post no Instagram.

Os vídeos só carregam quando a pessoa clica, para o site continuar leve.

## Depois de editar algum arquivo

Nos cinco HTML (Home, Tratores e Giro Zero, Linha completa, Assistência Técnica, Privacidade), os arquivos CSS e JS terminam em `?v=32`. Ao mudar qualquer CSS ou JS, troque para `?v=33` (e assim por diante) em todos eles, para o navegador de quem já visitou baixar a versão nova. Mudar só o `config.js` também pede essa troca.

## Funções do catálogo (`assets/js/ferramentas.js`)

- **Compartilhar:** cada modelo tem um link próprio, `m/<modelo>.html` (ex.: `https://husqvarna.diafer.com.br/m/z560xs.html`). A prévia mostra a foto da máquina e o link abre direto na ficha.
- **Baixar PDF:** a ficha técnica sai em uma página, com a marca DIAFER, sem preço e sem a oferta (o arquivo continua circulando depois que a oferta acaba).
- **Minha lista:** junta vários modelos com quantidade e manda tudo em uma mensagem, pelas mesmas regras de atendimento. Lista com algum trator ou giro zero usa o raio de 150 km. Robôs vão em uma conversa separada, para o especialista Automower. A lista fica guardada só no aparelho da pessoa.
- **Busca geral:** lupa do topo, ou tecla `/`, em todas as páginas.
- **Fotos ou Lista:** troca o catálogo para uma visão compacta.

**Incluiu, tirou ou renomeou um modelo?** Rode `node ferramentas/gerar-links.mjs` para refazer a pasta `m/`. A pasta `ferramentas/` não precisa ir para a Hostgator; a pasta `m/` precisa.

## Régua "Qual o tamanho da sua área?"

As sugestões saem da ficha em `assets/js/produtos.js`: `rende` (m² por hora, já com 20% de folga) nos tratores e giro zero; `areaMax` (m²) e `rampa` (%) nos robôs. Mudou a ficha, mudou a sugestão. O site mostra só a máquina indicada, sem tempo de corte, de propósito. O limite de 10° dos tratores TS vem do manual do operador da Husqvarna.

## Medição (Google Analytics e Pixel da Meta)

Os códigos ficam em `assets/js/config.js`, em `medicao` (`ga4` e `pixel`). Google e Meta só carregam depois que a pessoa toca em "Aceitar" no aviso de cookies, e só no endereço oficial. O site de teste mostra o aviso, mas não envia nada.

- `generate_lead`: clique em "Chamar no WhatsApp", com o atendimento, a cidade e o produto. O nome da pessoa nunca vai para o Google.
- `clique_ligar`: toque em um telefone.

Para o Google Ads: marque `generate_lead` como evento principal no GA4 e importe em Metas > Conversões. Não é preciso código `AW-`.

Na Meta: o clique no WhatsApp chega como `Contact` (evento padrão, use como conversão) e o toque em telefone como `CliqueLigar`. Os eventos automáticos ficam desligados de propósito, para a Meta não ler botões nem campos.

O texto da página `privacidade.html` precisa ser aprovado pela empresa. Ao incluir outra ferramenta, atualize também essa página e o aviso.

## Imagens e créditos

- Fotos de produto e ficha técnica: site oficial Husqvarna Brasil (husqvarna.com/br), dez/2026, sem preços.
- Fotos reais: visita Husqvarna à DIAFER (nov/2026).
- Mapa: malhas do IBGE, desenhado no próprio site (sem Google Maps, sem chave de API).

## Versão de teste no GitHub

A pasta do site está ligada ao repositório `MoysesPires/diaferhusqvarna`. Cada ajuste é enviado para lá e aparece em
https://moysespires.github.io/diaferhusqvarna/ em 1 ou 2 minutos.

## Página da Assistência Técnica

`assistencia-tecnica.html` fala da DIAFER Peças e Serviços, assistência técnica autorizada Husqvarna no Jardim Maringá. Ela não recebe leads do WhatsApp: os botões ligam para (15) 99640-4279 e abrem o Google Maps. As fotos estão em `assets/img/assistencia/` e vieram das fotos publicadas pela DIAFER no Google Maps.

## Imagem do link (WhatsApp, Facebook, Instagram)

Quando alguém manda o link do site, a prévia usa `assets/img/og-diafer-husqvarna.jpg` (1200 x 630, logos DIAFER e Husqvarna).
O WhatsApp só aceita endereço completo, então as tags `og:image` e `og:url` dos quatro HTML apontam para o endereço oficial, `https://husqvarna.diafer.com.br/`.
Se o domínio mudar, troque esse endereço nos quatro HTML (busque por `husqvarna.diafer.com.br`).
O WhatsApp guarda a prévia de um link por um tempo: se mudar a imagem, troque também o nome do arquivo.
