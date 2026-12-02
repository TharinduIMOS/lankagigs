import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { DISTRICTS, LANGUAGES } from "@/lib/constants";
import { updateProfileAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar } from "@/components/Avatar";

export const metadata = { title: "Profile" };

export default async function ProfileSettings({ searchParams }: { searchParams: Promise<{ welcome?: string; becomeSeller?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Profile</h1>
      {sp.welcome && <p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-700">Welcome to LankaGigs! 🎉 Fill in your profile so clients can find you.</p>}
      <p className="mt-1 text-sm text-stone-500">
        Your public page: <Link href={`/@${user.username}`} className="text-brand-700">lankagigs.lk/@{user.username}</Link>
      </p>
      <ActionForm action={updateProfileAction} className="card mt-6 space-y-5 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} avatarKey={user.avatarKey} size={64} />
          <div>
            <label className="label" htmlFor="avatar">Profile photo</label>
            <input id="avatar" name="avatar" type="file" accept="image/*" className="text-sm" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" defaultValue={user.name} required maxLength={60} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="headline">Headline</label>
          <input id="headline" name="headline" defaultValue={user.headline ?? ""} maxLength={80} className="input" placeholder="Wedding photographer · Kandy" />
        </div>
        <div>
          <label className="label" htmlFor="bio">About you</label>
          <textarea id="bio" name="bio" defaultValue={user.bio ?? ""} maxLength={1500} rows={5} className="input" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="district">District</label>
            <select id="district" name="district" defaultValue={user.district ?? ""} className="input">
              <option value="">Select…</option>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="label">Languages</legend>
            <div className="flex gap-3 text-sm">
              {LANGUAGES.map((l) => (
                <label key={l} className="flex items-center gap-1">
                  <input type="checkbox" name="languages" value={l} defaultChecked={user.languages.includes(l)} /> {l}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div>
          <label className="label" htmlFor="skills">Skills (comma separated)</label>
          <input id="skills" name="skills" defaultValue={user.skills.join(", ")} className="input" placeholder="Photoshop, Premiere Pro, Drone shots" />
        </div>
        {!user.isSeller && (
          <label className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-sm">
            <input type="checkbox" name="isSeller" defaultChecked={sp.becomeSeller === "1"} className="mt-0.5" />
            <span><b>Become a seller</b>: create gigs and a portfolio.</span>
          </label>
        )}
        <SubmitButton>Save profile</SubmitButton>
      </ActionForm>
    </div>
  );
}
