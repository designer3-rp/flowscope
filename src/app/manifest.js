export default function manifest() {
  return {
    name: "Álbum GP",
    short_name: "Álbum GP",
    description: "Álbum digital de figurinhas do grupo",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F6FB",
    theme_color: "#F4F6FB",
    icons: [{ src: "/icon.jpg", sizes: "512x512", type: "image/jpeg" }],
  };
}
