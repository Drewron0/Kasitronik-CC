"use server";

import { getAdminClient } from "@/lib/supabase-admin";
import { registerPendingCollector } from "@/lib/collector/registration";

export async function registerCollector(form: FormData) {
  return registerPendingCollector(form, async row => {
    const { error } = await getAdminClient().from("collectors").insert(row);
    return error;
  });
}
