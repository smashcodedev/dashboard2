import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./context/AuthContext.jsx";

// TEMPORARY (staging debugging): print every environment variable the app was built with, as soon as the site loads.
// Only VITE_* values are ever included in the browser build. REMOVE THIS BLOCK before merging staging into main.
console.log("[staging] environment variables:", import.meta.env);

// Do not re-read everything every time you return to the tab; data stays fresh 5 minutes (the Refresh button and live listeners keep it current).
const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 } } });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
