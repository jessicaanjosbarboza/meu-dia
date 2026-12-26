import type { Metadata } from "next";
import "./globals.css";
import InstallAppButton from "./install-app-button";

export const metadata: Metadata = { title: "Meu Dia | Organize sua rotina", description: "Seu espaço para organizar tarefas, compromissos e projetos.", manifest: "/manifest.json", themeColor: "#7867d8", appleWebApp: { capable: true, title: "Meu Dia", statusBarStyle: "default" } };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
