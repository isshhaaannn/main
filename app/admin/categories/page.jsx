import AdminGate from "@/components/admin/AdminGate";
import CategoryEditor from "@/components/admin/CategoryEditor";

export default function Page() {
  return (
    <AdminGate>
      <CategoryEditor />
    </AdminGate>
  );
}
