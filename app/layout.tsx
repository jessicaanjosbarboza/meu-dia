import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Meu Dia | Organize sua rotina", description: "Seu espaço para organizar tarefas, compromissos e projetos." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
