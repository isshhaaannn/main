import AdminGate from "@/components/admin/AdminGate";
import ProductForm from "@/components/admin/ProductForm";

export default function Page() {
  return (
    <AdminGate>
      <ProductForm />
    </AdminGate>
  );
}
