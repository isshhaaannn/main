import AdminGate from "@/components/admin/AdminGate";
import ChangeLog from "@/components/admin/ChangeLog";

export default function Page() {
  return (
    <AdminGate>
      <ChangeLog />
    </AdminGate>
  );
}
