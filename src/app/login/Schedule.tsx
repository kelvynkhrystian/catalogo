import DownloadLink from "./DownloadLink";
import Submit from "./Submit";
import { db } from "../../db";
import { afterDays } from "../../autoBackup";
import { authorized } from "./actions";
import { redirect } from "next/navigation";
import {
  History,
  Download,
  Trash2,
  EllipsisVertical,
  Archive,
} from "lucide-react";
import styles from "./admin.module.scss";
async function removeCopy(id: number) {
  "use server";
  if (!(await authorized())) redirect("/login");
  const removed = await db.$transaction(async (tx) => {
    const copy = await tx.snapshot.findUnique({ where: { id } });
    if (!copy) return false;
    const { count } = await tx.snapshot.deleteMany({ where: { id } });
    if (!count) return false;
    await tx.activity.create({
      data: {
        title: "Backup automático excluído",
        detail: "Cópia #" + id + " de " + date(copy.created),
      },
    });
    return true;
  });
  redirect("/login?tab=backup&" + (removed ? "ok=1" : "erro=1"));
}
async function save(form: FormData) {
  "use server";
  if (!(await authorized())) redirect("/login");
  const days = Number(form.get("days")),
    keep = Number(form.get("keep"));
  if (![0, 1, 7, 30].includes(days) || ![3, 7, 10, 15, 30].includes(keep))
    redirect("/login?tab=backup&erro=1");
  await db.$transaction(async (tx) => {
    const current = await tx.backupSchedule.findUniqueOrThrow({
      where: { id: 1 },
    });
    await tx.backupSchedule.update({
      where: { id: 1 },
      data: {
        days,
        keep,
        ...(days !== current.days
          ? { nextRun: afterDays(days), failed: false }
          : {}),
      },
    });
    await tx.activity.create({
      data: {
        title: "Agenda de backup alterada",
        detail: days
          ? "A cada " + days + " dia(s), mantendo " + keep + " cópias."
          : "Backup automático pausado.",
      },
    });
  });
  redirect("/login?tab=backup&ok=1");
}
function date(d: Date) {
  return d.toLocaleString("pt-BR", {
    timeZone: "America/Boa_Vista",
    dateStyle: "short",
    timeStyle: "short",
  });
}
export default async function Schedule() {
  const config = await db.backupSchedule.findUniqueOrThrow({
    where: { id: 1 },
  });
  const copies = await db.snapshot.findMany({ orderBy: { id: "desc" } });
  return (
    <>
      <section>
        <h2>
          <History size={20} />
          Backup automático
        </h2>
        <form action={save}>
          <label>
            Frequência
            <select name="days" defaultValue={config.days}>
              <option value="1">Diária</option>
              <option value="7">Semanal</option>
              <option value="30">A cada 30 dias</option>
              <option value="0">Pausado</option>
            </select>
          </label>
          <label>
            Guardar
            <select name="keep" defaultValue={config.keep}>
              {[3, 7, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n} cópias
                </option>
              ))}
            </select>
          </label>
          <p>
            {config.days
              ? (config.failed
                  ? "Falha. Nova tentativa em "
                  : "Próxima cópia em ") +
                date(config.nextRun) +
                "."
              : "Agenda pausada."}
          </p>
          <Submit>Salvar agendamento</Submit>
        </form>
        <p>
          As novas cópias incluem catálogo, banners, fotos, pedidos, despesas,
          notificações, registros, visitas e agenda. Guarde uma cópia fora do
          servidor.
        </p>
      </section>
      <section>
        <h2>Cópias automáticas</h2>
        {copies.length === 0 && <p>Nenhuma cópia criada.</p>}
        {copies.map((c) => (
          <div className={styles.copyRow} key={c.id}>
            <div className={styles.backupLink}>
              <Archive size={22} />
              <span>
                {date(c.created)}
                <small>{c.products} produtos</small>
              </span>
            </div>
            <details name="copies">
              <summary aria-label={"Opções da cópia de " + date(c.created)}>
                <EllipsisVertical size={21} />
              </summary>
              <div>
                <DownloadLink href={"/login/backup?id=" + c.id}>
                  <Download size={18} />
                  Baixar
                </DownloadLink>
                <form action={removeCopy.bind(null, c.id)}>
                  <Submit
                    confirmation={
                      "Excluir permanentemente a cópia de " +
                      date(c.created) +
                      "? Os dados da loja serão mantidos."
                    }
                    aria-label={"Excluir cópia de " + date(c.created)}
                  >
                    <Trash2 size={19} />
                    Excluir
                  </Submit>
                </form>
              </div>
            </details>
          </div>
        ))}
      </section>
    </>
  );
}
