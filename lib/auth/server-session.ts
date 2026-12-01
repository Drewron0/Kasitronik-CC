import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export async function getServerSession() {
  const jar = await cookies();
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        // Route handlers can rotate cookies; Server Components have a read-only jar.
        try {
          for (const { name, value, options } of values) jar.set(name, value, options);
        } catch { /* The browser client persists its refreshed session. */ }
      },
    },
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (error && error.status && error.status >= 500) throw error;
  return { client, user };
}
