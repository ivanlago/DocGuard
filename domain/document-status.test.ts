import { describe, expect, it } from "vitest";
import { documentStatus, localDate } from "./document-status";

describe("vencimentos", () => {
  it.each([
    ["2024-02-27", "expired"], ["2024-02-28", "today"],
    ["2024-02-29", "upcoming"], ["2024-03-29", "upcoming"], ["2024-03-30", "valid"],
  ])("classifica %s", (expiry, status) => {
    expect(documentStatus({ expiry }, "2024-02-28")).toBe(status);
  });
  it("distingue ausência obrigatória de documento sem validade", () => {
    expect(documentStatus({ expiry: null }, "2024-02-28")).toBe("no-expiry");
    expect(documentStatus({ expiry: null, requiresExpiry: true }, "2024-02-28")).toBe("incomplete");
  });
  it("usa a data civil da organização durante o horário de verão", () => {
    expect(localDate(new Date("2024-03-11T03:59:59Z"), "America/New_York")).toBe("2024-03-10");
    expect(localDate(new Date("2024-03-11T04:00:00Z"), "America/New_York")).toBe("2024-03-11");
  });
});
