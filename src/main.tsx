import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "@fontsource/pixelify-sans/latin-400.css";
import "@fontsource/pixelify-sans/latin-600.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.tsx";
import { startApp } from "./app/pwa.ts";

// Follows the visible area, so the phone keyboard never covers the terminal input.
const fit = () => document.documentElement.style.setProperty("--app-height", `${window.visualViewport?.height ?? window.innerHeight}px`);
window.visualViewport?.addEventListener("resize", fit);
window.addEventListener("resize", fit);
fit();
startApp();

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
