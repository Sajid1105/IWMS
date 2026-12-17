
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error } = await createClient()
        .from("employee_profiles")
        .select("id,full_name,role,active,created_at")
        .order("created_at", { ascending: false });

      if (error) setError(error.message);
      else setEmployees(data ?? []);
    }
    load();
  }, []);

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Employees</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        View registered warehouse employees and their roles.
      </p>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-4">Employee</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Created</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-4 font-medium">{e.full_name}</td>
                <td className="p-4">{e.role}</td>
                <td className="p-4">{e.active ? "Active" : "Inactive"}</td>
                <td className="p-4">
                  {new Date(e.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        Employee account creation and role changes should be handled through a
        secure administrator process, not by exposing Supabase admin credentials
        in the browser.
      </p>
    </AppShell>
  );
}
