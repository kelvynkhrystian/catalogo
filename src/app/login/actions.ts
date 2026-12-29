"use server";
import { encodePassword, verifyPassword } from "../../password";
import { db, log } from "../../db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import type { Prisma } from "@prisma/client";
import { purchase, quote, money } from "../../shop";
const digest = (v: string) => createHash("sha256").update(v).digest();
const key = "ari_admin";
const attempts: number[] = [];
export async function authorized() {
  const token = (await cookies()).get(key)?.value;
  if (!token) return false;
  const session = await db.session.findUnique({
    where: { hash: digest(token).toString("hex") },
  });
  return !!session && session.expires > new Date();
}
async function guard() {
  if (!(await authorized())) redirect("/login");
}
function limited() {
  while (attempts.length && attempts[0] < Date.now() - 60000) attempts.shift();
  if (attempts.length >= 10) return true;
  attempts.push(Date.now());
  return false;
}
const emailField = z.email().max(254);
function emailOf(form: FormData) {
  return String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
}
function newPassword(form: FormData) {
  const password = String(form.get("password") ?? "");
  return password.length >= 12 &&
    password.length <= 128 &&
    password === form.get("confirm") &&
    password !== process.env.ADMIN_PASSWORD
    ? password
    : null;
}
export async function recover(form: FormData) {
  const fail = "/login?recover=1&erro=acesso";
  const secret = process.env.ADMIN_PASSWORD;
  const email = emailOf(form),
    password = newPassword(form);
  if (
    limited() ||
    !secret ||
    secret.length < 12 ||
    !timingSafeEqual(digest(String(form.get("key") ?? "")), digest(secret)) ||
    !emailField.safeParse(email).success ||
    !password
  )
    redirect(fail);
  const account = await db.adminAccount.findUnique({ where: { id: 1 } });
  if (account && account.email !== email) redirect(fail);
  const passwordHash = await encodePassword(password);
  await db.$transaction([
    account
      ? db.adminAccount.update({
          where: { id: 1, email },
          data: { passwordHash },
        })
      : db.adminAccount.create({ data: { email, passwordHash } }),
    db.session.deleteMany(),
    db.activity.create({
      data: {
        title: account ? "Senha redefinida" : "Conta administrativa criada",
        detail: "Chave de recuperação usada. Sessões encerradas.",
      },
    }),
  ]);
  (await cookies()).delete(key);
  redirect("/login?ok=acesso");
}
export async function changeAccess(form: FormData) {
  await guard();
  const fail = "/login?tab=credenciais&erro=acesso";
  const account = await db.adminAccount.findUnique({ where: { id: 1 } });
  const current = String(form.get("current") ?? "");
  if (
    limited() ||
    !account ||
    current.length > 128 ||
    !(await verifyPassword(current, account.passwordHash))
  )
    redirect(fail);
  const email = emailOf(form),
    password = newPassword(form);
  const changingEmail = form.has("email");
  if (
    changingEmail
      ? !emailField.safeParse(email).success || email === account.email
      : !password || password === current
  )
    redirect(fail);
  const data = changingEmail
    ? { email }
    : { passwordHash: await encodePassword(password!) };
  await db.$transaction([
    db.adminAccount.update({
      where: { id: 1, passwordHash: account.passwordHash },
      data,
    }),
    db.session.deleteMany(),
    db.activity.create({
      data: {
        title: changingEmail ? "E-mail alterado" : "Senha alterada",
        detail: "Sessões encerradas por alteração de credenciais.",
      },
    }),
  ]);
  (await cookies()).delete(key);
  redirect("/login?ok=acesso");
}
export async function login(form: FormData) {
  const password = String(form.get("password") ?? "");
  if (limited()) redirect("/login?erro=acesso");
  const account = await db.adminAccount.findUnique({ where: { id: 1 } });
  if (
    !account ||
    password.length > 128 ||
    !(await verifyPassword(password, account.passwordHash)) ||
    emailOf(form) !== account.email
  ) {
    await db.activity.create({
      data: {
        title: "Acesso negado",
        detail: "Tentativa de entrada no painel.",
      },
    });
    redirect("/login?erro=acesso");
  }
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 8 * 3600000);
  await db.session.deleteMany({ where: { expires: { lt: new Date() } } });
  await db.$transaction([
    db.adminAccount.findUniqueOrThrow({
      where: {
        id: 1,
        email: account.email,
        passwordHash: account.passwordHash,
      },
    }),
    db.session.create({
      data: { hash: digest(token).toString("hex"), expires },
    }),
    db.activity.create({
      data: {
        title: "Entrada no painel",
        detail: "Sessão administrativa iniciada.",
      },
    }),
  ]);
  (await cookies()).set(key, token, {
    httpOnly: true,
    secure: process.env.APP_URL?.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    expires,
  });
  log("acesso.autorizado");
  redirect("/login");
}
export async function logout() {
  const jar = await cookies();
  await guard();
  await db.$transaction([
    db.session.deleteMany({
      where: { hash: digest(jar.get(key)?.value || "").toString("hex") },
    }),
    db.activity.create({
      data: {
        title: "Saída do painel",
        detail: "Sessão administrativa encerrada.",
      },
    }),
  ]);
  jar.delete(key);
  redirect("/login");
}
async function upload(form: FormData, name: string) {
  const file = form.get(name);
  if (!(file instanceof File) || !file.size)
    return form.has("reset" + name) ? null : undefined;
  if (file.size > 2 * 1024 * 1024) throw Error();
  const img = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 16000000,
  });
  const { format } = await img.metadata();
  if (!["png", "jpeg", "webp"].includes(format)) throw Error();
  const data = await img
    .rotate()
    .resize({
      width: name === "favicon" ? 128 : 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 92 })
    .toBuffer();
  const asset = await db.asset.create({ data: { data: new Uint8Array(data) } });
  return "/media/" + asset.id;
}
function finish(tab: string, ok = true): never {
  if (ok) {
    revalidatePath("/", "layout");
    log("admin." + tab + ".salvo");
  }
  redirect("/login?tab=" + tab + (ok ? "&ok=1" : "&erro=dados"));
}
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
export async function settings(f: FormData) {
  await guard();
  const v = z
    .object({
      whatsapp: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .transform((v) => (v.length <= 11 ? "55" + v : v))
        .pipe(z.string().regex(/^55[1-9]\d{9,10}$/)),
      storeName: z.string().trim().min(1).max(100),
      about: z.string().trim().max(191),
      instagram: z
        .string()
        .trim()
        .transform((v) => v.replace(/^@/, ""))
        .pipe(z.string().regex(/^[A-Za-z0-9_.]{0,30}$/)),
      cnpj: z
        .string()
        .trim()
        .transform((v) => v.replace(/[.\s/\-]/g, "").toUpperCase())
        .pipe(z.string().regex(/^(?:[A-Z0-9]{12}[0-9]{2})?$/)),
      primaryColor: hex,
      background: hex,
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) finish("configuracoes", false);
  try {
    const data = {
      ...v.data,
      brand: await upload(f, "brand"),
      logo: await upload(f, "logo"),
      favicon: await upload(f, "favicon"),
      footer: await upload(f, "footer"),
    };
    await db.$transaction(async (tx) => {
      const before = await tx.store.findUniqueOrThrow({ where: { id: 1 } });
      const after = await tx.store.update({ where: { id: 1 }, data });
      const detail = changes(before, after);
      if (detail)
        await tx.activity.create({
          data: { title: "Configurações alteradas", detail },
        });
    });
  } catch {
    finish("configuracoes", false);
  }
  finish("configuracoes");
}
const cents = z
  .string()
  .regex(/^\d{1,6}([,.]\d{1,2})?$/)
  .transform((v) => Math.round(Number(v.replace(",", ".")) * 100))
  .pipe(z.number().positive());
export async function product(f: FormData) {
  await guard();
  const v = z
    .object({
      slug: z.string().regex(/^[a-z0-9-]{2,70}$/),
      model: z.string().trim().min(2).max(80),
      color: z.string().trim().min(2).max(60),
      stock: z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .regex(/^\d{1,7}$/)
          .transform(Number),
      ]),
      price: cents,
      original: z.union([z.literal("").transform(() => null), cents]),
      category: z.enum(["feminino", "masculino", "infantil"]),
      sizes: z
        .string()
        .transform((s) =>
          [...new Set(s.split(",").map((v) => v.trim()))].join(","),
        )
        .pipe(
          z
            .string()
            .max(200)
            .regex(/^\d{2}(\/\d{2})?(,\d{2}(\/\d{2})?)*$/),
        ),
      description: z.string().trim().min(4).max(1500),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success || (v.data.original && v.data.original <= v.data.price))
    finish("produtos", false);
  try {
    const image = await upload(f, "image");
    const data = {
      ...v.data,
      featured: f.has("featured"),
      active: f.has("active"),
      image,
    };
    await db.$transaction(async (tx) => {
      const adding = f.has("new");
      if (adding && !image) throw Error();
      const where = { slug: data.slug };
      const before = adding
        ? null
        : await tx.product.findUniqueOrThrow({ where });
      const after = adding
        ? await tx.product.create({ data: { ...data, photo: 0 } })
        : await tx.product.update({ where, data });
      const diff = before ? changes(before, after) : money(after.price);
      if (diff)
        await tx.activity.create({
          data: {
            title: adding ? "Produto cadastrado" : "Produto alterado",
            detail: productName(after) + " · " + diff,
          },
        });
    });
  } catch {
    finish("produtos", false);
  }
  finish("produtos");
}
export async function status(f: FormData) {
  await guard();
  const v = z
    .object({
      id: z.uuid(),
      status: z.enum(["Recebido", "Confirmado", "Concluído", "Cancelado"]),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) finish("pedidos", false);
  try {
    await db.$transaction(async (tx) => {
      const old = await tx.purchase.findUniqueOrThrow({
        where: { id: v.data.id },
      });
      if (old.status === v.data.status) return;
      const complete = v.data.status === "Concluído";
      const result = await tx.purchase.updateMany({
        where: { id: old.id, status: old.status },
        data: {
          status: v.data.status,
          completedAt: complete ? new Date() : null,
        },
      });
      if (!result.count) throw Error();
      if (!old.simulated) {
        if (complete) await deduct(tx, old.id, old.rows as StockLine[]);
        if (old.status === "Concluído" && Array.isArray(old.deducted)) {
          for (const r of old.deducted as StockLine[]) {
            const restored = await tx.product.updateMany({
              where: { slug: r.slug, stock: { not: null } },
              data: { stock: { increment: r.qty } },
            });
            if (!restored.count) throw Error();
          }
          await tx.purchase.update({
            where: { id: old.id },
            data: { deducted: [] },
          });
        }
      }
      await tx.activity.create({
        data: {
          title: "Situação do pedido alterada",
          detail:
            "#" +
            old.id.slice(0, 8).toUpperCase() +
            " · " +
            old.status +
            " → " +
            v.data.status,
        },
      });
    });
  } catch {
    redirect("/login?tab=pedidos&erro=saldo");
  }
  finish("pedidos");
}
const labels: Record<string, string> = {
  model: "Modelo",
  color: "Cor",
  category: "Categoria",
  stock: "Estoque",
  price: "Preço",
  original: "Preço anterior",
  sizes: "Tamanhos",
  active: "Visível",
  featured: "Mais vendidos",
  image: "Foto",
  description: "Descrição",
  storeName: "Nome da loja",
  about: "Descrição da loja",
  instagram: "Instagram",
  cnpj: "CNPJ",
  whatsapp: "WhatsApp",
  primaryColor: "Cor principal",
  background: "Fundo",
  brand: "Logo principal",
  logo: "Logo horizontal",
  favicon: "Favicon",
  footer: "Rodapé",
};
function changes(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) {
  return Object.entries(labels)
    .filter(([k]) => before[k] !== after[k])
    .map(([k, label]) => {
      if (
        [
          "description",
          "image",
          "whatsapp",
          "brand",
          "logo",
          "favicon",
          "footer",
        ].includes(k)
      )
        return label;
      const format = (value: unknown) =>
        value == null
          ? "—"
          : typeof value === "boolean"
            ? value
              ? "Sim"
              : "Não"
            : typeof value === "number"
              ? k === "stock"
                ? String(value)
                : money(value)
              : String(value);
      return label + ": " + format(before[k]) + " → " + format(after[k]);
    })
    .join(" · ");
}
function productName(p: { model: string; color: string; slug: string }) {
  return p.model + " " + p.color + " (" + p.slug + ")";
}
export async function deleteProduct(form: FormData) {
  await guard();
  const slug = String(form.get("slug"));
  if (!slug || form.get("confirmation") !== slug) finish("produtos", false);
  await db.$transaction(async (tx) => {
    const removed = await tx.product.delete({ where: { slug } });
    await tx.activity.create({
      data: {
        title: "Produto excluído",
        detail: productName(removed) + " · " + money(removed.price),
      },
    });
  });
  finish("produtos");
}
export async function activityFeed(page = 1) {
  await guard();
  const skip = (z.number().int().min(1).max(100000).parse(page) - 1) * 20;
  const [items, count] = await db.$transaction([
    db.activity.findMany({ orderBy: { id: "desc" }, skip, take: 21 }),
    db.activity.count({ where: { readAt: null } }),
  ]);
  return { items: items.slice(0, 20), more: items.length > 20, count };
}
export async function markRead(id: number, all = false) {
  await guard();
  z.number().int().positive().parse(id);
  await db.activity.updateMany({
    where: { id: all ? { lte: id } : id, readAt: null },
    data: { readAt: new Date() },
  });
}
type StockLine = { slug: string; qty: number };
async function deduct(
  tx: Prisma.TransactionClient,
  id: string,
  rows: StockLine[],
) {
  const deducted: StockLine[] = [];
  for (const { slug, qty } of rows) {
    const p = await tx.product.findUniqueOrThrow({ where: { slug } });
    if (p.stock === null) continue;
    const updated = await tx.product.updateMany({
      where: { slug, stock: { gte: qty } },
      data: { stock: { decrement: qty } },
    });
    if (!updated.count) throw Error("Estoque insuficiente");
    deducted.push({ slug, qty });
  }
  await tx.purchase.update({ where: { id }, data: { deducted } });
  await tx.activity.create({
    data: {
      title: "Estoque da venda",
      detail:
        "#" +
        id.slice(0, 8).toUpperCase() +
        " · " +
        rows
          .map(
            (r) =>
              r.slug +
              " " +
              (deducted.some((d) => d.slug === r.slug)
                ? "−" + r.qty
                : "sem saldo cadastrado"),
          )
          .join(" · "),
    },
  });
}
export async function registerSale(input: unknown) {
  await guard();
  const parsed = purchase.safeParse(input);
  if (!parsed.success) return "Confira nome, celular, endereço e itens.";
  const { id, items, customer } = parsed.data;
  try {
    await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { slug: { in: items.map((i) => i.slug) } },
      });
      const { rows, total } = quote(items, products);
      await tx.purchase.create({
        data: {
          id,
          name: customer.name,
          phone: customer.phone,
          address: customer.mode === "Entrega" ? customer.address : null,
          rows,
          total,
          status: "Concluído",
          completedAt: new Date(),
        },
      });
      await deduct(tx, id, rows);
      await tx.activity.create({
        data: {
          title: "Venda registrada",
          detail: "#" + id.slice(0, 8).toUpperCase() + " · " + money(total),
        },
      });
    });
  } catch {
    return "Venda não registrada. Confira preços, estoque e se a venda já foi salva.";
  }
  revalidatePath("/", "layout");
  redirect("/login?tab=pedidos#pedido-" + id);
}
export async function expense(form: FormData) {
  await guard();
  const v = z
    .object({ description: z.string().trim().min(2).max(120), amount: cents })
    .safeParse(Object.fromEntries(form));
  if (!v.success) redirect("/login?tab=financeiro&erro=dados");
  await db.$transaction([
    db.expense.create({ data: v.data }),
    db.activity.create({
      data: {
        title: "Despesa registrada",
        detail: v.data.description + " · " + money(v.data.amount),
      },
    }),
  ]);
  finish("financeiro");
}
export async function searchOrders(input: unknown) {
  await guard();
  const { q, state, mode, kind, page } = z
    .object({
      q: z.string().max(100),
      state: z.enum(["", "Recebido", "Confirmado", "Concluído", "Cancelado"]),
      mode: z.enum(["", "Entrega", "Retirada"]),
      kind: z.enum(["", "real", "simulado"]),
      page: z.number().int().positive().max(100000),
    })
    .parse(input);
  const term = q.trim().replace(/^#/, "");
  const phone = term.replace(/\D/g, "");
  return db.purchase.findMany({
    where: {
      status: state || undefined,
      simulated: kind ? kind === "simulado" : undefined,
      address: mode ? (mode === "Entrega" ? { not: null } : null) : undefined,
      OR: term
        ? [
            { name: { contains: term } },
            { id: { startsWith: term } },
            ...(/^[+()\d\s-]+$/.test(term) && phone
              ? [
                  {
                    phone: { contains: phone.replace(/^55(?=\d{10,11}$)/, "") },
                  },
                ]
              : []),
          ]
        : undefined,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 21,
    skip: (page - 1) * 20,
  });
}
