import { createClient, type SupabaseClient } from "@supabase/supabase-js";
let instance: SupabaseClient;
export function auth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error("Thiếu cấu hình Supabase. Xem docs/V4.3.md.");
  return (instance ??= createClient(url, key, { auth: { flowType: "pkce" } }))
    .auth;
}
export async function call(
  action: string,
  params: Record<string, unknown> = {},
) {
  const {
    data: { session },
  } = await auth().getSession();
  if (!session) {
    location.replace("/login");
    throw Error("Vui lòng đăng nhập.");
  }
  const res = await fetch("/api/colline", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, ...params }),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Không thể xử lý yêu cầu.");
  return result;
}
