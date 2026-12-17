
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Boxes, Warehouse, PackagePlus,
  Truck, History, BarChart3, Users, LogOut, Menu, X
} from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Inventory", href: "/inventory", icon: Boxes },
  { name: "Racks", href: "/racks", icon: Warehouse },
  { name: "Receive Stock", href: "/receive", icon: PackagePlus },
  { name: "Dispatch", href: "/dispatch", icon: Truck },
  { name: "Movement History", href: "/history", icon: History },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Employees", href: "/employees", icon: Users },
];

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-white
        transition-transform md:translate-x-0
        ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div>
            <h1 className="text-xl font-bold tracking-wide">INDUS</h1>
            <p className="text-xs text-slate-400">Warehouse Management</p>
          </div>
          <button className="md:hidden" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>

        <nav className="space-y-1 p-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm
                  ${active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
              >
                <Icon size={19} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={logout}
          className="absolute bottom-5 left-4 right-4 flex items-center gap-3
            rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800"
        >
          <LogOut size={19} /> Sign out
        </button>
      </aside>

      {open && (
        <button
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <main className="min-w-0 flex-1 md:ml-64">
        <header className="flex h-16 items-center justify-between border-b
          border-slate-200 bg-white px-5 md:px-8">
          <button className="md:hidden" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="font-semibold text-slate-800">
            INDUS <span className="font-normal text-slate-400">/ IWMS</span>
          </div>
          <span className="rounded-full bg-green-50 px-3 py-1 text-xs
            font-semibold text-green-700">Warehouse System</span>
        </header>

        <div className="p-5 md:p-8">{children}</div>
      </main>
    </div>
  );
}
