"use client";
import { useBusy } from "../../useBusy";
import type { ReactNode } from "react";
import { toast } from "sonner";

export default function DownloadLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const [busy, setBusy] = useBusy();
  return (
    <a
      href={href}
      download
      className={className}
      aria-busy={busy}
      aria-disabled={busy}
      onClick={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        try {
          const response = await fetch(href);
          if (
            !response.ok ||
            !response.headers.get("content-disposition")?.includes("attachment")
          ) {
            toast.error(
              response.status === 401
                ? "Entre novamente para baixar."
                : "Não foi possível baixar o arquivo.",
            );
            return;
          }
          const link = document.createElement("a");
          link.download =
            response.headers
              .get("content-disposition")
              ?.match(/filename="?([^";]+)"?/i)?.[1] || "download";
          link.href = URL.createObjectURL(await response.blob());
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        } catch {
          toast.error("Falha ao baixar. Confira a conexão.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </a>
  );
}
