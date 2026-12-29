import { db } from "./db";
import { exportCatalog } from "./catalogBackup";
import { gzip } from "node:zlib";
import { promisify } from "node:util";

export const afterDays = (days: number) =>
  new Date(Date.now() + days * 86400000);

export async function runDueBackup() {
  const config = await db.backupSchedule.findUniqueOrThrow({
    where: { id: 1 },
  });
  if (!config.days || config.nextRun.getTime() > Date.now()) return;
  // Reserva atômica entre processos. Uma interrupção libera a tarefa após 15 minutos.
  const lease = new Date(Date.now() + 900000);
  const owned = { id: 1, nextRun: lease, days: config.days };
  const claim = await db.backupSchedule.updateMany({
    where: { id: 1, nextRun: config.nextRun, days: config.days },
    data: { nextRun: lease },
  });
  if (!claim.count) return;
  try {
    const catalog = await exportCatalog();
    const json = JSON.stringify(catalog);
    if (Buffer.byteLength(json) > 64 * 1024 * 1024)
      throw Error("Limite de importação");
    const bytes = await promisify(gzip)(json);
    await db.$transaction(
      async (tx) => {
        const saved = await tx.backupSchedule.updateMany({
          where: owned,
          data: { failed: false, nextRun: afterDays(config.days) },
        });
        if (!saved.count) return;
        const snapshot = await tx.snapshot.create({
          data: { products: catalog.products.length },
        });
        const chunk = 512 * 1024;
        for (let i = 0; i < bytes.length; i += chunk) {
          await tx.snapshotPart.create({
            data: {
              snapshotId: snapshot.id,
              part: i / chunk,
              data: new Uint8Array(bytes.subarray(i, i + chunk)),
            },
          });
        }
        const old = await tx.snapshot.findMany({
          orderBy: { id: "desc" },
          skip: config.keep,
          select: { id: true },
        });
        if (old.length)
          await tx.snapshot.deleteMany({
            where: { id: { in: old.map((row) => row.id) } },
          });
        await tx.activity.create({
          data: {
            title: "Backup automático criado",
            detail:
              catalog.products.length + " produtos e configurações da loja.",
          },
        });
      },
      { timeout: 60000 },
    );
  } catch {
    const updated = await db.backupSchedule.updateMany({
      where: owned,
      data: { failed: true },
    });
    if (updated.count && !config.failed)
      await db.activity.create({
        data: {
          title: "Falha no backup automático",
          detail:
            "Confira o banco e o limite de 64 MB. Nova tentativa em 15 minutos.",
        },
      });
  }
}
