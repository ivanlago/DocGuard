import { beforeEach, expect, it, vi } from "vitest";

const checkDatabase = vi.fn<() => Promise<boolean>>();

vi.mock("../../../db/client", () => ({ checkDatabase: () => checkDatabase() }));

import { GET } from "./route";

beforeEach(() => {
  checkDatabase.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

it("banco respondendo: 200 com status ok e sem detalhe de infraestrutura", async () => {
  checkDatabase.mockResolvedValue(true);
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "ok" });
});

it("banco fora: 503 degradado, sem vazar motivo", async () => {
  checkDatabase.mockResolvedValue(false);
  const response = await GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "degraded" });
});
