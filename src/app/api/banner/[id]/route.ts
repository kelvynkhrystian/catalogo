import { db } from "../../../../db";
import { authorized } from "../../../login/actions";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const b = await db.banner.findUnique({ where: { id: (await params).id } });
  const now = new Date();
  if (
    !b ||
    ((!b.enabled ||
      (b.starts && b.starts > now) ||
      (b.ends && b.ends <= now)) &&
      !(await authorized()))
  )
    return new Response(null, { status: 404 });
  const size = b.data.length;
  const range = req.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0,
    end = range?.[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  return new Response(new Uint8Array(b.data.subarray(start, end + 1)), {
    status: range ? 206 : 200,
    headers: {
      "Content-Type": b.mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-cache",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      ...(range
        ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
        : {}),
    },
  });
}
