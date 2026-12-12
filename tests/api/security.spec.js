import { test, expect } from "@playwright/test";

test("strona i API wysyłają nagłówki bezpieczeństwa i nie ujawniają Next.js", async ({ request }) => {
  for (const url of ["/", "/api/recipes"]) {
    const res = await request.get(url);
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBeTruthy();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-powered-by"]).toBeUndefined();
  }
});

test("HTML w nazwie przepisu jest zapisany jako tekst i nie wykonuje się w UI", async ({ page, request }) => {
  const payload = `<img src=x onerror="window.__xss=1"> ${Date.now()}`;
  const res = await request.post("/api/recipes", { data: { name: payload, kcal: 100 } });
  expect(res.status()).toBe(201);

  await page.goto("/przepisy");
  await page.getByLabel("Szukaj przepisu").fill("onerror");
  await expect(page.getByTestId("recipe-list")).toContainText("<img src=x");
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});
