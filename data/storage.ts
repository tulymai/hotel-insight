import type { Dataset } from "./importer";
export type Entry = {
  id: string;
  name: string;
  created: number;
  hotels: number;
  reviews: number;
  mentions: number;
};
export type Selection = { entry: Entry; data: Dataset };
export type Command =
  | { type: "read" }
  | { type: "save"; name: string; data: Dataset }
  | { type: "use"; id: string }
  | { type: "delete"; id: string };
export type Catalog = { entries: Entry[]; current: Selection | null };
export function catalog(cmd: Command): Promise<Catalog> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("hotelinsight.csv", 1);
    req.onupgradeneeded = () => {
      for (const store of ["info", "datasets", "settings"])
        req.result.createObjectStore(store);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error("blocked"));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(
        ["info", "datasets", "settings"],
        cmd.type === "read" ? "readonly" : "readwrite",
      );
      const info = tx.objectStore("info"),
        datasets = tx.objectStore("datasets"),
        settings = tx.objectStore("settings");
      let entries: Entry[] = [],
        current: Selection | null = null;
      tx.onabort = () => {
        db.close();
        reject(tx.error || Error("missing"));
      };
      tx.oncomplete = () => {
        db.close();
        resolve({ entries, current });
      };
      try {
        if (cmd.type === "save") {
          const id = crypto.randomUUID(),
            d = cmd.data;
          const entry: Entry = {
            id,
            name: cmd.name,
            created: Date.now(),
            hotels: d.names.length,
            reviews: d.reviews.length,
            mentions: d.mentions,
          };
          info.add(entry, id);
          datasets.add(d, id);
          settings.put(id, "active");
        }
        if (cmd.type === "use") settings.put(cmd.id, "active");
        if (cmd.type === "delete") {
          info.delete(cmd.id);
          datasets.delete(cmd.id);
        }
        const list = info.getAll();
        list.onsuccess = () => {
          entries = list.result.sort((a, b) => b.created - a.created);
        };
        const selected = settings.get("active");
        selected.onsuccess = () => {
          const id = selected.result;
          if (!id) return;
          if (cmd.type === "delete" && cmd.id === id) {
            settings.delete("active");
            return;
          }
          const entry = entries.find((x) => x.id === id);
          if (!entry) {
            tx.abort();
            return;
          }
          const payload = datasets.get(id);
          payload.onsuccess = () => {
            if (!payload.result) tx.abort();
            else current = { entry, data: payload.result };
          };
        };
      } catch {
        tx.abort();
      }
    };
  });
}
