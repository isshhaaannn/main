import AdminGate from "@/components/admin/AdminGate";
import PackingSlip from "@/components/admin/PackingSlip";

export default async function Page({ params }) {
  const { orderId } = await params;
  return (
    <AdminGate>
      <PackingSlip orderId={decodeURIComponent(orderId)} />
    </AdminGate>
  );
}
