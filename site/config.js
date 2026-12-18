/* ============================================================
   CONFIGURAÇÃO DO SITE — Rio Tropical · Mimo · Big
   Edite apenas este arquivo para atualizar dados públicos.
   Campos vazios ("") são tratados como PENDENTES:
   - na prévia de edição aparecem destacados;
   - na versão pública ficam ocultos.
   E-mails de destino dos formulários e senha da gestão ficam
   no servidor (arquivo .env), não aqui.
   ============================================================ */
window.SITE_CONFIG = {
  // "previa" mostra os itens pendentes destacados; "publico" mostra só o conteúdo validado.
  modo: "previa",

  // Dado institucional de referência (2026). Atualize quando necessário.
  anosDeHistoria: 36,

  contato: {
    whatsappComercial: "",      // somente dígitos com DDI e DDD. Ex.: "5564999999999"
    telefone: "",               // texto de exibição. Ex.: "(64) 3600-0000"
    email: "",                  // e-mail comercial exibido no site
    endereco: "",               // Ex.: "Rua X, 123 — Bairro, Rio Verde/GO"
    mapaUrl: ""                 // link do Google Maps (opcional)
  },

  whatsapp: {
    rotulo: "Solicite seu orçamento",
    mensagem: "Olá! Acessei o site e gostaria de solicitar um orçamento de transporte."
  },

  redes: {
    instagram: "",              // URL completa do perfil oficial
    facebook: "",
    linkedin: "",
    youtube: "",
    // Feed incorporado: URL de iframe de um serviço de widget (ex.: Behold, LightWidget, SnapWidget).
    // Vazio = exibe o layout de links para as redes.
    feedEmbedUrl: ""
  },

  midia: {
    // Caminhos das fotografias reais (ex.: "assets/img/fotos/operacao.webp").
    fotoDestaque: "",
    fotoHistoria: "",
    fotoEquipe: "",
    // Vídeo institucional: link do YouTube/Vimeo ou arquivo .mp4.
    videoInstitucional: "",
    frota: {
      "onibus-rodoviario": "",
      "micro-onibus": "",
      "fly-12": "",
      "convencional": "",
      "van": "",
      "double-decker": ""
    }
  },

  // Endereço da API do servidor de envio. Vazio = mesmo domínio do site ("/api").
  // Use null para desativar (prévia estática sem servidor).
  api: ""
};
