import "./globals.css";

export const metadata = {
  title: "Álbum GP",
  description: "Álbum digital de figurinhas do grupo",
  appleWebApp: {
    capable: true,
    title: "Álbum GP",
    statusBarStyle: "default",
  },
};

export const viewport = {
  themeColor: "#F4F6FB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
