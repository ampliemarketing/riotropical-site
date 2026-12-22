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
  modo: "publico",

  // Dado institucional de referência (2026). Atualize quando necessário.
  anosDeHistoria: 36,

  contato: {
    whatsappComercial: "556436210512",      // somente dígitos com DDI e DDD. Ex.: "5564999999999"
    telefone: "(64) 3621-0512", // texto de exibição. Ex.: "(64) 3600-0000"
    email: "",                  // e-mail comercial exibido no site
    endereco: "R. Benígno Rocha, Qd 3, Lt 01 — Vila Mariana, Rio Verde/GO, 75906-610",
    mapaUrl: "https://www.google.com/maps/search/?api=1&query=R.+Ben%C3%ADgno+Rocha+Vila+Mariana+Rio+Verde+GO+75906-610"
  },

  whatsapp: {
    rotulo: "Solicite seu orçamento",
    mensagem: "Olá! Acessei o site e gostaria de solicitar um orçamento de transporte."
  },

  redes: {
    instagram: "https://www.instagram.com/riotropicaltransportes/", // URL completa do perfil oficial
    facebook: "",
    linkedin: "",
    youtube: ""
    // Os 6 últimos posts do Instagram vêm do servidor (INSTAGRAM_TOKEN no .env).
  },

  midia: {
    // Caminhos das fotografias reais (ex.: "assets/img/fotos/operacao.webp").
    fotoDestaque: "/assets/img/fotos/destaque-v2.webp",
    fotoHistoria: "/assets/img/fotos/historia-v2.webp",
    fotoEquipe: "/assets/img/fotos/equipe.webp",
    // Vídeo institucional: link do YouTube/Vimeo ou arquivo .mp4.
    videoInstitucional: "/assets/video/institucional.mp4",
    frota: {
      "onibus-rodoviario": "/assets/img/fotos/frota-onibus-rodoviario.webp",
      "micro-onibus": "/assets/img/fotos/frota-micro-onibus.webp",
      "fly-12": "/assets/img/fotos/frota-micro-onibus.webp",
      "convencional": "/assets/img/fotos/frota-convencional.webp",
      "van": "/assets/img/fotos/frota-van.webp",
      "double-decker": "/assets/img/fotos/frota-double-decker.webp"
    }
  },

  // Endereço da API do servidor de envio. Vazio = mesmo domínio do site ("/api").
  // Use null para desativar (prévia estática sem servidor).
  api: ""
};
