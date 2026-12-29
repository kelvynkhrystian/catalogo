import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
test.afterAll(async () => db.$disconnect());
for (const width of [390, 768, 1280]) {
  test("vitrine " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Categorias" }),
    ).toBeVisible();
    await expect(page.locator(".highlights article:visible")).toHaveCount(
      width < 900 ? 2 : 4,
    );
    await expect(
      page.locator('[href="/favoritos"], [aria-label^="Favoritar"]'),
    ).toHaveCount(0);
    const photo = page.locator("article img").first();
    await expect
      .poll(() => photo.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(photo).toHaveAttribute("loading", "lazy");
    await expect(photo.locator("..")).toHaveAttribute("aria-busy", "false");
    await expect(photo).toHaveCSS("object-fit", "contain");
    await page.getByLabel("Banner 2").click();
    await expect(page.getByText("Preços especiais")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByText("Carregar mais produtos").click();
    await expect(page.locator("article")).toHaveCount(15);
  });
}
test("filtros e cores sem favoritos", async ({ page }) => {
  await page.goto("/produtos");
  await page.getByLabel("Buscar").fill("lilas");
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article .info").click();
  await page.getByTitle("Rosa").click();
  await expect(page.locator("h1")).toContainText("Rosa");
  await expect(
    page.locator('[href="/favoritos"], [aria-label^="Favoritar"]'),
  ).toHaveCount(0);
});
test("sacola, revisão, pedido, link e download", async ({ page }) => {
  test.skip(
    !process.env.E2E_WRITE,
    "Habilite somente em banco de desenvolvimento",
  );
  const name = "Teste " + Date.now();
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "Comprar" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("39/40").click();
    await dialog.getByText("Comprar", { exact: true }).click();
    await dialog.getByText("Continuar comprando").click();
    await page.getByLabel("Sacola com 1 item").click();
    await page.getByLabel("Aumentar").first().click();
    await page.reload();
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("WhatsApp com DDD").fill("11999999999");
    await page.getByText("Revisar pedido").click();
    await expect(page.locator(".receipt")).toContainText("79,80");
    await page.getByText("Registrar pedido").click();
    const store = await db.store.findUniqueOrThrow({ where: { id: 1 } });
    await expect(page.getByText("Enviar pelo WhatsApp")).toHaveAttribute(
      "href",
      new RegExp("^https://wa.me/" + store.whatsapp),
    );
    expect(await db.purchase.count({ where: { name, total: 7980 } })).toBe(1);
    const download = page.waitForEvent("download");
    await page.getByText("Baixar imagem").click();
    expect((await download).suggestedFilename()).toBe("pedido-ari.png");
  } finally {
    await db.purchase.deleteMany({ where: { name } });
  }
});
test("painel privado e aparência", async ({ page }) => {
  await page.goto("/login?tab=configuracoes");
  await expect(page.getByText("Salvar configurações")).toHaveCount(0);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.ADMIN_PASSWORD!);
  await page.getByText("Entrar").click();
  await expect(
    page.getByRole("heading", { name: "Painel geral" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Notificações/ }).click();
  await page.getByRole("link", { name: "Ver todas as notificações" }).click();
  await expect(page.getByText("Histórico de atividades")).toBeVisible();
  await expect(page.getByRole("main").getByText("Entrada no painel").first()).toBeVisible();
  await page.setViewportSize({ width: 379, height: 729 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Estoque" }).click();
  await page
    .getByRole("dialog")
    .screenshot({ path: "test-results/menu.png", animations: "disabled" });
  await page.getByRole("link", { name: "Categorias", exact: true }).click();
  await page.getByRole("link", { name: /Promoções/ }).click();
  await expect(page.getByRole("heading", { name: "Promoções" })).toBeVisible();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("link", { name: "Configurações" }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("input[type=file]")).toHaveCount(3);
  await expect(page.locator("input[type=color]")).toHaveCount(2);
  if (process.env.E2E_WRITE) {
    await page.getByText("Salvar configurações").click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
  }
  await page.getByRole("button", { name: "Estoque" }).click();
  await expect(page.getByRole("button", { name: /Cupons/ })).toBeDisabled();
  await page.getByRole("link", { name: "Produtos", exact: true }).click();
  await expect(page.getByText("+ Novo produto")).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByLabel("Senha", { exact: true })).toBeVisible();
});

test("upload e publicação de produto temporário", async ({ page }) => {
  test.skip(!process.env.E2E_WRITE, "Somente em desenvolvimento");
  const code = "teste-" + Date.now();
  try {
    await page.goto("/login");
    await page
      .getByLabel("Senha", { exact: true })
      .fill(process.env.ADMIN_PASSWORD!);
    await page.getByText("Entrar").click();
    await page.getByRole("button", { name: "Estoque" }).click();
    await expect(page.getByRole("button", { name: /Cupons/ })).toBeDisabled();
    await page.getByRole("link", { name: "Produtos", exact: true }).click();
    await page.getByText("+ Novo produto").click();
    const editor = page.locator("details").first();
    for (const [k, v] of Object.entries({
      slug: code,
      model: "Teste de foto",
      color: "Azul",
      price: "38,90",
      sizes: "39/40",
      description: "Produto temporário",
    }))
      await editor.locator("[name=" + k + "]").fill(v);
    await editor.locator("[type=file]").setInputFiles("public/referencia.png");
    await editor.getByText("Salvar produto").click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    const p = await db.product.findUniqueOrThrow({ where: { slug: code } });
    expect(p.price).toBe(3890);
    expect((await page.request.get(p.image!)).headers()["content-type"]).toBe(
      "image/webp",
    );
    await page.goto("/produto/" + code);
    await expect(page.locator("h1")).toContainText("Teste de foto");
  } finally {
    const p = await db.product.findUnique({ where: { slug: code } });
    if (p?.image) {
      await db.product.delete({ where: { slug: code } });
      await db.asset.delete({ where: { id: p.image.split("/").pop()! } });
    }
  }
});

test("quantidade e edição ficam na sacola", async ({ page }) => {
  await page.setViewportSize({ width: 379, height: 729 });
  await page.goto("/");
  await page.getByRole("button", { name: "Comprar" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("39/40").click();
  await dialog.getByText("Comprar", { exact: true }).click();
  await dialog.getByText("Continuar comprando").click();
  await expect(page.locator(".counter")).toHaveCount(0);
  await page.locator("header .bag").click();
  await page.waitForURL("**/sacola");
  await expect(page.locator("article")).toContainText("Código: TOP-MARINHO");
  await page.getByLabel("Aumentar").click();
  await expect(page.getByText(/Subtotal/)).toContainText("79,80");
  const menu = page.locator("summary");
  await menu.click();
  await expect(page.getByText("Ver produto")).toHaveAttribute(
    "href",
    "/produto/top-marinho",
  );
  await page.getByText("Editar", { exact: true }).click();
  await dialog
    .getByRole("combobox", { name: "Cor" })
    .selectOption("top-vermelho");
  await dialog.getByRole("combobox", { name: "Tamanho" }).selectOption("41/42");
  await dialog.getByText("Salvar alterações").click();
  await page.reload();
  await expect(page.locator("article")).toContainText("Cor: Vermelho");
  await expect(page.locator("article")).toContainText("Tamanho: 41/42");
  await expect(page.getByText(/Subtotal/)).toContainText("71,80");
  await page.getByLabel("Diminuir").click();
  await menu.click();

  await page.getByText("Excluir", { exact: true }).click();
  await expect(page.getByText("Sua sacola está vazia")).toBeVisible();
});
