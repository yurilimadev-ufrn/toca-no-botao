import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toca no Botão",
  description: "Um site com apenas um botão. Clica nele aí!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
