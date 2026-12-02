import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const links = [
    ["/dashboard", "Overview"],
    ["/dashboard/orders", "Orders"],
    ...(user.isSeller
      ? [
          ["/dashboard/gigs", "My gigs"],
          ["/dashboard/portfolio", "Portfolio"],
          ["/dashboard/wallet", "Wallet"],
          ["/dashboard/verification", "Verification"],
        ]
      : []),
    ["/dashboard/profile", "Profile & settings"],
  ];
  return (
    <div className="container-page grid gap-6 py-8 md:grid-cols-[200px_1fr]">
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-white hover:shadow-sm">
            {label}
          </Link>
        ))}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
