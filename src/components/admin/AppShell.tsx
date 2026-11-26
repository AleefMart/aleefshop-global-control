import { useRouterState } from "@tanstack/react-router";
import { Bell, Command as CommandIcon, Languages, MapPin, Menu, Search } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import { LANGUAGES, type Lang } from "@/lib/admin/i18n";
import { useAdmin } from "@/lib/admin/store";
import { CommandSearch } from "./CommandSearch";
import { ScopeFilters } from "./ScopeFilters";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const a = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const loc = getCountry(a.location);
  const crumb = path === "/" ? a.t("dashboard") : path.split("/").filter(Boolean).map((p) => p.replace(/-/g, " ")).join(" / ");

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-e bg-sidebar lg:block">
        <Sidebar />
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 md:px-6">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu />
            </Button>
            <div className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
              <span className="text-muted-foreground">AleefShop</span>
              <span className="text-muted-foreground">/</span>
              <span className="truncate font-medium capitalize">{crumb}</span>
            </div>
            <Button
              variant="outline"
              aria-label={a.t("search")}
              onClick={() => setSearchOpen(true)}
              className="ms-auto flex h-9 min-w-0 max-w-sm flex-1 items-center justify-start gap-2 rounded-md border bg-surface px-3 text-sm text-muted-foreground hover:border-primary/40"
            >
              <Search className="size-4" />
              <span className="truncate">{a.t("search")}</span>
              <kbd className="ms-auto hidden items-center gap-0.5 rounded border px-1.5 font-mono text-[0.65rem] sm:flex">
                <CommandIcon className="size-3" />K
              </kbd>
            </Button>
            <Select value={a.lang} onValueChange={(v) => a.update((d) => ({ ...d, lang: v as Lang }))}>
              <SelectTrigger className="h-9 w-auto gap-1.5 bg-surface text-xs" aria-label="Language">
                <Languages className="size-4 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{l.native}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={a.location ?? "none"}
              onValueChange={(v) => a.update((d) => ({ ...d, location: v === "none" ? null : v }), `Current location set to ${v}`)}
            >
              <SelectTrigger className="hidden h-9 w-auto gap-1.5 bg-surface text-xs md:flex" aria-label="Current location">
                <MapPin className="size-4 text-saffron" />
                <SelectValue>{loc ? `${loc.flag} ${loc.code}` : "Location"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No location</SelectItem>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="hidden items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-2 py-1 font-mono text-[0.65rem] text-success xl:flex">
              <span className="size-1.5 rounded-full bg-current animate-pulse-dot" /> LIVE
            </span>
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
              <Bell />
              {a.audit.length > 0 && <span className="absolute end-2 top-2 size-1.5 rounded-full bg-saffron" />}
            </Button>
          </div>
        </header>
        <ScopeFilters />
        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <Toaster position="bottom-right" />
    </div>
  );
}
