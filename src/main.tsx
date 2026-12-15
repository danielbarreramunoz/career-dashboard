import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App.tsx";
import { AmplifyBackendProvider } from "./lib/backendContext.tsx";
import { AuthProvider } from "./lib/authContext.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AmplifyBackendProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </AmplifyBackendProvider>
  </StrictMode>,
);
