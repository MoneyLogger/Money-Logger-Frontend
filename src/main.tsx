
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { initClarity } from "./app/lib/clarity";

  createRoot(document.getElementById("root")!).render(<App />);

  initClarity();

  // Offline support: cache the app shell so it opens without a network (production builds only,
  // so the dev server's hot reload is never served from a stale cache).
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
