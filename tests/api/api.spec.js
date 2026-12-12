import { test, expect } from "@playwright/test";

const recipe = (over = {}) => ({
  name: "Testowa owsianka",
  kcal: 400,
  ingredients: [{ name: "Płatki API", amount: 50, unit: "g" }],
  ...over,
});

test.describe("API przepisów", () => {
  test("POST tworzy przepis (201) i GET go zwraca ze składnikami", async ({ request }) => {
    const res = await request.post("/api/recipes", { data: recipe() });
    expect(res.status()).toBe(201);
    const created = await res.json();
    expect(created.id).toBeGreaterThan(0);
    expect(created.ingredients).toHaveLength(1);

    const got = await request.get(`/api/recipes/${created.id}`);
    expect(got.status()).toBe(200);
    expect((await got.json()).name).toBe("Testowa owsianka");
  });

  test("POST z błędnymi danymi zwraca 400 i komunikaty pól", async ({ request }) => {
    const res = await request.post("/api/recipes", { data: { name: "x", kcal: -5 } });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.errors.name).toBeTruthy();
    expect(body.errors.kcal).toBeTruthy();
  });

  test("POST z niepoprawnym JSON zwraca 400", async ({ request }) => {
    const res = await request.post("/api/recipes", {
      headers: { "content-type": "application/json" },
      data: "to nie jest json{",
    });
    expect(res.status()).toBe(400);
  });

  test("składnik z ujemną ilością jest odrzucany", async ({ request }) => {
    const res = await request.post("/api/recipes", {
      data: recipe({ ingredients: [{ name: "Sól", amount: -1, unit: "g" }] }),
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).errors.ingredients).toBeTruthy();
  });

  test("GET nieistniejącego przepisu zwraca 404", async ({ request }) => {
    expect((await request.get("/api/recipes/999999")).status()).toBe(404);
    expect((await request.get("/api/recipes/abc")).status()).toBe(404);
  });

  test("PATCH zmienia tylko podane pola, PUT wymaga pełnych danych", async ({ request }) => {
    const { id } = await (await request.post("/api/recipes", { data: recipe() })).json();

    const patched = await request.patch(`/api/recipes/${id}`, { data: { kcal: 555 } });
    expect(patched.status()).toBe(200);
    const body = await patched.json();
    expect(body.kcal).toBe(555);
    expect(body.name).toBe("Testowa owsianka");

    const badPut = await request.put(`/api/recipes/${id}`, { data: { name: "Bez kcal" } });
    expect(badPut.status()).toBe(400);
  });

  test("DELETE zwraca 204, a ponowne usunięcie 404", async ({ request }) => {
    const { id } = await (await request.post("/api/recipes", { data: recipe() })).json();
    expect((await request.delete(`/api/recipes/${id}`)).status()).toBe(204);
    expect((await request.delete(`/api/recipes/${id}`)).status()).toBe(404);
  });

  test("lista obsługuje szukanie, filtr kcal, sortowanie i stronicowanie", async ({ request }) => {
    for (const [name, kcal] of [["Zupa filtr A", 100], ["Zupa filtr B", 300], ["Zupa filtr C", 500]]) {
      await request.post("/api/recipes", { data: recipe({ name, kcal, ingredients: [] }) });
    }
    const found = await (await request.get("/api/recipes?q=Zupa%20filtr&sort=kcal&order=asc")).json();
    expect(found.items.map((r) => r.kcal)).toEqual([100, 300, 500]);

    const limited = await (await request.get("/api/recipes?q=Zupa%20filtr&max_kcal=300")).json();
    expect(limited.total).toBe(2);

    const paged = await (await request.get("/api/recipes?q=Zupa%20filtr&sort=kcal&order=asc&limit=2&page=2")).json();
    expect(paged.items).toHaveLength(1);
    expect(paged.items[0].kcal).toBe(500);
  });

  test("zapytanie z cudzysłowem nie psuje SQL (parametryzacja)", async ({ request }) => {
    const res = await request.get("/api/recipes?q=" + encodeURIComponent("'; DROP TABLE recipes; --"));
    expect(res.status()).toBe(200);
    expect((await request.get("/api/recipes")).status()).toBe(200);
  });
});

test.describe("API planu i zakupów", () => {
  test("plan: dodanie, odczyt z kcal, walidacja i usunięcie", async ({ request }) => {
    const r = await (await request.post("/api/recipes", { data: recipe({ kcal: 321 }) })).json();

    const add = await request.post("/api/plan", { data: { date: "2031-01-10", meal: "lunch", recipe_id: r.id } });
    expect(add.status()).toBe(201);
    const entry = await add.json();
    expect(entry.kcal).toBe(321);

    const list = await (await request.get("/api/plan?from=2031-01-10&to=2031-01-10")).json();
    expect(list.items).toHaveLength(1);

    expect((await request.post("/api/plan", { data: { date: "zla-data", meal: "lunch", recipe_id: r.id } })).status()).toBe(400);
    expect((await request.post("/api/plan", { data: { date: "2031-01-10", meal: "kolacja", recipe_id: r.id } })).status()).toBe(400);
    expect((await request.post("/api/plan", { data: { date: "2031-01-10", meal: "lunch", recipe_id: 999999 } })).status()).toBe(400);

    expect((await request.delete(`/api/plan/${entry.id}`)).status()).toBe(204);
    expect((await request.delete(`/api/plan/${entry.id}`)).status()).toBe(404);
  });

  test("usunięcie przepisu usuwa jego wpisy z planu", async ({ request }) => {
    const r = await (await request.post("/api/recipes", { data: recipe() })).json();
    await request.post("/api/plan", { data: { date: "2031-02-01", meal: "dinner", recipe_id: r.id } });
    await request.delete(`/api/recipes/${r.id}`);
    const list = await (await request.get("/api/plan?from=2031-02-01&to=2031-02-01")).json();
    expect(list.items).toHaveLength(0);
  });

  test("zakupy sumują ten sam składnik z kilku posiłków", async ({ request }) => {
    const a = await (await request.post("/api/recipes", {
      data: recipe({ name: "Sumowanie A", ingredients: [{ name: "Mleko testowe", amount: 200, unit: "ml" }] }),
    })).json();
    const b = await (await request.post("/api/recipes", {
      data: recipe({ name: "Sumowanie B", ingredients: [{ name: "mleko testowe", amount: 100, unit: "ml" }] }),
    })).json();
    await request.post("/api/plan", { data: { date: "2032-03-01", meal: "breakfast", recipe_id: a.id } });
    await request.post("/api/plan", { data: { date: "2032-03-02", meal: "breakfast", recipe_id: b.id } });

    const shop = await (await request.get("/api/shopping?from=2032-03-01&to=2032-03-31")).json();
    const milk = shop.items.find((i) => i.name === "mleko testowe");
    expect(milk.amount).toBe(300);
  });

  test("zakupy bez zakresu dat zwracają 400", async ({ request }) => {
    expect((await request.get("/api/shopping")).status()).toBe(400);
  });
});
