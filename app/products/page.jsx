import { listingData } from "@/lib/server/catalogue";
import ProductsView from "./ProductsView";

// The first screen of products is part of the page, refreshed every 5 minutes.
export const revalidate = 300;

// ?filter= is only known in the browser: hide the unfiltered list until the right one is in.
const HIDE_WHEN_FILTERED = 'if(/[?&]filter=/.test(location.search))document.documentElement.dataset.filtered="1"';

export default async function ProductsPage() {
  const initial = await listingData();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HIDE_WHEN_FILTERED }} />
      <ProductsView initial={initial} />
    </>
  );
}
