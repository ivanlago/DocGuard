import { z } from "zod";

export const labelFields = {
  product: "Produto", manufacturer: "Fabricante", batch: "Número do lote",
  manufacturedOn: "Fabricação", expiryDate: "Validade", barcode: "Código de barras",
} as const;

const readingField = z.object({value:z.string().trim().max(160).nullable(),confidence:z.enum(["alta","média","baixa"])});
export const labelReading = z.object({
  product:readingField, manufacturer:readingField, batch:readingField,
  manufacturedOn:readingField, expiryDate:readingField, barcode:readingField,
});
export type LabelReading = z.infer<typeof labelReading>;
