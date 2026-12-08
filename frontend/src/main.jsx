import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Global tokens load first so each component's own CSS can build on them.
import "./index.css";
import App from "./components/App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
