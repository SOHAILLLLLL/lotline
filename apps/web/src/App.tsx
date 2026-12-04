import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect } from "react";

import { ApiProvider } from "./api/ApiContext";
import type { Api } from "./api/client";
import { ApiRequestError } from "./api/request";
import { session } from "./auth/session";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Retry only when the network might recover; a 4xx won't change by retrying.
        retry: (count, error) =>
          count < 2 && error instanceof ApiRequestError && error.code === "network",
        refetchOnWindowFocus: true,
      },
    },
  });
}

export function Providers({
  api,
  queryClient,
  children,
}: {
  api: Api;
  queryClient: QueryClient;
  children: ReactNode;
}) {
  // Whenever the session ends (sign-out OR expiry), drop every cached response so the next
  // person to sign in on this tab never sees the previous user's facility data (Law B-7).
  useEffect(
    () =>
      session.subscribe(() => {
        if (session.getState().user === null) queryClient.clear();
      }),
    [queryClient],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ApiProvider api={api}>{children}</ApiProvider>
    </QueryClientProvider>
  );
}
