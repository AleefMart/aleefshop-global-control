import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/admin/ui";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [
    { title: "Offline assistant — AleefShop Orbit" },
    { name: "description", content: "AleefShop offline assistant availability." },
    { property: "og:title", content: "Offline assistant — AleefShop Orbit" },
    { property: "og:description", content: "AleefShop offline assistant availability." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <PageHeader eyebrow="Claude AI" title="Assistant unavailable offline" desc="Open the connected app to use Claude. Your Grocery POS remains available in this file." />,
});