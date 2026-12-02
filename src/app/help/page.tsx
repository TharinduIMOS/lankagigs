import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Help & FAQ" };
export default function Help() {
  return (
    <LegalPage title="Help & FAQ">
      <h2>How do I pay?</h2><p>Card, eZ Cash, Genie and more via PayHere, or bank transfer with a slip upload.</p>
      <h2>When does the seller get paid?</h2><p>After the buyer approves the order (or 3 days after delivery), plus a short clearance period.</p>
      <h2>What does the ✔ Verified badge mean?</h2><p>The seller verified their identity with their NIC.</p>
      <h2>Why was my phone number hidden in chat?</h2><p>To protect both sides from scams, contact details are hidden. Keep payments on LankaGigs.</p>
    </LegalPage>
  );
}
