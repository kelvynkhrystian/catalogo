import PageFlow from "../PageFlow";
import { Suspense } from "react";
import "@fontsource-variable/nunito";
import "./base.scss";
import { store } from "../db";
import { Toaster } from "sonner";
import type { CSSProperties, ReactNode } from "react";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const s = await store();
  return {
    title: "Ari das Havaianas",
    description: "Encontre seu par e faça seu pedido pelo WhatsApp.",
    icons: { icon: s.favicon || "/sacola.svg" },
  };
}
export default async function Layout({ children }: { children: ReactNode }) {
  const s = await store();
  return (
    <html
      lang="pt-BR"
      style={
        {
          "--red": s.primaryColor,
          "--bg": s.background,
        } as CSSProperties
      }
    >
      <body>
        {children}
        <Suspense fallback={null}>
          <PageFlow />
        </Suspense>
        <Toaster richColors position="bottom-center" />
      </body>
    </html>
  );
}
