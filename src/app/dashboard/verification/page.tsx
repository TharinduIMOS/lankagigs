import { requireUser } from "@/lib/auth";
import { submitVerificationAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Verification" };

export default async function VerificationPage() {
  const user = await requireUser();
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold">Identity verification</h1>
      <p className="mt-1 text-sm text-stone-500">
        Verified sellers get a ✔ badge and can withdraw earnings. Your documents are stored privately and only LankaGigs admins can view them.
      </p>
      <p className="mt-4 text-sm">Status: <StatusBadge status={user.verification} /></p>
      {user.verification === "REJECTED" && user.verificationNote && (
        <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">Reason: {user.verificationNote}</p>
      )}
      {user.verification === "PENDING" && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">We&apos;re reviewing your documents (usually within 1–2 working days).</p>}
      {(user.verification === "NONE" || user.verification === "REJECTED") && (
        <ActionForm action={submitVerificationAction} className="card mt-6 space-y-4 p-5">
          {[
            ["nicFront", "NIC – front side"],
            ["nicBack", "NIC – back side"],
            ["selfie", "Selfie holding your NIC"],
          ].map(([name, label]) => (
            <div key={name}>
              <label className="label" htmlFor={name}>{label}</label>
              <input id={name} name={name} type="file" accept="image/*" required className="text-sm" />
            </div>
          ))}
          <SubmitButton>Submit for review</SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
