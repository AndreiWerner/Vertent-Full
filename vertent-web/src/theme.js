// Fundo cartográfico compartilhado entre o viewer 3D e as telas de
// mensagem (sem terreno / erro), pra manter a mesma identidade visual
// em qualquer estado da aplicação.
export const cartographicBackground = {
  backgroundColor: "#ffffff",
  backgroundImage: `
    linear-gradient(#e5e5e5 1px, transparent 1px),
    linear-gradient(90deg, #e5e5e5 1px, transparent 1px)
  `,
  backgroundSize: "40px 40px",
};

// Tema escuro -- usado só quando a página é aberta com ?tema=escuro
// (versão web do app, terreno-app no navegador). O app no celular não
// passa esse parâmetro e continua com o fundo claro acima.
export const cartographicBackgroundEscuro = {
  backgroundColor: "#0F2419",
  backgroundImage: `
    radial-gradient(ellipse at 50% 45%, rgba(44,110,73,0.45) 0%, rgba(15,36,25,0) 65%),
    linear-gradient(rgba(149,213,178,0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(149,213,178,0.07) 1px, transparent 1px)
  `,
  backgroundSize: "100% 100%, 48px 48px, 48px 48px",
};
