import { z } from "zod";
import { db } from "./db";
export const bannerFields = z
  .object({
    slot: z.enum(["inicio", "meio", "fim"]),
    title: z.string().trim().min(1).max(120),
    href: z
      .string()
      .trim()
      .max(1500)
      .refine(
        (v) =>
          !v ||
          (!/[\\\s]/.test(v) &&
            (/^\/(?!\/)/.test(v) ||
              (/^https?:\/\//i.test(v) && URL.canParse(v)))),
      ),
    enabled: z.boolean(),
    starts: z.coerce.date().nullable(),
    ends: z.coerce.date().nullable(),
    seconds: z.coerce.number().int().min(3).max(60),
  })
  .refine((b) => !b.starts || !b.ends || b.ends > b.starts);
export function banners(admin = false) {
  const now = new Date();
  return db.banner.findMany({
    where: admin
      ? {}
      : {
          enabled: true,
          AND: [
            { OR: [{ starts: null }, { starts: { lte: now } }] },
            { OR: [{ ends: null }, { ends: { gt: now } }] },
          ],
        },
    omit: { data: true },
    orderBy: [{ rank: "asc" }, { id: "asc" }],
  });
}
export type Slide = Awaited<ReturnType<typeof banners>>[number];
export function mediaType(buf: Buffer) {
  if (
    buf.toString("ascii", 4, 8) === "ftyp" &&
    /^(isom|iso[2-9]|mp4[12]|avc1|M4V )/.test(buf.toString("ascii", 8, 12))
  )
    return "video/mp4";
  if (
    buf.subarray(0, 4).toString("hex") === "1a45dfa3" &&
    buf.subarray(0, 256).includes("webm")
  )
    return "video/webm";
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return "";
}
