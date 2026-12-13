import AdminGate from "@/components/admin/AdminGate";
import OfferEditor from "@/components/admin/OfferEditor";

export default function Page() {
  return (
    <AdminGate>
      <OfferEditor />
    </AdminGate>
  );
}
