import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const links = [
    ["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/verifications", "NIC verification"], ["/admin/gigs", "Gig approval"],
    ["/admin/orders", "Payments & disputes"], ["/admin/withdrawals", "Payouts"], ["/admin/settings", "Settings"],
  ];
  return (
    <div className="container-page grid gap-6 py-8 md:grid-cols-[200px_1fr]">
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        <p className="hidden px-3 pb-2 text-xs font-bold uppercase text-maroon-700 md:block">Admin</p>
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-white hover:shadow-sm">{label}</Link>
        ))}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
