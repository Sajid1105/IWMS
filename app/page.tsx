import Link from "next/link";
import { Warehouse, Boxes, PackagePlus, Truck, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-4 py-12 text-white sm:px-6">
      <div className="mx-auto w-full max-w-4xl">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-blue-300">
            <Warehouse size={14} />
            INDUS IWMS
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Industrial Warehouse Management System
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
            Real-time control over Racks A–D, row &amp; column bin positions,
            plant production batches, receiving, and dispatches—built for
            desktop and mobile floor teams.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
            >
              <span>Employee Sign In</span>
              <ArrowRight size={18} />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/15"
            >
              Create Employee Account
            </Link>
          </div>

          <div className="mt-10 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <PackagePlus className="text-blue-400" size={22} />
              <h2 className="mt-3 font-semibold text-white">Receive Stock</h2>
              <p className="mt-1 text-xs text-slate-400">
                Capture part no., customer code, plant, production date, and
                exact Rack/Row/Column.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <Boxes className="text-emerald-400" size={22} />
              <h2 className="mt-3 font-semibold text-white">Rack A–D Grid</h2>
              <p className="mt-1 text-xs text-slate-400">
                Live inventory visibility across Racks A, B, C, and D with
                row &amp; column coordinates.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <Truck className="text-amber-400" size={22} />
              <h2 className="mt-3 font-semibold text-white">Dispatch &amp; Audit</h2>
              <p className="mt-1 text-xs text-slate-400">
                Full or partial batch dispatches with immutable stock movement
                history.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
