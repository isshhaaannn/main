import AdminGate from "@/components/admin/AdminGate";
import ProductForm from "@/components/admin/ProductForm";

export default async function Page({ params }) {
  const { id } = await params;
  return (
    <AdminGate>
      <ProductForm id={decodeURIComponent(id)} />
    </AdminGate>
  );
}
