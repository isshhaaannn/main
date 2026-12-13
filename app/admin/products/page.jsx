import AdminGate from "@/components/admin/AdminGate";
import ProductList from "@/components/admin/ProductList";

export default function Page() {
  return (
    <AdminGate>
      <ProductList />
    </AdminGate>
  );
}
