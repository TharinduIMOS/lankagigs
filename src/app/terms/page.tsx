import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Terms of Service" };
export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>LankaGigs is a marketplace that connects buyers with independent creative sellers in Sri Lanka. LankaGigs is not a party to the service agreement between buyer and seller.</p>
      <h2>Accounts</h2><p>You must be 18 or older, give accurate information and keep your password safe. One person may hold one account.</p>
      <h2>Orders &amp; payments</h2><p>For secure payments, the buyer pays LankaGigs, which holds the funds until the order is completed, then pays the seller minus the service fee. Prices are in Sri Lankan Rupees.</p>
      <h2>Off-platform contact</h2><p>Sharing contact details to avoid LankaGigs payments is not allowed and may lead to suspension.</p>
      <h2>Intellectual property</h2><p>Unless agreed otherwise, the buyer receives the rights to use the final delivered work once the order is completed and paid. Sellers keep the right to show the work in their portfolio unless the buyer asks otherwise.</p>
      <h2>Prohibited content</h2><p>No illegal, hateful, adult, or copyright-infringing content, and no fake reviews.</p>
      <h2>Disputes</h2><p>If buyer and seller can&apos;t agree, either may open a dispute. LankaGigs&apos; decision on releasing or refunding held funds is final on the platform.</p>
    </LegalPage>
  );
}
