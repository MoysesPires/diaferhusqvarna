# Site DIAFER × Husqvarna

Site estático (HTML, CSS e JavaScript). Não precisa de banco de dados nem de PHP, então roda em qualquer plano da Hostgator.

## Páginas

- `index.html`: Home com toda a linha Husqvarna, oferta, a DIAFER, vídeo, episódio e lojas.
- `tratores-e-giro-zero.html`: página principal da campanha, com catálogo de tratores, giro zero e robôs, "Qual é a minha?", vídeo, serviços e dúvidas.
  - Link direto para os robôs: `tratores-e-giro-zero.html#catalogo-robos`.

## Como publicar na Hostgator

1. Entre no cPanel da Hostgator e abra o **Gerenciador de Arquivos**.
2. Abra a pasta `public_html`, ou a pasta do subdomínio, se for usar um (ex.: `husqvarna.diafer.com.br`).
3. Envie **todo o conteúdo** da pasta `site` mantendo as pastas: `index.html`, `tratores-e-giro-zero.html`, `.htaccess` e a pasta `assets`.
   - Dica: compacte a pasta `site` em .zip, envie o .zip e use "Extrair" no próprio Gerenciador.
   - O `.htaccess` começa com ponto e pode ficar oculto. Ative "Mostrar arquivos ocultos" nas configurações do Gerenciador.
4. Ative o SSL gratuito (AutoSSL) no cPanel. Depois, no `.htaccess`, apague o `#` das 3 linhas de "Força HTTPS".

## Onde trocar telefones, regras e vídeos

Tudo fica em **`assets/js/config.js`**. Para editar, abra o arquivo no Gerenciador de Arquivos e use o botão "Editar".

| O quê | Onde no `config.js` |
| --- | --- |
| WhatsApp de cada unidade | `whatsapp:` dentro de cada loja (55 + DDD + número, só números) |
| WhatsApp do atendimento do site | `vendaOnline.whatsapp` |
| Raio máximo das lojas (hoje 150 km) | `atendimento.raioKm` |
| Estados atendidos só por loja do mesmo estado (hoje SP) | `atendimento.mesmoEstado` |
| Divisão Matriz x DIAFER Pro | `divisaoItapeva` |
| Vídeo do player e link do episódio | `videoYoutubeId` e `episodioUrl` |

### Como o contato decide quem atende

A pessoa digita só a cidade; o estado vem junto (a busca cobre SP e PR). Quem mora em outro estado clica em "Moro fora de SP e PR". O visitante não vê qual unidade vai atender: o cartão diz só "Especialista DIAFER".

1. **Tratores e giro zero:** a loja mais próxima atende se a cidade estiver a até 150 km (`raioKm`).
2. **Demais máquinas** (roçadeira, robô, motosserra...): a loja mais próxima atende se estiver a até 100 km (`raioKmOutras`).
3. Mais longe que isso, o lead vai para o atendimento do site.
4. **Cidade de SP só é atendida por loja de SP, e cidade do PR só por loja do PR** (`mesmoEstado`).
5. **Fora de SP e PR**, sempre o atendimento do site.
6. Só lojas com WhatsApp recebem leads. A DIAFER Peças e Serviços (assistência técnica do Jardim Maringá) aparece no mapa e na lista, mas não recebe leads.
7. **Matriz x DIAFER Pro** (mesma cidade):
   - o giro zero profissional (Z460, Z560X, Z560XS) vai para a DIAFER Pro;
   - os demais modelos vão para a Matriz;
   - sem um modelo definido, a divisão é por sorteio meio a meio, e o mesmo visitante cai sempre na mesma unidade.
   - Para usar só o sorteio, troque `modo: "perfil"` por `modo: "sorteio"`.
8. A mensagem do WhatsApp já vem pronta e cita o modelo quando a pessoa chegou por um modelo (e a área, quando veio do seletor de área). A pessoa pode editar antes de enviar.
9. A oferta de 20% / 18x só aparece para tratores e giro zero.

### Vídeos dos modelos

Os vídeos de cada ficha de produto ficam na lista `VIDEOS`, no começo de `assets/js/catalogo.js`.
- `yt`: o código do vídeo no YouTube.
- `insta`: o link do post no Instagram.

Os vídeos só carregam quando a pessoa clica, para o site continuar leve.

## Depois de editar algum arquivo

Nos três HTML (Home, Tratores e Giro Zero, Assistência Técnica), os arquivos CSS e JS terminam em `?v=23`. Ao mudar qualquer CSS ou JS, troque para `?v=24` (e assim por diante) nos dois HTML, para o navegador de quem já visitou baixar a versão nova. Mudar só o `config.js` também pede essa troca.

## Rastreamento de anúncios

Cole o código do Pixel da Meta e da tag do Google (GA4 ou Google Ads) no `<head>` dos dois HTML, onde está o comentário "Cole aqui".

Quando alguém clica em "Chamar no WhatsApp", o site envia sozinho:

- `lead_whatsapp` no `dataLayer` (Google Tag Manager);
- `Contact` no Pixel da Meta;
- `generate_lead` no GA4.

Cada evento vai com o atendimento escolhido (id da unidade ou `site`), a cidade e o produto.

## Imagens e créditos

- Fotos de produto e ficha técnica: site oficial Husqvarna Brasil (husqvarna.com/br), dez/2026, sem preços.
- Fotos reais: visita Husqvarna à DIAFER (nov/2026).
- Mapa: malhas do IBGE, desenhado no próprio site (sem Google Maps, sem chave de API).

## Versão de teste no GitHub

A pasta do site está ligada ao repositório `MoysesPires/diaferhusqvarna`. Cada ajuste é enviado para lá e aparece em
https://moysespires.github.io/diaferhusqvarna/ em 1 ou 2 minutos.

## Página da Assistência Técnica

`assistencia-tecnica.html` fala da DIAFER Peças e Serviços, assistência técnica autorizada Husqvarna no Jardim Maringá. Ela não recebe leads do WhatsApp: os botões ligam para (15) 99640-4279 e abrem o Google Maps. As fotos estão em `assets/img/assistencia/` e vieram das fotos publicadas pela DIAFER no Google Maps.
