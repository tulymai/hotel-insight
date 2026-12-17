import postgres from "postgres";
import { createHash, timingSafeEqual } from "node:crypto";
import { loadColline, names } from "../../../data/colline";
export const runtime = "nodejs";
const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  const url = process.env.HOTEL_DATABASE_URL;
  const key = process.env.HOTEL_LOCAL_KEY;
  const host = req.headers.get("host") || "";
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.VERCEL ||
    !url ||
    !key ||
    key.length < 32 ||
    !/^(localhost|127\.0\.0\.1):\d+$/.test(host) ||
    req.headers.get("origin") !== "http://" + host
  )
    return reply(
      { error: "Chỉ dùng trên localhost với cấu hình .env.local." },
      403,
    );
  const auth = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + key);
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected))
    return reply({ error: "Mã truy cập không đúng." }, 401);
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 4 * 1024 * 1024)
    return reply({ error: "Giới hạn mỗi lần lưu là 4 MB." }, 413);
  const body = await req.json().catch(() => null);
  if (!["load", "save"].includes(body?.action))
    return reply({ error: "Yêu cầu không hợp lệ." }, 400);
  let sql: ReturnType<typeof postgres>;
  try {
    const address = new URL(url);
    if (!["postgres:", "postgresql:"].includes(address.protocol)) throw Error();
    address.searchParams.delete("sslmode");
    sql = postgres(address.toString(), {
      prepare: false,
      max: 1,
      connect_timeout: 8,
      ssl: ["127.0.0.1", "localhost"].includes(address.hostname)
        ? false
        : { rejectUnauthorized: true },
    });
  } catch {
    return reply({ error: "Kiểm tra HOTEL_DATABASE_URL." }, 500);
  }
  try {
    if (body.action === "load") {
      const [row] =
        await sql`select id,created_at,files from hotel_private.datasets where hotel_id='DL001' order by id desc limit 1`;
      return row
        ? reply(row)
        : reply({ error: "Chưa có phiên bản đã lưu." }, 404);
    }
    const files: Record<string, string> = {};
    let d: ReturnType<typeof loadColline>;
    try {
      for (const name of names) {
        const file = name + ".csv";
        if (typeof body.files?.[file] !== "string") throw Error();
        files[file] = body.files[file];
      }
      d = loadColline(files);
    } catch {
      return reply({ error: "Bộ 7 CSV không hợp lệ." }, 422);
    }
    const digest = createHash("sha256")
      .update(JSON.stringify(files))
      .digest("hex");
    const [row] =
      await sql`insert into hotel_private.datasets (hotel_id,digest,files,review_count,mention_count)
 values ('DL001',${digest},${sql.json(files)},${d.r.length},${d.a.length}) on conflict(digest) do nothing returning id,created_at`;
    if (row) return reply(row, 201);
    const [old] =
      await sql`select id,created_at from hotel_private.datasets where digest=${digest}`;
    return reply(old);
  } catch {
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
