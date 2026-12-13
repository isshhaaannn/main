import { adminRoute } from "@/lib/server/adminRoute";
import { deleteProduct, getProductForm, updateProduct } from "@/lib/server/adminCatalogue";

export const GET = adminRoute("product", ({ params }) => getProductForm(params.id));
export const PUT = adminRoute("product-save", ({ params, body, actor }) => updateProduct(params.id, body, actor));
export const DELETE = adminRoute("product-remove", ({ params, actor }) => deleteProduct(params.id, actor));
