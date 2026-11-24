// Standalone (file://) replacement for src/routes/__root.tsx: no SSR shell, same layout.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Outlet, createRootRouteWithContext } from "@tanstack/react-router";

import { AppShell } from "@/components/admin/AppShell";
import { AdminProvider } from "@/lib/admin/store";

function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="mt-2 text-muted-foreground">This page doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block text-primary underline">Go to dashboard</Link>
    </div>
  );
}

function Root() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AdminProvider>
        <AppShell>
          <Outlet />
        </AppShell>
      </AdminProvider>
    </QueryClientProvider>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: NotFound,
});
