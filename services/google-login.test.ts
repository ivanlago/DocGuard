import { expect, it } from "vitest";
import { googleLinkLifetime, googleLinkProof, validGoogleLink } from "./google-login";

it("limita o vínculo Google à sessão que o solicitou e ao prazo previsto", () => {
  const now = 1797000000000;
  const expires = now + googleLinkLifetime * 1000;
  const proof = googleLinkProof("sessão A", "segredo do teste", expires);
  expect(validGoogleLink(proof, "sessão A", "segredo do teste", now)).toBe(true);
  expect(validGoogleLink(proof, "sessão B", "segredo do teste", now)).toBe(false);
  expect(validGoogleLink(proof, "sessão A", "outro segredo", now)).toBe(false);
  expect(validGoogleLink(proof, "sessão A", "segredo do teste", now, "facebook")).toBe(false);
  expect(validGoogleLink(proof, "sessão A", "segredo do teste", expires)).toBe(false);
  expect(validGoogleLink(googleLinkProof("sessão A", "segredo do teste", expires + 1), "sessão A", "segredo do teste", now)).toBe(false);
});
