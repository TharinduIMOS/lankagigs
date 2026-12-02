import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Privacy Policy" };
export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>This policy explains how LankaGigs handles personal data in line with Sri Lanka&apos;s Personal Data Protection Act, No. 9 of 2022.</p>
      <h2>What we collect</h2><p>Name, email, mobile number, profile details, uploaded work, messages, order history, and for verified sellers, NIC images and a selfie.</p>
      <h2>How we use it</h2><p>To run the marketplace, verify identities, process payments and payouts, prevent fraud, and provide support.</p>
      <h2>NIC documents</h2><p>Stored privately, viewable only by authorised LankaGigs staff, and used only for identity verification.</p>
      <h2>Sharing</h2><p>We share data with payment providers (e.g. PayHere) and hosting providers only as needed. We never sell your data.</p>
      <h2>Your rights</h2><p>You can request access, correction or deletion of your data by contacting support.</p>
      <h2>Image metadata</h2><p>We remove location (GPS) and camera metadata from uploaded images.</p>
    </LegalPage>
  );
}
