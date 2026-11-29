import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/app/App.tsx";
import "@/shared/styles/global.css";
import "@/shared/styles/responsive.css";
import "@/shared/styles/theme.css";
import { initTheme } from "@/shared/hooks/useTheme";

/* Apply the saved (or system) theme before the first paint so the page
   never flashes the wrong colors. */
initTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
