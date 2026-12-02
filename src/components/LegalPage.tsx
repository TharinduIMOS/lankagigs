export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        Draft template: have this reviewed by a Sri Lankan lawyer before launch.
      </p>
      <div className="mt-6 space-y-4 text-stone-700 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-stone-900">{children}</div>
    </div>
  );
}
