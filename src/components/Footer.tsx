import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="container-page grid gap-6 py-10 text-sm text-stone-600 sm:grid-cols-3">
        <div>
          <p className="text-lg font-extrabold">
            <span className="text-brand-600">Lanka</span>
            <span className="text-maroon-700">Gigs</span>
          </p>
          <p className="mt-2">Sri Lanka&apos;s marketplace for designers, video editors, photographers and photo editors.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/search">Browse services</Link>
          <Link href="/register">Become a seller</Link>
          <Link href="/help">Help &amp; FAQ</Link>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/terms">Terms of Service</Link>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/refunds">Refund Policy</Link>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-stone-400">© {new Date().getFullYear()} LankaGigs. Made in Sri Lanka 🇱🇰</p>
    </footer>
  );
}
