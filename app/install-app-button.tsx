"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function InstallAppButton() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setInstalled(standalone);

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(error => {
        console.error("Não foi possível preparar a instalação do Meu Dia:", error);
      });
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setMessage("");
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
      setMessage("");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function installApp() {
    if (!installEvent) {
      setMessage("A instalação ainda não está disponível neste navegador. Abra o Meu Dia no Chrome atualizado.");
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallEvent(null);
  }

  if (installed) return <span className="install-installed" role="status">Aplicativo instalado</span>;

  return (
    <div className="install-wrap">
      <button type="button" className="install-button" onClick={() => void installApp()}>
        <span aria-hidden="true">↓</span> Baixar aplicativo
      </button>
      {message && <span className="install-message" role="status">{message}</span>}
    </div>
  );
}
