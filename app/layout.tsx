import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow/latin-800.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";
export const metadata: Metadata = {
  title: "GameHub Cloud · Explorar",
  description: "Juegos de navegador, clásicos y arcade para jugar aquí, incluso sin conexión.",
};
export const viewport: Viewport = { themeColor: "#090c10" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
