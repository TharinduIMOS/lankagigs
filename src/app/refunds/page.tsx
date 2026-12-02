import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Refund Policy" };
export default function Refunds() {
  return (
    <LegalPage title="Refund Policy">
      <h2>Before work starts</h2><p>Unpaid or pending orders can be cancelled by the buyer at any time.</p>
      <h2>Disputes</h2><p>If a seller doesn&apos;t deliver, or the delivery clearly doesn&apos;t match the package, open a dispute from the order page. If LankaGigs decides in your favour, the held amount is refunded to your original payment method or bank account.</p>
      <h2>Completed orders</h2><p>Orders that were approved by the buyer, or auto-completed 3 days after delivery, are not refundable.</p>
    </LegalPage>
  );
}
