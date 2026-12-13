import { adminRoute } from "@/lib/server/adminRoute";
import { getOffersForAdmin, saveOffers } from "@/lib/server/adminCatalogue";

export const GET = adminRoute("offers", async () => ({ offers: await getOffersForAdmin() }));
export const PUT = adminRoute("offers-save", async ({ body, actor }) => ({ offers: await saveOffers(body.offers, actor) }));
