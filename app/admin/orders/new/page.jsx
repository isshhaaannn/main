import AdminGate from "@/components/admin/AdminGate";
import NewOrder from "@/components/admin/NewOrder";

export default function Page() {
  return (
    <AdminGate>
      <NewOrder />
    </AdminGate>
  );
}
