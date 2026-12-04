import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import { createQueryClient, Providers } from "@/App";
import { session } from "@/auth/session";
import { routes } from "@/routes";

import { type FakeServer, tokens } from "./fakeServer";

/** Render the whole app at `url`, optionally signed in as `role`. */
export function renderApp(server: FakeServer, url: string, role?: "owner" | "manager") {
  if (role !== undefined) session.start(tokens(role));
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  render(
    <Providers api={server.api} queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return Object.assign(router, { queryClient });
}
