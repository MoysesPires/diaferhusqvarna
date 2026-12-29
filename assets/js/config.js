/* =====================================================================
   CONFIGURAÇÕES DO SITE  —  edite só este arquivo para trocar
   telefones, regras de atendimento, vídeos e textos da oferta.
   ===================================================================== */
window.SITE_CONFIG = {

  /* ---------------------------------------------------------------
     NÚMERO ÚNICO: todos os atendimentos por WhatsApp do site caem aqui
     (todas as cidades, todos os produtos, robôs e PDFs).
     Para voltar a dividir por loja, deixe vazio: whatsappUnico: ""
     e valem os números de cada loja, abaixo.
     --------------------------------------------------------------- */
  whatsappUnico: "5515996530956",      // (15) 99653-0956

  /* ---------------------------------------------------------------
     Lojas DIAFER. Só as que têm WhatsApp recebem leads.
     WhatsApp no formato 55 + DDD + número, só números.
     O visitante NÃO vê para qual unidade está falando.
     --------------------------------------------------------------- */
  lojas: [
    {
      id: "matriz",
      nome: "DIAFER Matriz",
      rotulo: "Itapeva · Matriz",
      cidade: "Itapeva", uf: "SP",
      endereco: "Av. Roberto Gemignani, 78 – Central Park",
      telefoneLoja: "(15) 3521-9900",
      lat: -23.9788, lng: -48.8764,
      whatsapp: "5515998335253"        // (15) 99833-5253
    },
    {
      id: "diafer-pro",
      nome: "DIAFER Pro",
      rotulo: "Itapeva · DIAFER Pro",
      cidade: "Itapeva", uf: "SP",
      endereco: "Av. Expedicionários de Itapeva, 233",
      telefoneLoja: "(15) 99763-8977",
      lat: -23.9788, lng: -48.8764,     // mesma cidade da Matriz (mesmo raio)
      ajusteMapa: [16, 14],              // só desloca o ponto no desenho para não cobrir a Matriz
      whatsapp: ""                      // não recebe leads: os de Itapeva vão para a Matriz
    },
    {
      id: "assistencia",
      nome: "DIAFER Peças e Serviços",
      rotulo: "Itapeva · DIAFER Peças e Serviços",
      destaque: "Assistência técnica autorizada Husqvarna",
      cidade: "Itapeva", uf: "SP",
      endereco: "R. Alexandrino de Morães, 340 – Jardim Maringá",
      telefoneLoja: "(15) 99640-4279",
      lat: -23.9888, lng: -48.8949,     // posição real (Google Maps)
      ajusteMapa: [-12, 16],             // só desloca o ponto no desenho para não cobrir a Matriz
      whatsapp: ""                      // não recebe leads: aparece só no mapa e na lista
    },
    {
      id: "itarare",
      nome: "DIAFER Itararé",
      cidade: "Itararé", uf: "SP",
      endereco: "R. São Pedro, 1938 – Jardim Claudina",
      telefoneLoja: "(15) 3532-4311",
      lat: -24.1085, lng: -49.3352,
      whatsapp: "5515991035172"        // (15) 99103-5172
    },
    {
      id: "capao-bonito",
      nome: "DIAFER Capão Bonito",
      cidade: "Capão Bonito", uf: "SP",
      endereco: "R. Antônio de Souza Lopes, 39 – Vila Nova",
      telefoneLoja: "(15) 3543-1290",
      lat: -24.0113, lng: -48.3482,
      whatsapp: "5515997099589"        // (15) 99709-9589
    },
    {
      id: "itapetininga",
      nome: "DIAFER Itapetininga",
      cidade: "Itapetininga", uf: "SP",
      endereco: "R. Padre Albuquerque, 931 – Centro",
      telefoneLoja: "(15) 3273-3665",
      lat: -23.5886, lng: -48.0483,
      whatsapp: "5515997598813"        // (15) 99759-8813
    },
    {
      id: "jaguariaiva",
      nome: "DIAFER Jaguariaíva",
      cidade: "Jaguariaíva", uf: "PR",
      endereco: "Av. Paulo da Cruz Pimentel, 362",
      telefoneLoja: "(43) 3072-0002",
      lat: -24.2439, lng: -49.7066,
      whatsapp: "5515996764559"        // (15) 99676-4559
    }
  ],

  /* Atendimento do site (vendas online). */
  vendaOnline: {
    nome: "Atendimento do site DIAFER",
    whatsapp: "5515991278746"          // (15) 99127-8746
  },

  // Robôs Automower: sempre este número, seja qual for a cidade do cliente
  automower: {
    nome: "Especialista Automower DIAFER",
    whatsapp: "5515997625379"          // (15) 99762-5379
  },

  /* ---------------------------------------------------------------
     REGRAS DE ATENDIMENTO
     1. Tratores e giro zero: a loja mais próxima atende se a cidade
        estiver a até "raioKm" (150 km). Mais longe: atendimento do site.
     2. Demais máquinas (roçadeira, robô, motosserra...): a loja mais
        próxima atende se estiver a até "raioKmOutras" (100 km).
        Mais longe: atendimento do site.
     3. Cidade de um estado listado em "mesmoEstado" só é atendida por
        loja do mesmo estado (SP atende SP, PR atende PR).
     4. Fora de SP e PR: sempre o atendimento do site.
     A oferta de 20% / 18x só aparece para tratores e giro zero.
     --------------------------------------------------------------- */
  atendimento: {
    raioKm: 150,
    raioKmOutras: 100,
    mesmoEstado: ["SP", "PR"],
    categoriasLoja: ["tratores", "giro-zero"]
  },

  /* Matriz x DIAFER Pro: desativado. Os leads de Itapeva vão só para a Matriz.
     Para voltar a dividir, troque null por { lojas: ["matriz", "diafer-pro"], modo: "sorteio" }. */
  divisaoItapeva: null,


  /* ---------------------------------------------------------------
     Vídeos
     --------------------------------------------------------------- */
  videoYoutubeId: "EMqtdHee-iY",       // player "As máquinas em ação"
  episodioUrl: "https://youtu.be/EMqtdHee-iY",
  instagramUrl: "https://www.instagram.com/diaferonline/",
  siteDiafer: "https://www.diafer.com.br",

  /* ---------------------------------------------------------------
     Google Analytics (ga4) e Pixel da Meta (pixel). Só contam no endereço oficial e só depois do
     aceite no aviso de cookies. Apague o código para desligar tudo.
     --------------------------------------------------------------- */
  medicao: { ga4: "G-4NPYLBLLWV", pixel: "1751944119778396", dominio: "husqvarna.diafer.com.br" },

  /* Oferta */
  oferta: {
    desconto: 20,
    parcelas: 18,
    linhas: "tratores e giro zero",
    aviso: "Condição válida para tratores e cortadores giro zero Husqvarna. 20% de desconto no pagamento à vista ou parcelamento em até 18x sem juros no cartão de crédito. Consulte validade, modelos e disponibilidade na loja."
  }
};

/* Aplica o número único (não precisa mexer aqui) */
(function (C) {
  if (!C.whatsappUnico) return;
  C.lojas.forEach((l) => { if (l.whatsapp) l.whatsapp = C.whatsappUnico; });
  C.vendaOnline.whatsapp = C.automower.whatsapp = C.whatsappUnico;
})(window.SITE_CONFIG);
