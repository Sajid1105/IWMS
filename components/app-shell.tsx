"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Boxes,
  Warehouse,
  PackagePlus,
  Truck,
  History,
  BarChart3,
  Users,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  AlertTriangle,
  MoreHorizontal,
} from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import type { EmployeeProfile } from "@/lib/types";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Receive Stock", href: "/receive", icon: PackagePlus },
  { name: "Inventory", href: "/inventory", icon: Boxes },
  { name: "Dispatch", href: "/dispatch", icon: Truck },
  { name: "Racks (A–D)", href: "/racks", icon: Warehouse },
  { name: "Movement History", href: "/history", icon: History },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Employees", href: "/employees", icon: Users },
];

const mobileQuickNav = [
  { name: "Home", href: "/dashboard", icon: LayoutDashboard },
  { name: "Receive", href: "/receive", icon: PackagePlus },
  { name: "Inventory", href: "/inventory", icon: Boxes },
  { name: "Dispatch", href: "/dispatch", icon: Truck },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [authChecked, setAuthChecked] = useState(false);
  const [missingProfile, setMissingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace("/login");
        return;
      }

      setUserEmail(user.email ?? "");

      const { data: prof } = await supabase
        .from("employee_profiles")
        .select("id,full_name,role,active,created_at")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (!prof || !prof.active) {
        setMissingProfile(true);
      } else {
        setProfile(prof as EmployeeProfile);
      }
      setAuthChecked(true);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const currentNav = navigation.find((item) => item.href === pathname);

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      {/* Desktop & Mobile Drawer Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white transition-transform duration-200 ease-out md:w-64 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-5">
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white shadow-sm shadow-blue-600/30">
              IN
            </div>
            <div>
              <span className="block text-base font-bold tracking-wider text-white">
                INDUS
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Warehouse IWMS
              </span>
            </div>
          </Link>
          <button
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Operations
          </p>
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon size={18} className="shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-800/80 p-3">
          {profile && (
            <div className="mb-2 rounded-xl bg-slate-900/90 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-white">
                  {profile.full_name}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-300">
                  <ShieldCheck size={11} />
                  {profile.role}
                </span>
              </div>
              {userEmail && (
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {userEmail}
                </p>
              )}
            </div>
          )}

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-900 hover:text-white"
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {open && (
        <button
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 md:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:hidden"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                <span className="md:hidden">INDUS</span>
                <span className="hidden md:inline">
                  {currentNav?.name ?? "INDUS IWMS"}
                </span>
                <span className="text-slate-300 md:hidden">/</span>
                <span className="font-semibold text-slate-600 md:hidden">
                  {currentNav?.name ?? "IWMS"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Racks A–D Active
            </span>
            {profile && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                {profile.full_name}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 md:px-8 md:py-7 md:pb-10">
          <div className="mx-auto max-w-7xl">
            {authChecked && missingProfile ? (
              <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950 shadow-sm">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 shrink-0 text-amber-600" />
                  <div>
                    <h2 className="text-lg font-bold">
                      Employee Profile Not Active
                    </h2>
                    <p className="mt-1 text-sm text-amber-900">
                      Your login ({userEmail || "account"}) is authenticated,
                      but it does not have an active record in{" "}
                      <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                        employee_profiles
                      </code>{" "}
                      yet.
                    </p>
                    <p className="mt-2 text-xs text-amber-800">
                      Ask an administrator to activate your profile or run the
                      latest Supabase migration (
                      <code className="font-mono">002_iwms_v2_alignment.sql</code>
                      ) so new signups are provisioned automatically.
                    </p>
                    <button
                      onClick={logout}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileQuickNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  active ? "text-blue-600" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                <span>{item.name}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
          >
            <MoreHorizontal size={20} />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
