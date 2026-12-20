import { PostgrestClient } from "@supabase/postgrest-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be defined.",
  );
}

export const CATALOGUE_BUCKET = "catalogue";

export const publicDb = new PostgrestClient(`${supabaseUrl}/rest/v1`, {
  headers: {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
  },
});

let adminClientPromise: Promise<SupabaseClient> | null = null;

export async function getAdminSupabase(): Promise<SupabaseClient> {
  if (import.meta.env.MODE !== "admin") {
    throw new Error("Admin client is only available in admin mode.");
  }

  if (!adminClientPromise) {
    adminClientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(supabaseUrl, supabaseAnonKey),
    );
  }

  return adminClientPromise;
}
