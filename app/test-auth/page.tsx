
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export default function TestAuthPage() {
  const [result, setResult] = useState("Checking login...");

  useEffect(() => {
    async function check() {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setResult("Not logged in: " + (authError?.message ?? "No user"));
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("employee_profiles")
          .select("id, full_name, role, active")
          .eq("id", authData.user.id)
          .maybeSingle();

      setResult(JSON.stringify({
        auth_uid: authData.user.id,
        email: authData.user.email,
        profile,
        profile_error: profileError?.message ?? null
      }, null, 2));
    }

    check();
  }, []);

  return (
    <pre className="whitespace-pre-wrap rounded-xl bg-white p-6">
      {result}
    </pre>
  );
}
