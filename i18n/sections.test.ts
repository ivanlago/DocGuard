import { describe, expect, it } from "vitest";
import { fillCopy, sectionsDictionaries } from "./sections";

function collectStrings(value: unknown, path = "", out = new Map<string, string>()) {
  if (typeof value === "string") {
    out.set(path, value);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      collectStrings(item, path ? `${path}.${key}` : key, out);
    }
  }
  return out;
}

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("dicionários das seções do workspace", () => {
  const pt = collectStrings(sectionsDictionaries["pt-BR"]);

  it.each(["en", "es"] as const)("%s tem as mesmas chaves e placeholders do pt-BR", (locale) => {
    const dict = collectStrings(sectionsDictionaries[locale]);
    expect([...dict.keys()].sort()).toEqual([...pt.keys()].sort());
    for (const [key, text] of pt) {
      expect(placeholders(dict.get(key) ?? ""), key).toEqual(placeholders(text));
      expect(dict.get(key), key).toBeTruthy();
    }
  });

  it("fillCopy preenche placeholders e mantém os desconhecidos", () => {
    expect(fillCopy("Plano {plan} · {price}", { plan: "Pro", price: "R$ 1" })).toBe("Plano Pro · R$ 1");
    expect(fillCopy("{plan}", {})).toBe("{plan}");
  });
});
