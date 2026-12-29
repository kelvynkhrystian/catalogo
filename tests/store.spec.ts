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
    const cards = page.locator(".highlights article");
    if (process.env.E2E_WRITE === "1") await expect(cards).toHaveCount(5);
    const capacity = width < 900 ? 2 : 4;
    const total = await cards.count();
    await cards.first().scrollIntoViewIfNeeded();
    await expect(cards.nth(Math.min(total, capacity) - 1)).toBeInViewport();

    await expect(
      page.locator('[href="/favoritos"], [aria-label^="Favoritar"]'),
    ).toHaveCount(0);
    if (total > capacity) {
      await expect(cards.nth(capacity)).not.toBeInViewport();
      const box = (await cards.nth(1).boundingBox())!;
      await page.mouse.move(box.x + 30, box.y + 30);
      await page.mouse.down();
      await page.mouse.move(12, box.y + 30, { steps: 8 });
      await page.mouse.up();
      await expect(cards.nth(capacity)).toBeInViewport();
      const dots = page
        .getByRole("group", { name: "Navegar pelos mais pedidos" })
        .getByRole("button");
      await expect(dots).toHaveCount(total - capacity + 1);
      await expect(dots.first()).toHaveAttribute("aria-pressed", "false");
      await dots.last().click();
      await expect(cards.last()).toBeInViewport();
      await expect(dots.last()).toHaveAttribute("aria-pressed", "true");
      await dots.first().click();
      await expect(cards.first()).toBeInViewport();
    }
    const photo = page.locator("article img").first();
    await expect
      .poll(() => photo.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(photo).toHaveAttribute("loading", "lazy");
    await expect(photo.locator("..")).toHaveAttribute("aria-busy", "false");
    await expect(photo).toHaveCSS("object-fit", "contain");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.getByLabel("Banner 2").click();
    await expect(page.getByText("Preços especiais")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(page.locator(".grid:not(.highlights) article")).toHaveCount(6);
  });
}
test("filtros e cores sem favoritos", async ({ page }) => {
  await page.goto("/produtos");
  await page.getByLabel("Buscar").fill("lilas");
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article .info").click();
  await page.getByTitle("Turquesa").click();
  await expect(page.getByText("Cor • Turquesa")).toBeVisible();
  await expect(
    page.locator('[href="/favoritos"], [aria-label^="Favoritar"]'),
  ).toHaveCount(0);
});
test("sacola, revisão, pedido, link e download", async ({ page }) => {
  test.skip(
    process.env.E2E_WRITE !== "1",
    "Habilite somente em banco de desenvolvimento",
  );
  const name = "Teste " + Date.now();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "Comprar" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("39/40").click();
    await dialog.getByText("Comprar", { exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByLabel("Sacola com 1 item").click();
    await page.getByLabel("Aumentar").first().click();
    await page.reload();
    await expect(
      page.getByRole("link", { name: "Página inicial" }),
    ).toHaveCount(0);
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("WhatsApp com DDD").fill("11999999999");
    await page.getByText("Revisar pedido").click();
    await expect(page.locator(".receipt")).toContainText("79,80");

    await page.route("https://wa.me/**", (route) =>
      route.fulfill({ status: 204 }),
    );
    const opening = page.waitForRequest("https://wa.me/**");
    await page.getByText("Registrar pedido").click();
    const store = await db.store.findUniqueOrThrow({ where: { id: 1 } });
    const target = new URL((await opening).url());
    expect(target.pathname).toBe("/" + store.whatsapp);
    const text = target.searchParams.get("text")!;
    expect(text).toContain("Código: TOP-MARINHO");
    expect(text).toContain("Retirada");
    expect(text).toContain("\n\n");
    expect(await db.purchase.count({ where: { name, total: 7980 } })).toBe(1);
    expect(
      await db.storeVisit.count({
        where: {
          added: true,
          ordered: true,
          viewed: { contains: "top-marinho" },
        },
      }),
    ).toBeGreaterThan(0);

    await page.getByText("Precisa de ajuda com o envio?").click();
    const download = page.waitForEvent("download");
    await page.getByText("Baixar imagem").click();
    await (await download).saveAs(test.info().outputPath("pedido.png"));
    expect((await download).suggestedFilename()).toBe("pedido-ari.png");
  } finally {
    await db.purchase.deleteMany({ where: { name } });
  }
});
test("primeiro acesso e recuperação", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  for (const password of [
    crypto.randomUUID().slice(0, 6),
    process.env.E2E_PASSWORD!,
  ]) {
    await page.goto("/login?recover=1");
    if (await page.getByText("Primeiro acesso").count()) {
      await page
        .getByLabel("E-mail", { exact: true })
        .fill(process.env.E2E_EMAIL!);
    } else {
      await expect(page.locator("#email")).toHaveCount(0);
    }
    await page.getByRole("button", { name: "Mostrar confirmação" }).click();
    await expect(page.locator("#confirm")).toHaveAttribute("type", "text");
    await expect(page.locator("#password")).toHaveAttribute("type", "password");
    await page
      .getByLabel("Chave de recuperação")
      .fill(process.env.ADMIN_PASSWORD!);
    await expect(page.locator("#password")).toHaveAttribute("minlength", "6");
    await page.getByLabel("Nova senha", { exact: true }).fill(password);
    await page.getByLabel("Confirme a senha").fill(password);
    await page.getByRole("button", { name: "Salvar acesso" }).click();
    await expect(page.getByText(/Acesso atualizado/)).toBeVisible();
  }
  expect(
    await db.activity.count({ where: { title: "Senha redefinida" } }),
  ).toBeGreaterThan(0);
});
test("fluxo de recuperação sem copiar senhas", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  await page.locator("#password").fill("teste");
  await page.getByText("Esqueci a senha").click();
  const layer = page.locator("[data-flow=outgoing]");
  await expect(layer).toHaveCount(1);
  await expect(layer.locator("input[type=password]")).toHaveValue("");
  await expect(layer).toHaveCount(0);
  await page.goBack();
  await expect(layer).toHaveCount(1);
  await expect(layer).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("Esqueci a senha").click();
  await expect(page.locator("#confirm")).toBeVisible();
  await expect(layer).toHaveCount(0);
});
test("painel privado e aparência", async ({ page }) => {
  test.skip(
    !process.env.E2E_EMAIL || !process.env.E2E_PASSWORD,
    "Credenciais de teste",
  );
  await page.goto("/login?tab=configuracoes");
  await expect(page.getByText("Salvar configurações")).toHaveCount(0);
  await page.getByLabel("E-mail", { exact: true }).fill(process.env.E2E_EMAIL!);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await expect(
    page.getByRole("heading", { name: "Painel geral", level: 1 }),
  ).toBeVisible();
  if (process.env.E2E_WRITE === "1") {
    await expect(
      page
        .getByRole("complementary")
        .getByTitle("Navegadores ativos nos últimos 2 min")
        .locator("strong"),
    ).toHaveText(/^[1-9]\d*$/);
  }
  await expect(
    page.getByRole("link", { name: "Semana", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Hoje", exact: true }).click();
  await expect(
    page.getByRole("complementary").getByText("Visitas · Hoje"),
  ).toBeVisible();
  await page.getByRole("link", { name: "Análises", exact: true }).click();
  await expect(page.getByText("Produtos mais vistos")).toBeVisible();
  await page.getByRole("link", { name: "Mês", exact: true }).click();
  await expect(page.getByText("Visitas por dia")).toBeVisible();
  await page.goto("/login?tab=info");
  await expect(
    page.getByText("Kelvyn Khrystian", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Falar com o suporte/ }),
  ).toHaveAttribute("href", /^https:\/\/wa.me\//);
  await page.getByRole("button", { name: /Notificações/ }).click();
  await page.getByRole("link", { name: "Ver todas as notificações" }).click();
  await expect(page.getByText("Histórico de atividades")).toBeVisible();
  await expect(
    page.getByRole("main").getByText("Entrada no painel").first(),
  ).toBeVisible();
  if (process.env.E2E_WRITE === "1") {
    await page
      .getByRole("main")
      .getByRole("button", { name: "Marcar todas como lidas" })
      .click();
    await expect(
      page.getByRole("button", { name: "Notificações, 0 não lidas" }),
    ).toBeVisible();
  }
  await page.setViewportSize({ width: 379, height: 729 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Estoque" }).click();

  await page.getByRole("link", { name: "Categorias", exact: true }).click();
  await page.getByRole("link", { name: /Promoções/ }).click();
  await expect(page.getByRole("heading", { name: "Promoções" })).toBeVisible();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Configurações" }).click();
  await page.getByRole("link", { name: "Geral", exact: true }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("input[type=file]")).toHaveCount(3);
  await expect(page.locator("input[type=color]")).toHaveCount(0);
  if (process.env.E2E_WRITE === "1") {
    await page.getByText("Salvar configurações").click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
  }
  await page.getByRole("button", { name: "Estoque" }).click();
  await expect(page.getByRole("button", { name: /Cupons/ })).toBeDisabled();
  await page.getByRole("link", { name: "Produtos", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Novo produto" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByLabel("Senha", { exact: true })).toBeVisible();
});

test("upload e publicação de produto temporário", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Somente em desenvolvimento");
  const code = "teste-" + Date.now();
  try {
    await page.goto("/login");
    await page
      .getByLabel("E-mail", { exact: true })
      .fill(process.env.E2E_EMAIL!);
    await page
      .getByLabel("Senha", { exact: true })
      .fill(process.env.E2E_PASSWORD!);
    await page.getByText("Entrar").click();
    await page.getByRole("button", { name: "Estoque" }).click();
    await expect(page.getByRole("button", { name: /Cupons/ })).toBeDisabled();
    await page.getByRole("link", { name: "Produtos", exact: true }).click();
    await page.getByRole("button", { name: "Novo produto" }).click();
    const editor = page.locator("main");
    const variation = editor.getByRole("switch", { name: "Variações de cor" });
    await expect(variation).not.toBeChecked();
    await variation.click();
    for (const [k, v] of Object.entries({
      slug: code,
      model: "Teste de foto",
      color: "Azul",
      price: "38,90",

      sizes: "39/40",
      description: "Produto temporário",
    }))
      await editor.locator("[name=" + k + "]").fill(v);
    await editor.locator('[name="pairs-39/40"]').fill("12");
    await editor.getByRole("switch", { name: "Feminino" }).check();
    await editor.getByRole("switch", { name: "Promoções" }).check();
    await editor.locator('[name="promoPrice"]').fill("32,90");
    await editor.locator("[type=file]").setInputFiles("public/referencia.png");
    await editor.getByRole("button", { name: "Adicionar variação" }).click();
    await expect(
      editor.getByRole("heading", { name: "Nova variação" }),
    ).toBeVisible();
    await expect(editor.locator('[name="model"]')).toHaveValue("Teste de foto");
    await expect(editor.locator('[name="color"]')).toHaveValue("");
    await expect(editor.locator('[name="slug"]')).toHaveValue("");
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    const p = await db.product.findUniqueOrThrow({ where: { slug: code } });
    expect(p.price).toBe(3290);
    expect(p.original).toBe(3890);
    expect(p.category.split(",").sort()).toEqual(["feminino", "promocoes"]);
    expect((await page.request.get(p.image!)).headers()["content-type"]).toBe(
      "image/webp",
    );
    await page.goto("/produto/" + code);
    await expect(page.locator("h1")).toContainText("Teste de foto");
    await page.goto("/login?tab=produtos");
    await page.getByRole("searchbox").fill(code);
    await expect(page.getByRole("article")).toHaveCount(1);
    const card = page.getByRole("article");
    await expect(card).toContainText("12 pares");
    await card.getByRole("button").click();
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await expect(variation).toBeChecked();
    await expect(
      editor.getByRole("switch", { name: "Promoções" }),
    ).toBeChecked();
    await expect(
      editor.getByRole("switch", { name: "Feminino" }),
    ).toBeChecked();
    await variation.click();
    await expect(editor.locator('[name="price"]')).toHaveValue("38,90");
    await expect(editor.locator('[name="promoPrice"]')).toHaveValue("32,90");
    await editor.locator('[name="promoPrice"]').fill("");
    await page.locator('[name="model"]').fill("Teste de foto Azul");
    await page.locator('[name="pairs-39/40"]').fill("8");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    await page.getByRole("searchbox").fill(code);
    await expect(card).toContainText("8 pares");
    await page.goto("/produto/" + code);
    await expect(page.getByText(/Cor •/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "39/40" })).toBeVisible();
    await page.goto("/login?tab=venda");
    await page.getByRole("searchbox").fill(code);
    await page.getByRole("button", { name: /Teste de foto Azul/ }).click();
    await expect(page.getByText("Escolha a cor")).toHaveCount(0);
    await expect(page.getByLabel("Quantidade")).toHaveAttribute("max", "8");
    await page.goto("/login?tab=produtos");
    await page.getByRole("searchbox").fill(code);
    await card.getByRole("button").click();
    await page.getByRole("button", { name: "Apagar", exact: true }).click();
    const product = page.getByRole("dialog");
    await product.locator('[name="confirmation"]').fill(code);
    await product.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(product).toBeHidden();
    await expect(
      page.getByRole("article").filter({ hasText: code.toUpperCase() }),
    ).toHaveCount(0);
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    expect(
      await db.activity.count({
        where: { title: "Produto excluído", detail: { contains: code } },
      }),
    ).toBe(1);
    await db.asset.delete({ where: { id: p.image!.split("/").pop()! } });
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
  await expect(dialog.getByText("Continuar comprando")).toHaveCount(0);
  await dialog.getByText("39/40").click();
  await dialog.getByText("Comprar", { exact: true }).click();
  await expect(dialog).toBeHidden();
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

test("fluxo lateral de ida e volta", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".hero")).toHaveAttribute("aria-busy", "false");
  const link = page.locator(".cats a").first();
  await link.click();
  const layer = page.locator("[data-flow=outgoing]");
  await expect(layer).toHaveCount(1, { timeout: 5000 });
  await expect(layer).toHaveCount(0);
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await expect(layer).toHaveCount(1, { timeout: 5000 });
  await expect(layer).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("footer").getByLabel("WhatsApp")).toBeVisible();
});

test("cor vira apenas a foto e mantém a página", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 391, height: 729 });
  await page.goto("/produto/top-amarelo");
  const photo = page.locator(".mainPhoto");
  await expect(photo.locator("img")).toBeVisible();
  const before = await page.evaluate(() => ({
    y: scrollY,
    length: history.length,
  }));
  const requests: string[] = [];
  page.on("request", (r) => {
    if (
      r.method() === "GET" &&
      new URL(r.url()).pathname.startsWith("/produto/")
    )
      requests.push(r.url());
  });
  await page.getByTitle("Vermelho", { exact: true }).click();
  await expect(photo.locator("[data-flip=true]")).toBeVisible();
  await expect(page.locator("[data-flow=outgoing]")).toHaveCount(0);
  await expect(page.getByText("Cor • Vermelho")).toBeVisible();
  await expect(photo.locator("img")).toHaveCount(1);
  await expect(photo.locator("img")).toHaveAttribute("alt", "Vermelho");
  expect(
    await page.evaluate(() => ({ y: scrollY, length: history.length })),
  ).toEqual(before);
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "39/40" }).click();
  await page.getByRole("button", { name: "Comprar" }).click();
  await page.getByText("Ver sacola").click();
  await expect(page.locator("main")).toContainText("Vermelho");
});

test("backup protegido, prévia e restauração de catálogo", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  expect((await page.request.get("/login/backup")).status()).toBe(401);
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(process.env.E2E_EMAIL!);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await page.getByRole("button", { name: "Configurações" }).click();
  await page.getByRole("link", { name: "Backup", exact: true }).click();
  await expect(page.getByText("Baixar backup")).toBeVisible();
  const copy = page.locator('main a[href*="/login/backup?id="]').first();
  await page
    .getByLabel(/Opções da cópia de/)
    .first()
    .click();
  await expect(copy).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByText("Baixar backup").click();
  expect((await file).suggestedFilename()).toMatch(/^catalogo-.*[.]json$/);
  const href = (await copy.getAttribute("href"))!;
  const downloaded = await page.request.get(href);
  const remove = page.getByRole("button", { name: /Excluir cópia de/ }).first();
  page.once("dialog", (dialog) => dialog.dismiss());
  await remove.click();
  await expect(copy).toHaveAttribute("href", href);
  page.once("dialog", (dialog) => dialog.accept());
  await remove.click();
  await expect(page.locator('main a[href="' + href + '"]')).toHaveCount(0);
  expect((await page.request.get(href)).status()).toBe(404);
  expect((await downloaded.json()).products.length).toBeGreaterThan(0);
  await page.getByLabel("Frequência").selectOption("7");
  await page.getByText("Salvar agendamento").click();
  await expect
    .poll(
      async () =>
        (await db.backupSchedule.findUniqueOrThrow({ where: { id: 1 } })).days,
    )
    .toBe(7);
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Frequência")).toHaveValue("7");
  const result = await page.request.get("/login/backup");
  expect(result.ok()).toBeTruthy();
  const backup = await result.json();
  expect(backup.products.length).toBeGreaterThan(0);
  expect(backup.assets[backup.products[0].image]).toBeTruthy();
  expect(backup.store.passwordHash).toBeUndefined();
  const original = backup.store.storeName;
  backup.store.storeName = "Loja temporária";
  backup.store.logo = backup.products[0].image;
  backup.products[0].stock = 24;
  backup.products[0].bySize = JSON.stringify(
    Object.fromEntries(
      backup.products[0].sizes
        .split(",")
        .map((s: string, i: number) => [s, i === 0 ? 1 : i === 1 ? 23 : 0]),
    ),
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  const confirm = page.getByRole("button", { name: "Confirmar importação" });
  await expect(confirm).toBeVisible();
  expect(
    (await db.store.findUniqueOrThrow({ where: { id: 1 } })).storeName,
  ).toBe(original);
  expect(backup.history.activities.length).toBeGreaterThan(0);
  expect(backup.history.schedule.days).toBe(7);
  expect(backup.adminAccount).toBeUndefined();
  await expect(confirm).toBeDisabled();
  const password = page.getByLabel("Senha do administrador");
  await password.fill("senha-incorreta");
  await confirm.click();
  await expect(page.getByText("Senha administrativa incorreta.")).toBeVisible();
  await password.fill(process.env.E2E_PASSWORD!);
  await confirm.click();
  await expect(page.getByText(/Backup importado\. Confira/)).toBeVisible();
  const store = await db.store.findUniqueOrThrow({ where: { id: 1 } });
  expect(store.storeName).toBe("Loja temporária");
  expect((await page.request.get(store.logo!)).ok()).toBeTruthy();
  expect(
    (
      await db.product.findUniqueOrThrow({
        where: { slug: backup.products[0].slug },
      })
    ).stock,
  ).toBe(24);
  await page.goto("/login?tab=registros");
  await expect(
    page.getByRole("main").getByText("Backup importado").first(),
  ).toBeVisible();
});

test("venda, PDF, financeiro e estorno de estoque", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Somente base isolada");
  const product = await db.product.findFirstOrThrow({
    where: { active: true, stock: { gte: 1 } },
  });
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(process.env.E2E_EMAIL!);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await page.getByText("Registrar nova venda").click();
  await page.getByRole("searchbox").fill(product.slug);
  await page
    .getByRole("button", { name: new RegExp(product.model, "i") })
    .click();
  await expect(page.locator("select[name=size]")).toHaveCount(0);
  await page
    .getByRole("button", { name: new RegExp(product.slug, "i") })
    .click();
  await expect(page.getByLabel("Quantidade")).toHaveAttribute("max", "1");
  await expect(page.locator("select[name=size] option")).toHaveCount(2);
  await page.getByText("Adicionar item").click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await expect(page.locator("select[name=size]")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Kids Dinossauros/ }),
  ).toBeVisible();
  await page
    .getByLabel(/^Opções de /)
    .first()
    .click();
  await expect(page.getByRole("button", { name: /^Remover / })).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Cliente Simulado");
  await page.getByLabel("Celular com DDD").fill("95000000000");
  const mode = page.getByLabel("Recebimento");
  const address = page.getByLabel("Endereço de entrega");
  await expect(address).toHaveCount(0);
  await mode.selectOption("Entrega");
  await expect(address).toHaveAttribute("required", "");
  await mode.selectOption("Retirada");
  await expect(address).toHaveCount(0);
  await mode.selectOption("Entrega");
  await address.fill("Rua de Teste, 42, Boa Vista");
  await page.getByText("Concluir venda e dar baixa").click();
  await expect(
    page.getByText("Cliente Simulado", { exact: true }),
  ).toBeVisible();
  const order = await db.purchase.findFirstOrThrow({
    where: { name: "Cliente Simulado" },
    orderBy: { createdAt: "desc" },
  });
  expect(order.address).toBe("Rua de Teste, 42, Boa Vista");
  const stock = async () =>
    (await db.product.findUniqueOrThrow({ where: { slug: product.slug } }))
      .stock;
  expect(await stock()).toBe(product.stock! - 1);
  const pdf = await page.request.get("/login/pedido?id=" + order.id);
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  await page.goto("/login?tab=financeiro");
  await expect(
    page.getByText("Venda #" + order.id.slice(0, 8).toUpperCase(), {
      exact: false,
    }),
  ).toBeVisible();
  await page.goto("/login?tab=pedidos");
  await page.getByText("Cliente Simulado", { exact: true }).first().click();
  await page
    .getByRole("combobox", { name: "Situação" })
    .first()
    .selectOption("Cancelado");
  const pdfButton = page.getByText("Baixar PDF do pedido").first();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const downloadPdf = page.waitForEvent("download");
  await pdfButton.click();
  await expect(pdfButton.locator("svg")).toHaveCSS(
    "animation-name",
    "actionSpin",
  );
  expect((await downloadPdf).suggestedFilename()).toContain(".pdf");
  await expect(pdfButton).toHaveAttribute("aria-busy", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("Atualizar pedido").first().click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  expect(await stock()).toBe(product.stock);
});
test("atalhos de estoque, nome e foto de categoria", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.setViewportSize({ width: 391, height: 729 });
  await page.goto("/login");
  await page.locator("#email").fill(process.env.E2E_EMAIL!);
  await page.locator("#password").fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await expect(page.getByText("Últimos pedidos")).toBeVisible();
  await page.goto("/login?tab=geral");
  const tiles = page
    .getByRole("navigation", { name: "Atalhos de estoque" })
    .getByRole("link");
  await expect(tiles).toHaveCount(4);
  const rect = await tiles.first().boundingBox();
  expect(Math.abs(rect!.width - rect!.height)).toBeLessThan(1);
  await tiles.filter({ hasText: "Ocultos" }).click();
  await expect(page.getByRole("heading", { name: "Ocultos" })).toBeVisible();
  await page.goBack();
  await tiles.filter({ hasText: "Categorias" }).click();
  await page.getByRole("button", { name: "Editar Infantil" }).click();
  await page.getByLabel("Nome da categoria").fill("Infantis");
  await page
    .locator("dialog input[type=file]")
    .setInputFiles("public/referencia.png");
  await page.getByText("Salvar categoria").click();
  await expect(
    page.getByRole("button", { name: "Editar Infantis" }),
  ).toBeVisible();
  const backup = await (await page.request.get("/login/backup")).json();
  const c = backup.categories.find(
    (v: { slug: string }) => v.slug === "infantil",
  );
  expect(backup.assets[c.image]).toBeTruthy();
  await page.goto("/categorias");
  const img = page.locator('a[href="/infantil"] img');
  await expect(img).toHaveAttribute("loading", "lazy");
  await expect(img).toHaveAttribute("src", /media/);
});
test("ficha da cor troca sem navegar no painel", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.setViewportSize({ width: 391, height: 729 });
  await page.goto("/login");
  await page.locator("#email").fill(process.env.E2E_EMAIL!);
  await page.locator("#password").fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await expect(page.getByText("Últimos pedidos")).toBeVisible();
  await page.goto("/login?tab=produtos&editar=top-vermelho");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const title = page.getByRole("heading", { name: "Editar produto" });
  const before = await title.boundingBox();
  const requests: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/login") requests.push(r.url());
  });
  await page.getByRole("link", { name: "Amarelo", exact: true }).click();
  await expect(page.locator('input[name="color"]')).toHaveValue("Amarelo");
  await expect(page.locator('[data-flow="outgoing"]')).toHaveCount(0);
  expect(await title.boundingBox()).toEqual(before);
  await expect(page).toHaveURL(/editar=top-amarelo/);
  expect(requests).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const toggle = page.getByRole("switch", { name: "Variações de cor" });
  await toggle.click();
  await expect(
    page.getByRole("link", { name: "Vermelho", exact: true }),
  ).toHaveCount(0);
  for (const field of await page.locator('input[name^="pairs-"]').all())
    await field.fill("5");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  expect(
    await db.product.count({ where: { parkedBy: "top-amarelo" } }),
  ).toBeGreaterThan(0);
  await page.goto("/login?tab=produtos&editar=top-amarelo");
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(page.locator('input[name="color"]')).toHaveValue("Amarelo");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  expect(await db.product.count({ where: { parkedBy: "top-amarelo" } })).toBe(
    0,
  );
});

test("compra rápida separa variações de modelos únicos", async ({ page }) => {
  await page.goto("/produtos");
  const dialog = page.getByRole("dialog");
  const open = async (name: string) =>
    page
      .locator("article")
      .filter({ hasText: name })
      .getByText("Comprar")
      .click();
  await open("Havaianas Top");
  await expect(dialog.getByTitle("Azul Marinho")).toBeVisible();
  await dialog.getByText("39/40").click();
  await dialog.getByTitle("Vermelho").click();
  await expect(dialog.getByText("Selecione o tamanho")).toBeDisabled();
  await expect(dialog).toContainText("35,90");
  await dialog.getByText("39/40").click();
  await dialog.getByText("Comprar", { exact: true }).click();
  await expect(dialog).toBeHidden();
  for (const name of ["Slim Rosa", "Kids Dinossauros"]) {
    await open(name);
    await expect(dialog).toContainText(name);
    await expect(dialog.getByText(/Cor •/)).toHaveCount(0);
    await dialog.getByLabel("Fechar").click();
  }
  await page.goto("/sacola");
  await expect(page.locator("article")).toContainText("TOP-VERMELHO");
});

test("Análises valida, testa e remove a tag da loja", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.setViewportSize({ width: 1350, height: 850 });
  await page.route("https://www.googletagmanager.com/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: "window.dataLayer.find(a=>a[0]==='get')?.[3]('test')",
    }),
  );
  await page.goto("/login");
  await page.locator("#email").fill(process.env.E2E_EMAIL!);
  await page.locator("#password").fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await expect(page.locator("h1")).toHaveText("Painel geral");
  await page.goto("/login?tab=analises");
  const id = page.getByLabel("ID de métricas");
  const save = page.getByText("Salvar e verificar");
  await id.fill("invalido");
  await save.click();
  await expect(page.getByText(/Informe o endereço e o ID/)).toBeVisible();
  await id.fill("G-1234567890");
  await save.click();
  await expect(page.getByText(/Tag ativa e respondendo/)).toBeVisible();
  await Promise.all([
    page.waitForEvent("load"),
    page.getByLabel("Atualizar página").click(),
  ]);
  await expect(id).toHaveValue("G-1234567890");
  await id.fill("");
  await save.click();
  await expect(page.getByText("Google Analytics desativado.")).toBeVisible();
  await page.getByRole("link", { name: "Ir ao painel geral" }).click();
  await expect(page.locator("h1")).toHaveText("Painel geral");
});

test("Vitrine gerencia banners e links", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto("/login");
  await page.locator("#email").fill(process.env.E2E_EMAIL!);
  await page.locator("#password").fill(process.env.E2E_PASSWORD!);
  await page.getByText("Entrar").click();
  await page.getByRole("button", { name: "Vitrine" }).click();
  await expect(
    page.getByRole("link", { name: /^(Destaques|Rodapé)$/ }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Banners" }).click();
  await expect(page.getByText("Adicionar banner")).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 760 });
  await expect(page.locator("main article")).toHaveCount(5);
  await page.getByText("Adicionar banner").first().click();
  await page
    .locator("input[name=file]")
    .setInputFiles("public/pares/kids-dino.png");
  await page.getByLabel("Título acessível").fill("Oferta de teste");
  await page.getByLabel("Link opcional").fill("javascript:void(0)");
  await page.getByText("Salvar banner").click();
  await expect(page.getByText(/Confira o período/)).toBeVisible();
  await page.getByLabel("Destino").selectOption("/promocoes");
  await page.getByText("Salvar banner").click();
  await expect(
    page.locator("main article").getByText("Oferta de teste"),
  ).toBeVisible();
  await page.goto("/");
  await page.getByLabel("Banner 4", { exact: true }).click();
  const ad = page.getByRole("link", { name: "Oferta de teste" });
  await expect(ad).toHaveAttribute("href", "/promocoes");
  await expect
    .poll(() =>
      ad.locator("img").evaluate((el: HTMLImageElement) => el.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.goto("/login?tab=banners");
  await page
    .locator("main article")
    .filter({ hasText: "Oferta de teste" })
    .getByRole("button", { name: "Editar", exact: true })
    .click();
  await page.getByLabel("Ativo", { exact: true }).uncheck();
  await page.getByText("Salvar banner").click();
  await expect(
    page.locator("main article").getByText(/Desativado/),
  ).toBeVisible();
  await page.goto("/");
  await expect(ad).toHaveCount(0);
  await page.goto("/login?tab=banners");
  page.once("dialog", (d) => d.accept());
  await page
    .locator("main article")
    .filter({ hasText: "Oferta de teste" })
    .getByRole("button", { name: "Excluir", exact: true })
    .click();
  await expect(
    page.locator("main article").getByText("Oferta de teste"),
  ).toHaveCount(0);
  for (const tab of ["rodape", "destaques"]) {
    await page.goto("/login?tab=" + tab);
    await expect(page.locator("main form")).toBeVisible();
  }
});

test("resumo com link público de entrega sem expiração", async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== "1", "Base isolada");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("https://wa.me/**", (route) =>
    route.fulfill({ status: 204 }),
  );
  const name = "Cliente de teste";
  await page.goto("/");
  await page.getByRole("button", { name: "Comprar" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("39/40").click();
  await dialog.getByText("Comprar", { exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByLabel("Sacola com 1 item").click();
  await page.getByLabel("Nome").fill(name);
  await page.getByLabel("WhatsApp com DDD").fill("11999999999");
  await page.getByLabel("Como deseja receber?").selectOption("Entrega");
  await page.getByLabel("Endereço").fill("Rua de Teste, 123");
  await page.getByText("Revisar pedido").click();
  await expect(page.locator(".receipt")).toContainText("Rua de Teste, 123");
  const opening = page.waitForRequest("https://wa.me/**");
  await page.getByText("Registrar pedido").click();
  const msg = new URL((await opening).url()).searchParams.get("text")!;
  const url = msg.split("\n").at(-1)!;
  expect(url).toContain("/pedido/");
  await page.goto(url);
  await expect(page.locator("h1")).toContainText("Pedido #");
  await expect(page.locator("main")).toContainText("Entrega");
  await expect(page.locator("main img")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("publico.png"),
    fullPage: true,
  });
  await expect(page.locator("body")).not.toContainText("Rua de Teste");
  await expect(page.locator("body")).not.toContainText("11999999999");
  await expect(page.locator("body")).not.toContainText(name);
  await db.orderLink.update({
    where: { token: url.split("/").at(-1)! },
    data: { expires: new Date(0) },
  });
  expect((await page.request.get(url)).status()).toBe(200);
  const purchase = await db.purchase.findFirstOrThrow({
    where: { name },
    orderBy: { createdAt: "desc" },
  });
  expect(purchase.status).toBe("Recebido");
  expect(purchase.completedAt).toBeNull();
  await db.purchase.delete({ where: { id: purchase.id } });
});
