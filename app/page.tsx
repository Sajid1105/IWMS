// src/app/page.tsx
import Link from "next/link";
export default function HomePage() {
  return <main className="min-h-screen grid place-items-center p-6">
    <section className="panel w-full max-w-xl text-center">
      <p className="font-bold tracking-widest text-blue-700">INDUS</p>
      <h1 className="mt-3 text-3xl font-bold">Warehouse Management System</h1>
      <p className="mt-3 text-slate-600">Manage racks, batches, receipts and dispatches.</p>
      <Link className="primary inline-block mt-6" href="/login">Employee sign in</Link>
    </section>
  </main>;
}