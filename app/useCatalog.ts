"use client";
import { useEffect, useState, useRef } from "react";
import { catalog, type Catalog, type Command } from "../data/storage";
import type { Dataset } from "../data/importer";
export function useCatalog(
  onChange: (d: Dataset | null, route: boolean) => void,
) {
  const [state, set] = useState<Catalog>({ entries: [], current: null });
  const [ready, R] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const [temp, T] = useState<Dataset | null>(null);
  const locked = useRef(false);
  useEffect(() => {
    let ignore = false;
    catalog({ type: "read" })
      .then((c) => {
        if (!ignore) {
          set(c);
          onChange(c.current?.data ?? null, false);
        }
      })
      .catch(() => {
        if (!ignore)
          E("Không đọc được IndexedDB. Bạn vẫn có thể dùng dữ liệu tạm.");
      })
      .finally(() => {
        if (!ignore) R(true);
      });
    return () => {
      ignore = true;
    };
  }, []);
  async function run(cmd: Command) {
    if (locked.current) return;
    locked.current = true;
    B(true);
    E("");
    try {
      const c = await catalog(cmd);
      set(c);
      if (cmd.type === "delete" && temp) return;
      T(null);
      onChange(c.current?.data ?? null, cmd.type !== "delete");
    } catch {
      E(
        "Không thể hoàn tất thao tác lưu trữ. Hãy kiểm tra dung lượng và quyền lưu dữ liệu trang web. Bạn có thể dùng CSV tạm trong tab.",
      );
    } finally {
      locked.current = false;
      B(false);
    }
  }
  function temporary(d: Dataset | null) {
    T(d);
    onChange(d, true);
  }
  return { ...state, ready, busy, error, run, temp, temporary };
}
export type LibraryState = ReturnType<typeof useCatalog>;
