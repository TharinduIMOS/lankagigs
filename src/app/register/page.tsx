import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { registerAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Join" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ seller?: string }> }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { seller } = await searchParams;
  return (
    <div className="container-page flex justify-center py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Join LankaGigs</h1>
        <p className="mb-6 text-sm text-stone-500">Hire creators or start selling your skills.</p>
        <ActionForm action={registerAction} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input id="name" name="name" required maxLength={60} autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="username">Username</label>
            <div className="flex items-center gap-1">
              <span className="text-sm text-stone-500">lankagigs.lk/@</span>
              <input id="username" name="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Mobile number</label>
            <input id="phone" name="phone" type="tel" required placeholder="0771234567" autoComplete="tel" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
            <p className="mt-1 text-xs text-stone-500">At least 8 characters with a letter and a number.</p>
          </div>
          <label className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-sm">
            <input type="checkbox" name="asSeller" defaultChecked={seller === "1"} className="mt-0.5" />
            <span>
              <span className="font-semibold">I want to sell my services</span>
              <span className="block text-xs text-stone-600">Designers, video editors, photographers, photo editors</span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="terms" required className="mt-0.5" />
            <span>
              I agree to the <Link href="/terms" className="text-brand-700 underline">Terms</Link> and{" "}
              <Link href="/privacy" className="text-brand-700 underline">Privacy Policy</Link>.
            </span>
          </label>
          <SubmitButton className="btn-primary w-full">Create account</SubmitButton>
        </ActionForm>
        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account? <Link href="/login" className="font-semibold text-brand-700">Log in</Link>
        </p>
      </div>
    </div>
  );
}
