import { rootCertificates } from "node:tls";
import postgres from "postgres";
import { createHash } from "node:crypto";
import { loadColline, names, optionalNames } from "../../../data/colline";
export const runtime = "nodejs";
const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  const url = process.env.HOTEL_DATABASE_URL;

  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key || !url)
    return reply({ error: "Thiếu cấu hình Supabase." }, 503);
  const token = req.headers.get("authorization") || "";
  if (!/^Bearer [^ ]+$/.test(token))
    return reply({ error: "Vui lòng đăng nhập." }, 401);
  let user;
  try {
    const res = await fetch(endpoint + "/auth/v1/user", {
      headers: { Authorization: token, apikey: key },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return reply({ error: "Phiên đăng nhập không hợp lệ." }, 401);
    user = await res.json();
    if (!user.id || !user.email_confirmed_at || user.is_anonymous)
      return reply({ error: "Cần xác minh email." }, 403);
  } catch {
    return reply({ error: "Không kết nối được Supabase Auth." }, 503);
  }
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 4 * 1024 * 1024)
    return reply({ error: "Giới hạn mỗi lần lưu là 4 MB." }, 413);
  const body = await req.json().catch(() => null);
  if (
    !["open", "load", "save", "users", "change", "versions"].includes(
      body?.action,
    )
  )
    return reply({ error: "Yêu cầu không hợp lệ." }, 400);
  let sql: ReturnType<typeof postgres>;
  try {
    const address = new URL(url);
    if (!["postgres:", "postgresql:"].includes(address.protocol)) throw Error();
    address.searchParams.delete("sslmode");
    const extraCA = process.env.HOTEL_DB_CA_BASE64?.trim();
    sql = postgres(address.toString(), {
      prepare: false,
      max: 1,
      connect_timeout: 30,
      ssl: ["127.0.0.1", "localhost"].includes(address.hostname)
        ? false
        : {
            rejectUnauthorized: true,
            ...(extraCA ? { ca: [...rootCertificates, Buffer.from(extraCA, "base64").toString("utf8")] } : {}),
          },
    });
  } catch {
    return reply({ error: "Kiểm tra HOTEL_DATABASE_URL." }, 500);
  }
  let stage = "access";
  try {
    const [access] =
      await sql`select role from hotel_private.access_roles where user_id=${user.id} and hotel_id='DL001'`;
    const role = access?.role;
    // Open the dashboard only after the same server checks as a normal load.
    if (body.action === "open") {
      if (!role) return reply({ pending: true, email: user.email });
      body.action = "load";
    }
    if (!role)
      return reply(
        { error: "Tài khoản đang chờ cấp quyền truy cập Colline." },
        403,
      );
    if (role !== "admin" && body.action !== "load")
      return reply(
        { error: "Chỉ quản trị viên được thực hiện thao tác này." },
        403,
      );
    stage = body.action;
    if (body.action === "users") {
      const users =
        await sql`select u.id,u.email,u.created_at, u.last_sign_in_at,
 left(coalesce(nullif(u.raw_user_meta_data->>'display_name',''),nullif(u.raw_user_meta_data->>'full_name',''),nullif(u.raw_user_meta_data->>'name',''),split_part(u.email,'@',1)),60) as name,
 coalesce(r.role,'pending') as role from auth.users u left join hotel_private.access_roles r on r.user_id=u.id where u.email_confirmed_at is not null and u.email is not null order by r.role nulls first,u.created_at desc,u.id`;
      return reply({ users });
    }
    if (body.action === "change") {
      if (
        typeof body.id !== "string" ||
        !["pending", "manager", "admin"].includes(body.role)
      )
        return reply({ error: "Thông tin không hợp lệ." }, 400);
      const result = await sql.begin(async (tx) => {
        await tx`lock table hotel_private.access_roles in share row exclusive mode`;
        const [current] =
          await tx`select 1 from hotel_private.access_roles where user_id=${user.id} and role='admin'`;
        const [target] =
          await tx`select id from auth.users where id::text=${body.id} and id<>${user.id} and email_confirmed_at is not null`;
        if (!target || !current) return false;
        const [existing] =
          await tx`select role from hotel_private.access_roles where user_id=${target.id}`;
        if (body.previous !== (existing?.role ?? "pending")) return "stale";
        if (body.role === "pending")
          await tx`delete from hotel_private.access_roles where user_id=${target.id}`;
        else
          await tx`insert into hotel_private.access_roles(user_id,role) values(${target.id},${body.role}) on conflict(user_id) do update set role=excluded.role`;
        return true;
      });
      if (result === "stale")
        return reply(
          {
            error:
              "Quyền đã thay đổi. Hãy làm mới danh sách trước khi thử lại.",
          },
          409,
        );
      return result
        ? reply({ ok: true })
        : reply({ error: "Không thể đổi quyền tài khoản này." }, 403);
    }
    if (body.action === "versions")
      return reply({
        versions:
          await sql`select d.id,d.created_at,d.review_count,d.mention_count,u.email as uploader
          from hotel_private.datasets d left join auth.users u on u.id=d.uploaded_by
          where d.hotel_id='DL001' order by d.id desc`,
      });
    if (body.action === "load") {
      if (
        body.version != null &&
        (role !== "admin" || !/^\d+$/.test(String(body.version)))
      )
        return reply({ error: "Không được mở phiên bản này." }, 403);
      const [row] =
        await sql`select id,files from hotel_private.datasets where hotel_id='DL001' and (${body.version ?? null}::bigint is null or id=${body.version ?? null}) order by id desc limit 1`;
      const meta = user.user_metadata || {};
      const name =
        [meta.display_name, meta.full_name, meta.name]
          .find((v) => typeof v === "string" && v.trim())
          ?.trim()
          .slice(0, 60) || user.email.split("@")[0];
      const avatar =
        typeof meta.avatar_url === "string" &&
        /^https:\/\/lh[0-9]+\.googleusercontent\.com\//i.test(meta.avatar_url)
          ? meta.avatar_url
          : "";
      const profile = {
        role,
        email: user.email,
        id: user.id,
        name,
        avatar,
        emailLogin: (
          user.app_metadata?.providers || [user.app_metadata?.provider]
        ).includes("email"),
      };
      if (!row) return reply({ profile });
      stage = "parse";
      const d = loadColline(row.files);
      return reply({
        profile,
        version: row.id,
        report: {
          ...d,
          e: role === "admin" ? d.e : [],
          mentions: Array.from(d.mentions),
        },
      });
    }
    const files: Record<string, string> = {};
    let d: ReturnType<typeof loadColline>;
    try {
      for (const name of [...names, ...optionalNames.filter(n => body.files?.[n + ".csv"] !== undefined)]) {
        const file = name + ".csv";
        if (typeof body.files?.[file] !== "string") throw Error();
        files[file] = body.files[file];
      }
      d = loadColline(files);
    } catch {
      return reply({ error: "Kiểm tra các CSV gốc, Top 3 và model_comparison.csv nếu có." }, 422);
    }
    const digest = createHash("sha256")
      .update(JSON.stringify(files))
      .digest("hex");
    const [row] =
      await sql`insert into hotel_private.datasets (hotel_id,digest,files,review_count,mention_count,uploaded_by)
 values ('DL001',${digest},${sql.json(files)},${d.r.length},${d.a.length},${user.id}) on conflict(digest) do nothing returning id,created_at`;
    if (row) return reply(row, 201);
    const [old] =
      await sql`select id,created_at from hotel_private.datasets where digest=${digest}`;
    return reply({ ...old, duplicate: true });
  } catch (err: unknown) {
    const code = (err as {code?: unknown} | null)?.code;
    console.error("[Colline]", stage, typeof code === "string" && /^[A-Z0-9_]{2,64}$/.test(code) ? code : "UNKNOWN");
    return reply(
      {
        error:
          "Không thể đọc hoặc lưu. Kiểm tra kết nối PostgreSQL, TLS và bảng hotel_private.datasets.",
      },
      503,
    );
  } finally {
    await sql.end({ timeout: 1 });
  }
}
