import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

// Server components, server actions, route handlers
export async function createClient() {
  const env = supabaseEnv();
  if (!env) return null;

  const store = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return store.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) store.set(name, value, options);
        } catch {
          // Server components can't set cookies, proxy handles it
        }
      },
    },
  });
}
