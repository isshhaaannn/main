import { adminRoute } from "@/lib/server/adminRoute";
import { createProduct, listProducts, updateMany } from "@/lib/server/adminCatalogue";

export const GET = adminRoute("products", async () => ({ products: await listProducts() }));
export const POST = adminRoute("product-add", ({ body, actor }) => createProduct(body, actor));
/** PATCH { rows: [{ id, stock?, weightGrams?, box? }] } */
export const PATCH = adminRoute("stock", ({ body, actor }) => updateMany(body.rows, actor));
