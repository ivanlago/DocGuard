import { expect, it } from "vitest";
import { readGs1Batch } from "./gs1-batch";

it("lê GTIN, lote, fabricação e validade nos formatos de rótulo e leitor", () => {
  const expected = {gtin:"09506000134352",batch:"LOTE-A1",manufacture:"29/02/28",expiry:"04/30"};
  expect(readGs1Batch("(01)09506000134352(10)LOTE-A1(11)280229(17)300400")).toEqual(expected);
  expect(readGs1Batch("]d2010950600013435210LOTE-A1"+String.fromCharCode(29)+"1128022917300400")).toEqual(expected);
});

it("recusa datas inválidas, GTIN inconsistente e campos repetidos", () => {
  expect(readGs1Batch("(17)270229")).toBeNull();
  expect(readGs1Batch("(01)09506000134351")).toBeNull();
  expect(readGs1Batch("(10)A1(10)B2")).toBeNull();
});
