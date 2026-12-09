import React from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./bombus"; // tokens, fonts, component styles and window.Bombus — load once, first
import "./app.css";
import Root from "./Root.jsx";

if (import.meta.env.PROD) registerSW({ immediate: true });

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
