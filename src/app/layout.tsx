import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CoreArcade — Игровая платформа нового поколения",
  description: "Каталог авторских браузерных и загружаемых игр от студий «ХроноШар Games» и «GalaxyBall Studio».",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
