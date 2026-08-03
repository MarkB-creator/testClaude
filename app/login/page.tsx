import { createClient } from "@/lib/supabase/server";
import LoginForm from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const supabase = await createClient();
  const { data: org, error: orgError } = await supabase
    .from("org_profile")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="aurora-header animate-aurora h-1 w-24 mx-auto rounded-full mb-6" />
          <h1 className="text-2xl font-semibold tracking-tight">
            {org?.org_name || "Career Intelligence Terminal"}
          </h1>
          <p className="text-sm text-gray-400 mt-2">
            {org?.org_focus || "Private career intelligence for club members."}
          </p>
        </div>
        <LoginForm schoolDomain={org?.school_email_domain ?? ""} isConfigured={org?.is_configured ?? false} />
        {orgError && (
          <p className="mt-4 text-xs text-red-400 break-all">
            DEBUG: {orgError.message} (code: {orgError.code})
          </p>
        )}
        {!orgError && (
          <p className="mt-4 text-xs text-gray-500 break-all">
            DEBUG: org={org === null ? "null" : org === undefined ? "undefined" : JSON.stringify(org)}
          </p>
        )}
      </div>
    </main>
  );
}
