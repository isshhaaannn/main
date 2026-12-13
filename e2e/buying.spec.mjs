// The buying path: find a product, add it to the cart, hand the order to WhatsApp.
// Nothing is ordered or written: a guest's cart lives in the browser and the
// WhatsApp link is read, not opened. Run `npm run build` first, then `npm run test:e2e`.
import { test, expect } from "@playwright/test";

test("a listing leads to a product that can be ordered on WhatsApp", async ({ page }) => {
  await page.goto("/category/plants");
  const card = page.locator(".products-grid a.product-list-card").first();
  const name = (await card.locator(".product-name").innerText()).trim();

  // a card opens the quick view; its link leads to the product page
  await card.click();
  await page.locator("a.product-modal-link").first().click();
  await expect(page).toHaveURL(/\/products\/[a-z0-9-]+$/);
  await page.locator("button.pdp-cta--cart").click();

  await page.goto("/cart");
  const order = page.locator("a.vv-btn--whatsapp").first();
  await expect(order).toBeVisible();
  const link = await order.getAttribute("href");
  expect(link).toContain("wa.me/");
  expect(decodeURIComponent(link).toLowerCase()).toContain(name.toLowerCase());
});

test("search finds products", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("textbox", { name: /search products/i }).fill("bamboo");
  await expect(page.locator(".product-name").first()).toContainText(/bamboo/i);
});

test("a filtered address shows the filtered list", async ({ page }) => {
  await page.goto("/products?filter=new-arrivals");
  await expect(page.getByRole("heading", { name: "New Arrivals" })).toBeVisible();
  await expect(page.locator(".results-count")).toContainText(/of \d+ products/);
});

test("an address that does not exist says so", async ({ page }) => {
  const response = await page.goto("/products/no-such-product");
  expect(response.status()).toBe(404);
});

test("a product whose id has spaces can be read on its own", async ({ request }) => {
  const { products } = await (await request.get("/api/products")).json();
  const spaced = products.find((p) => p.id.includes(" "));
  test.skip(!spaced, "no such id in this catalogue");
  const res = await request.get(`/api/products?id=${encodeURIComponent(spaced.id)}`);
  expect(res.status()).toBe(200);
  expect((await res.json()).product.name).toBe(spaced.name);
});
