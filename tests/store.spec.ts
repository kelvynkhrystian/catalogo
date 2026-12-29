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
    await page.getByLabel("Banner 2").click();
    await expect(page.getByText("Preços especiais")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByText("Carregar mais produtos").click();
    await expect(page.locator("article")).toHaveCount(15);
  });
}
test("filtros, cores e favoritos", async ({ page }) => {
  await page.goto("/produtos");
  await page.getByLabel("Buscar").fill("lilas");
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article .info").click();
  await page.getByTitle("Rosa").click();
  await expect(page.locator("h1")).toContainText("Rosa");
  await page.getByLabel(/Favoritar/).click();
  await page.locator("nav").getByText("Favoritos").click();
  await expect(page.locator("article")).toHaveCount(1);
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
    await page.getByLabel("Aumentar").first().click();
    await page.reload();
    await page.getByLabel("Sacola com 2 itens").click();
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
  await page.goto("/admin?tab=configuracoes");
  await expect(page.getByText("Salvar configurações")).toHaveCount(0);
  await page.getByLabel("Senha").fill(process.env.ADMIN_PASSWORD!);
  await page.getByText("Entrar").click();
  await page.getByText("Configurações").click();
  await expect(page.locator("input[type=file]")).toHaveCount(4);
  await expect(page.locator("input[type=color]")).toHaveCount(2);
  if (process.env.E2E_WRITE) {
    await page.getByText("Salvar configurações").click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
  }
  await page.getByText("Produtos", { exact: true }).click();
  await expect(page.getByText("+ Novo produto")).toBeVisible();
  await page.getByText("Sair").click();
  await expect(page.getByLabel("Senha")).toBeVisible();
});
