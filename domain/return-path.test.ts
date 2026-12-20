import { expect, it } from "vitest";
import { safeReturnPath } from "./return-path";

it("retorno pós-login só aceita a tela de convite", () => {
  const token = "a".repeat(43);
  expect(safeReturnPath("/convite/" + token)).toBe("/convite/" + token);
  expect(safeReturnPath("https://exemplo.test/convite/" + token)).toBeUndefined();
  expect(safeReturnPath("//exemplo.test")).toBeUndefined();
  expect(safeReturnPath("/workspace")).toBeUndefined();
  expect(safeReturnPath("/convite/curto")).toBeUndefined();
  expect(safeReturnPath("/convite/" + token + "?x=1")).toBeUndefined();
  expect(safeReturnPath(undefined)).toBeUndefined();
});
