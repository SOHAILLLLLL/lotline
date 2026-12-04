import "./styles/index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";

import { createApi } from "./api/client";
import { createQueryClient, Providers } from "./App";
import { restoreSession } from "./auth/restore";
import { initI18n } from "./i18n";
import { routes } from "./routes";

initI18n();
void restoreSession();

const root = document.getElementById("root");
if (root === null) throw new Error("#root missing from index.html");

createRoot(root).render(
  <StrictMode>
    <Providers api={createApi()} queryClient={createQueryClient()}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </Providers>
  </StrictMode>,
);
