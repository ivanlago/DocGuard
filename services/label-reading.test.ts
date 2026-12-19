import { afterEach, expect, it, vi } from "vitest";
import { extractLabel } from "./label-reading";

afterEach(() => vi.unstubAllGlobals());

it("preserva a transcrição do mês e rejeita uma resposta sem leitura", async () => {
  const date = {value:"04/2028",confidence:"alta"};
  const missing = {value:null,confidence:"baixa"};
  const reading = {product:missing,manufacturer:missing,batch:missing,manufacturedOn:missing,expiryDate:date,barcode:missing};
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({status:"completed",output:[{
    content:[{type:"output_text",text:JSON.stringify(reading)}],
  }]})).mockResolvedValueOnce(Response.json({status:"completed",output:[{content:[{type:"refusal"}]}]}));
  vi.stubGlobal("fetch",send);
  const image = {mediaType:"image/png",content:"YWJj"};
  await expect(extractLabel(image,"fixture-key")).resolves.toEqual(reading);
  const options = send.mock.calls[0]?.[1];
  expect(JSON.parse(String(options?.body))).toMatchObject({store:false,input:[{content:[
    {type:"input_text"},{type:"input_image",image_url:"data:image/png;base64,YWJj"},
  ]}]});
  await expect(extractLabel(image,"fixture-key")).rejects.toThrow();
});
