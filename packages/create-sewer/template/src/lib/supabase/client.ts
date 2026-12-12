import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// For client components
export function createClient() {
  const env = supabaseEnv();
  if (!env) return null;
  return createBrowserClient(env.url, env.key);
}
