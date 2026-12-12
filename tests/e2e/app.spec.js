import { test, expect } from "@playwright/test";

function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const unique = (testInfo, base) => `${base} ${testInfo.project.name} ${Date.now()}`;

async function createRecipeViaUi(page, { name, kcal, ingredient, amount }) {
  await page.goto("/przepisy/nowy");
  await page.getByLabel("Nazwa", { exact: true }).fill(name);
  await page.getByLabel("Kalorie (na porcję)").fill(String(kcal));
  await page.getByLabel("Składnik 1 nazwa").fill(ingredient);
  await page.getByLabel("Składnik 1 ilość").fill(String(amount));
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

async function addToPlan(page, recipeName, meal) {
  await page.goto("/");
  await page.getByRole("button", { name: `Dodaj: ${meal}, ${todayISO()}` }).click();
  await page.getByLabel("Szukaj przepisu").fill(recipeName);
  await page.getByRole("button", { name: new RegExp(recipeName) }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

const kcalToday = async (page) =>
  parseInt(await page.getByTestId(`kcal-${todayISO()}`).innerText(), 10);

test("dodanie przepisu przez formularz pokazuje go na stronie szczegółów", async ({ page }, testInfo) => {
  const name = unique(testInfo, "Owsianka e2e");
  await createRecipeViaUi(page, { name, kcal: 450, ingredient: "Płatki e2e", amount: 60 });
  await expect(page.getByText("450 kcal na porcję")).toBeVisible();
  await expect(page.getByTestId("ingredients")).toContainText("Płatki e2e");
  await expect(page.getByTestId("ingredients")).toContainText("60 g");
});

test("pusty formularz pokazuje błędy walidacji i nie zapisuje", async ({ page }) => {
  await page.goto("/przepisy/nowy");
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByText("Nazwa musi mieć 3-100 znaków")).toBeVisible();
  await expect(page.getByText("kcal musi być liczbą całkowitą 0-5000")).toBeVisible();
  await expect(page).toHaveURL(/\/przepisy\/nowy$/);
});

test("przepis dodany do planu zwiększa sumę kcal dnia, a usunięcie ją cofa", async ({ page }, testInfo) => {
  const name = unique(testInfo, "Plan e2e");
  await createRecipeViaUi(page, { name, kcal: 250, ingredient: "Ryż e2e", amount: 80 });

  await page.goto("/");
  await expect(page.getByTestId(`kcal-${todayISO()}`)).toBeVisible();
  const before = await kcalToday(page);

  await addToPlan(page, name, "Przekąska");
  await expect(page.getByText(name)).toBeVisible();
  await expect.poll(() => kcalToday(page)).toBe(before + 250);

  await page.getByRole("button", { name: `Usuń ${name}` }).click();
  await expect(page.getByText(name)).toHaveCount(0);
  await expect.poll(() => kcalToday(page)).toBe(before);
});

test("lista zakupów zawiera składnik zaplanowanego posiłku, a odhaczenie przetrwa przeładowanie", async ({ page }, testInfo) => {
  const ingredient = `Mąka e2e ${testInfo.project.name} ${Date.now()}`;
  const name = unique(testInfo, "Zakupy e2e");
  await createRecipeViaUi(page, { name, kcal: 300, ingredient, amount: 120 });
  await addToPlan(page, name, "Lunch");

  await page.goto("/zakupy");
  const item = page.getByTestId("shopping-list").getByText(ingredient.toLowerCase());
  await expect(item).toBeVisible();

  const checkbox = page.getByRole("checkbox", { name: new RegExp(ingredient.toLowerCase()) });
  await checkbox.check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: new RegExp(ingredient.toLowerCase()) })).toBeChecked();
});

test("edycja zmienia dane przepisu, a usunięcie (po potwierdzeniu) go kasuje", async ({ page }, testInfo) => {
  const name = unique(testInfo, "Edycja e2e");
  await createRecipeViaUi(page, { name, kcal: 200, ingredient: "Sól e2e", amount: 1 });

  await page.getByRole("button", { name: "Edytuj" }).click();
  await page.getByLabel("Kalorie (na porcję)").fill("777");
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByText("777 kcal na porcję")).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Usuń" }).click();
  await expect(page).toHaveURL(/\/przepisy$/);
  await page.getByLabel("Szukaj przepisu").fill(name);
  await expect(page.getByText("Brak przepisów.")).toBeVisible();
});

test("lista przepisów filtruje po nazwie i kcal", async ({ page, request }, testInfo) => {
  const tag = `Filtr${Date.now()}`;
  await request.post("/api/recipes", { data: { name: `${tag} lekki`, kcal: 100 } });
  await request.post("/api/recipes", { data: { name: `${tag} ciężki`, kcal: 900 } });

  await page.goto("/przepisy");
  await page.getByLabel("Szukaj przepisu").fill(tag);
  await expect(page.getByTestId("recipe-list").getByRole("link")).toHaveCount(2);

  await page.getByLabel("Maksymalna liczba kcal").fill("500");
  await expect(page.getByTestId("recipe-list").getByRole("link")).toHaveCount(1);
  await expect(page.getByTestId("recipe-list")).toContainText(`${tag} lekki`);
});

test("nawigacja przełącza widoki i zaznacza aktywną zakładkę (na telefonie przez menu)", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Główna nawigacja" });
  const toggler = nav.getByRole("button", { name: "Pokaż menu" });
  const openMenu = async () => {
    if (await toggler.isVisible()) await toggler.click();
  };

  await openMenu();
  await nav.getByRole("link", { name: "Przepisy" }).click();
  await expect(page.getByRole("heading", { name: "Przepisy", level: 1 })).toBeVisible();
  await openMenu();
  await expect(nav.getByRole("link", { name: "Przepisy" })).toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Zakupy" }).click();
  await expect(page.getByRole("heading", { name: "Lista zakupów" })).toBeVisible();
});
