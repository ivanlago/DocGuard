import { describe, expect, it } from "vitest";
import { formatCopy, formatDueInDays, heroPanelItems, landingCopy } from "./landing-copy";

describe("landing copy", () => {
  it("formata prazos relativos via Intl no locale ativo", () => {
    expect(formatDueInDays(3)).toBe("vence em 3 dias");
    expect(formatDueInDays(1)).toBe("vence em 1 dia");
    expect(formatDueInDays(0)).toBe("vence hoje");
    expect(formatDueInDays(-2)).toBe("venceu há 2 dias");
  });

  it("preenche placeholders das chaves", () => {
    expect(formatCopy(landingCopy.panel.monitoredItems, { count: "142" })).toBe("142 itens monitorados");
  });

  it("toda linha do painel tem texto e a aba Todos mistura segmentos", () => {
    for (const item of heroPanelItems) {
      expect(landingCopy.panel.items[item.id]?.name).toBeTruthy();
      expect(landingCopy.panel.items[item.id]?.owner).toBeTruthy();
    }
    const featuredSegments = new Set(
      heroPanelItems.filter((item) => item.featured).flatMap((item) => item.segments),
    );
    expect(featuredSegments.size).toBeGreaterThanOrEqual(3);
    for (const segment of ["health", "accounting", "construction", "condos"] as const) {
      expect(heroPanelItems.some((item) => item.segments.includes(segment))).toBe(true);
    }
  });
});
