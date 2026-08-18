import { describe, expect, it } from "vitest";
import { validateLocalDatabaseUrl } from "../scripts/local-db-config.mjs";

describe("local database configuration", () => {
  it("menolak konfigurasi database yang kosong atau bukan MySQL", () => {
    expect(validateLocalDatabaseUrl()).toContain("DATABASE_URL belum diisi");
    expect(validateLocalDatabaseUrl("https://contoh.test/dbd")).toContain("mysql://");
  });

  it("menerima URL database MySQL lokal yang lengkap", () => {
    expect(validateLocalDatabaseUrl("mysql://dbd_user:rahasia@127.0.0.1:3306/dbd_jepara_local")).toBeNull();
  });
});
