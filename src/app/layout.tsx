import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atlética Pesadelo | Gestão de Uniformes",
  description:
    "Sistema oficial de reserva e gestão de números de uniforme da Atlética Pesadelo (AAAEFGA, Universidade de Brasília - Campus Gama).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full dark antialiased">
      <body className="min-h-full bg-[#050507] text-[#F4F4F6] font-sans selection:bg-[#BE1E56] selection:text-white">
        {children}
      </body>
    </html>
  );
}
