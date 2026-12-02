import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "./Avatar";

export async function Header() {
  const user = await getCurrentUser();
  const unread = user
    ? await db.message.count({
        where: {
          readAt: null,
          senderId: { not: user.id },
          conversation: { OR: [{ userAId: user.id }, { userBId: user.id }] },
        },
      })
    : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-1 text-xl font-extrabold tracking-tight">
          <span className="text-brand-600">Lanka</span>
          <span className="text-maroon-700">Gigs</span>
          <span className="ml-0.5 h-2 w-2 rounded-full bg-accent-400" aria-hidden />
        </Link>

        <form action="/search" className="hidden flex-1 md:block">
          <input name="q" placeholder="Search logo design, wedding photography, video editing…" className="input max-w-lg" aria-label="Search" />
        </form>

        <nav className="ml-auto flex items-center gap-2 text-sm">
          <Link href="/search" className="rounded-lg px-3 py-2 hover:bg-stone-100 md:hidden" aria-label="Search">
            🔍
          </Link>
          {user ? (
            <>
              <Link href="/messages" className="relative rounded-lg px-3 py-2 hover:bg-stone-100">
                💬<span className="hidden sm:inline"> Messages</span>
                {unread > 0 && (
                  <span className="absolute -top-0.5 right-0 rounded-full bg-maroon-700 px-1.5 text-[10px] font-bold text-white">{unread}</span>
                )}
              </Link>
              <Link href="/dashboard/orders" className="hidden rounded-lg px-3 py-2 hover:bg-stone-100 sm:block">
                Orders
              </Link>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="rounded-lg px-3 py-2 font-semibold text-maroon-700 hover:bg-stone-100">
                  Admin
                </Link>
              )}
              <details className="relative">
                <summary className="flex cursor-pointer list-none items-center rounded-full">
                  <Avatar name={user.name} avatarKey={user.avatarKey} size={34} />
                </summary>
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
                  <p className="truncate px-3 py-2 text-xs text-stone-500">@{user.username}</p>
                  <MenuLink href="/dashboard">Dashboard</MenuLink>
                  <MenuLink href={`/@${user.username}`}>My public profile</MenuLink>
                  {user.isSeller && <MenuLink href="/dashboard/gigs">My gigs</MenuLink>}
                  {user.isSeller && <MenuLink href="/dashboard/portfolio">Portfolio</MenuLink>}
                  {user.isSeller && <MenuLink href="/dashboard/wallet">Wallet</MenuLink>}
                  <MenuLink href="/dashboard/profile">Settings</MenuLink>
                  <form action={logoutAction}>
                    <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">Log out</button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 hover:bg-stone-100">
                Log in
              </Link>
              <Link href="/register" className="btn-primary">
                Join
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="block rounded-lg px-3 py-2 text-sm hover:bg-stone-100">
      {children}
    </Link>
  );
}
