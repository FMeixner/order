import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Schriften lokal: keine Verbindung zu Google, funktionieren offline
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/oswald/latin-500.css";
import "@fontsource/oswald/latin-600.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./index.css";
import App from "./App";
import { Rescue } from "./ui/Rescue";

createRoot(document.getElementById("root")!).render(<StrictMode><Rescue><App /></Rescue></StrictMode>);

// Neue Version veröffentlicht, während die alte offen war: fehlende Teile gibt es auf dem Server nicht mehr → einmal neu laden
window.addEventListener("vite:preloadError", () => {
  try { if (Date.now() - Number(sessionStorage.getItem("order:reload") ?? 0) < 60_000) return; sessionStorage.setItem("order:reload", String(Date.now())); } catch { return; }
  location.reload();
});

// Offline-Fähigkeit: nur in der normalen Web-Ausgabe, nicht in der Einzeldatei-Vorschau
if ("serviceWorker" in navigator && import.meta.env.PROD && !__SINGLE__ && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
