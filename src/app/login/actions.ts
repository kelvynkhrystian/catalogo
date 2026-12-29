"use server";
import { grid, validGrid } from "../../inventory";
import { encodePassword, verifyPassword } from "../../password";
import { db, log } from "../../db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import type { Prisma } from "@prisma/client";
import {
  productCategories,
  categoryKey,
  purchase,
  quote,
  money,
} from "../../shop";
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
  return password.length >= 6 &&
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
    !password
  )
    redirect(fail);
  const account = await db.adminAccount.findUnique({ where: { id: 1 } });
  if (!account && !emailField.safeParse(email).success) redirect(fail);
  const passwordHash = await encodePassword(password);
  await db.$transaction([
    account
      ? db.adminAccount.update({
          where: { id: 1, email: account.email },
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
  redirect("/login?tab=dashboard");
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
export async function settings(f: FormData) {
  const dest = f.has("rodape") ? "rodape" : "configuracoes";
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
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) finish(dest, false);
  try {
    const data = {
      ...v.data,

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
    finish(dest, false);
  }
  finish(dest);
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
      color: z
        .union([z.literal(""), z.string().trim().min(2).max(60)])
        .default(""),

      price: cents,
      original: z.union([z.literal("").transform(() => null), cents]),
      category: productCategories,
      sizes: z
        .string()
        .transform((s) =>
          [...new Set(s.split(",").map((v) => v.trim()))].join(","),
        )
        .pipe(
          z
            .string()
            .max(191)
            .regex(/^\d{2}(\/\d{2})?(,\d{2}(\/\d{2})?)*$/),
        ),
      description: z.string().trim().min(4).max(1500),
    })
    .safeParse({
      ...Object.fromEntries(f),
      price: f.get("promoPrice") || f.get("price"),
      original: f.get("promoPrice") ? f.get("price") : "",
      category: f.getAll("category").join(","),
    });
  if (!v.success || (v.data.original && v.data.original <= v.data.price))
    finish("produtos", false);
  try {
    const counts = Object.fromEntries(
      v.data.sizes.split(",").map((size) => [
        size,
        Number(
          z
            .string()
            .regex(/^\d{1,7}$/)
            .parse(f.get("pairs-" + size)),
        ),
      ]),
    );
    const stock = Object.values(counts).reduce((n, v) => n + v, 0);
    if (stock > 9999999) throw Error();
    const image = await upload(f, "image");
    const data = {
      ...v.data,
      stock,
      bySize: JSON.stringify(counts),
      featured: f.has("featured"),
      active: f.has("active"),
      image,
    };
    await db.$transaction(async (tx) => {
      const keys = data.category.split(",");
      if (
        (await tx.category.count({ where: { slug: { in: keys } } })) !==
        keys.length
      )
        throw Error();
      const adding = f.has("new");
      if (adding && !image) throw Error();
      const where = { slug: data.slug };
      const before = adding
        ? null
        : await tx.product.findUniqueOrThrow({ where });
      if (
        before &&
        (before.bySize ?? String(before.stock)) !== f.get("previous")
      )
        throw Error();
      if (before?.parkedBy) throw Error();
      if (before?.color && !data.color) {
        const paused = await tx.product.updateMany({
          where: {
            model: before.model,
            slug: { not: before.slug },
            color: { not: "" },
            parkedBy: null,
          },
          data: { parkedBy: before.slug },
        });
        if (paused.count)
          await tx.activity.create({
            data: {
              title: "Variações de cor desativadas",
              detail:
                before.model +
                " · " +
                paused.count +
                " cores pausadas. Mantido " +
                before.slug,
            },
          });
      } else if (before?.savedColor && data.color) {
        const restored = await tx.product.updateMany({
          where: { parkedBy: before.slug },
          data: { parkedBy: null, model: data.model },
        });
        if (restored.count)
          await tx.activity.create({
            data: {
              title: "Variações de cor reativadas",
              detail: data.model + " · " + restored.count + " cores",
            },
          });
      }
      const after = adding
        ? await tx.product.create({ data: { ...data, photo: 0 } })
        : await tx.product.update({
            where: {
              ...where,
              parkedBy: null,
              color: before?.color,
              stock: before?.stock,
              bySize: before?.bySize,
            },
            data: {
              ...data,
              savedColor: data.color
                ? null
                : before?.color || before?.savedColor || null,
            },
          });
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
  if (v.data.color && f.get("nextColor") === "1")
    finish("produtos&cor=" + v.data.slug);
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
          for (const [index, r] of (old.deducted as StockLine[]).entries()) {
            const matches = (old.rows as StockLine[]).filter(
              (row) => row.slug === r.slug,
            );
            const offset = (old.deducted as StockLine[])
              .slice(0, index)
              .filter((row) => row.slug === r.slug).length;
            await moveStock(tx, { ...matches[offset], ...r }, 1);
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
  bySize: "Grade",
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
  logo: "Logo",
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
  return [p.model, p.color].filter(Boolean).join(" ") + " (" + p.slug + ")";
}
export async function deleteProduct(form: FormData) {
  await guard();
  const slug = String(form.get("slug"));
  if (!slug || form.get("confirmation") !== slug) finish("produtos", false);
  await db.$transaction(async (tx) => {
    const removed = await tx.product.delete({
      where: { slug, parkedBy: null },
    });
    await tx.product.updateMany({
      where: { parkedBy: slug },
      data: { parkedBy: null, active: false },
    });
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
type StockLine = { slug: string; qty: number; size: string; color?: string };
async function moveStock(
  tx: Prisma.TransactionClient,
  r: StockLine,
  sign: 1 | -1,
) {
  const p = await tx.product.findUniqueOrThrow({ where: { slug: r.slug } });
  if (
    (sign === -1 && !p.bySize) ||
    p.stock === null ||
    !r.size ||
    !p.sizes.split(",").includes(r.size) ||
    (r.color && p.color && r.color !== p.color)
  )
    throw Error();
  const counts = grid(p);
  if (p.bySize) counts[r.size] += sign * r.qty;
  const data = {
    stock: p.stock + sign * r.qty,
    bySize: p.bySize ? JSON.stringify(counts) : null,
  };
  if (
    data.stock < 0 ||
    data.stock > 9999999 ||
    !validGrid({ ...data, sizes: p.sizes })
  )
    throw Error();
  await tx.product.update({
    where: {
      slug: p.slug,
      stock: p.stock,
      bySize: p.bySize,
      sizes: p.sizes,
      color: p.color,
    },
    data,
  });
}
async function deduct(
  tx: Prisma.TransactionClient,
  id: string,
  rows: StockLine[],
) {
  const deducted: StockLine[] = [];
  for (const { slug, qty, size, color } of rows) {
    await moveStock(tx, { slug, qty, size, color }, -1);
    deducted.push({ slug, qty, size, color });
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
              r.size +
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
          origin: "direta",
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
      kind: z.enum(["", "real", "simulado", "direta", "loja"]),
      page: z.number().int().positive().max(100000),
    })
    .parse(input);
  const term = q.trim().replace(/^#/, "");
  const phone = term.replace(/\D/g, "");
  return db.purchase.findMany({
    where: {
      status: state || undefined,
      origin: kind === "direta" || kind === "loja" ? kind : undefined,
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

export async function categoryAction(form: FormData) {
  await guard();
  try {
    const name = z.string().trim().min(2).max(40).parse(form.get("name"));

    const key = form.get("slug");
    const slug =
      key === "promocoes"
        ? key
        : categoryKey.parse(
            key ||
              "cat-" +
                name
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, ""),
          );
    const remove = form.has("remove");
    const image = remove ? undefined : await upload(form, "image");
    await db.$transaction(
      async (tx) => {
        if (remove) {
          if (
            !slug.startsWith("cat-") ||
            (await tx.product.count({
              where: {
                OR: [
                  { category: slug },
                  { category: { startsWith: slug + "," } },
                  { category: { endsWith: "," + slug } },
                  { category: { contains: "," + slug + "," } },
                ],
              },
            }))
          )
            throw Error();
          await tx.category.delete({ where: { slug } });
        } else if (key)
          await tx.category.update({ where: { slug }, data: { name, image } });
        else await tx.category.create({ data: { name, slug, image } });
        await tx.activity.create({
          data: {
            title: remove
              ? "Categoria excluída"
              : key
                ? "Categoria alterada"
                : "Categoria criada",
            detail: name,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch {
    finish("categorias", false);
  }
  finish("categorias");
}

export async function saveGoogle(form: FormData) {
  await guard();
  const measurement = String(form.get("measurement") ?? "")
    .trim()
    .toUpperCase();
  const url = String(form.get("origin") ?? "").trim();
  const origin = process.env.APP_URL && new URL(process.env.APP_URL).origin;
  if (!origin || (url && url.replace(/\/$/, "") !== origin))
    return {
      error: "Use o endereço desta loja · " + (origin || "configure APP_URL"),
    };
  if (measurement && (!url || !/^G-[A-Z0-9]{6,20}$/.test(measurement)))
    return {
      error: "Informe o endereço e o ID de métricas no formato G-XXXXXXXXXX.",
    };
  const data = { origin, measurement };
  await db.$transaction([
    measurement
      ? db.googleAnalytics.upsert({
          where: { id: 1 },
          create: { id: 1, ...data },
          update: data,
        })
      : db.googleAnalytics.deleteMany(),
    db.activity.create({
      data: {
        title: "Google Analytics",
        detail: measurement ? "Configuração salva" : "Integração desativada",
      },
    }),
  ]);
  revalidatePath("/", "layout");
  return { measurement };
}
