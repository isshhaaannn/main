import { adminRoute } from "@/lib/server/adminRoute";
import { listCategories, updateCategory } from "@/lib/server/adminCatalogue";

export const GET = adminRoute("categories", async () => ({ categories: await listCategories() }));
export const PUT = adminRoute("category-save", ({ body, actor }) => updateCategory(String(body.id || ""), body, actor));
