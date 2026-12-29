import { db } from "../../../db";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const asset = await db.asset.findUnique({ where: { id: (await params).id } });
  return asset
    ? new Response(new Uint8Array(asset.data), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public,max-age=31536000,immutable",
          "X-Content-Type-Options": "nosniff",
        },
      })
    : new Response(null, { status: 404 });
}
