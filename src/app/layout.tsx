import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pesadelo Kit Room | Gestão de Uniformes AAAEFGA",
  description:
    "Sistema oficial de reserva e gestão de números de uniforme da Atlética Pesadelo (AAAEFGA, UnB Campus Gama - Engenharias).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full dark antialiased">
      <body className="min-h-full bg-[#09090B] text-[#F4F4F5] font-sans selection:bg-[#A91D48] selection:text-white">
        {children}
      </body>
    </html>
  );
}
