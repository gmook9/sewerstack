"use server";

import { createClient } from "@/lib/supabase/server";

export type Score = { id: number; value: number; created_at: string };

// Top 10, public
export async function topScores(): Promise<Score[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("scores")
    .select("id, value, created_at")
    .order("value", { ascending: false })
    .limit(10);

  if (error) throw new Error(error.message);
  return data;
}

// Needs a signed in player
export async function saveScore(value: number) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 2147483647) {
    return { ok: false, reason: "Score must be a whole number from 0 up." };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, reason: "Supabase isn't set up. Add your keys to .env.local." };

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) return { ok: false, reason: "Sign in to save scores." };

  const { error } = await supabase.from("scores").insert({ value });
  if (error) return { ok: false, reason: "Couldn't save the score." };
  return { ok: true };
}
