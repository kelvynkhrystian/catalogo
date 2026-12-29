import { authorized } from "../actions";
import { exportCatalog, importCatalog } from "../../../catalogBackup";
import { db } from "../../../db";
import { revalidatePath } from "next/cache";
const limit = 64 * 1024 * 1024;
export async function GET() {
  if (!(await authorized())) return new Response(null, { status: 401 });
  const backup = await exportCatalog();
  const data = JSON.stringify(backup);
  if (Buffer.byteLength(data) > limit)
    return new Response("O catálogo excede 64 MB.", { status: 413 });
  await db.activity.create({
    data: {
      title: "Backup exportado",
      detail: backup.products.length + " produtos e configurações da loja.",
    },
  });
  return new Response(data, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'attachment; filename="catalogo-' +
        backup.created.slice(0, 10) +
        '.json"',
    },
  });
}
export async function POST(req: Request) {
  if (!(await authorized())) return new Response(null, { status: 401 });
  const mode = req.headers.get("X-Catalog-Backup");
  if (mode !== "preview" && mode !== "apply")
    return new Response(null, { status: 403 });
  if (!req.body || Number(req.headers.get("content-length")) > limit)
    return new Response(null, { status: 413 });
  const stream = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await stream.cancel();
      return new Response(null, { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const result = await importCatalog(
      JSON.parse(Buffer.concat(chunks).toString("utf8")),
      mode === "apply",
    );
    if (mode === "apply") revalidatePath("/", "layout");
    return Response.json(result);
  } catch {
    return new Response(null, { status: 422 });
  }
}
