"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";
import {
  formatCopy,
  formatDueInDays,
  formatLandingNumber,
  heroPanelItems,
  heroPanelMonitoredCount,
  landingCopy,
  type HeroSegmentId,
} from "./landing-copy";

const segmentIds = Object.keys(landingCopy.panel.tabs) as HeroSegmentId[];

function statusClass(dueInDays: number): string {
  if (dueInDays < 0) return "expired";
  if (dueInDays <= 7) return "urgent";
  if (dueInDays <= 30) return "upcoming";
  return "valid";
}

/**
 * Painel do hero montado em código (HTML/CSS), sem texto dentro de imagem:
 * traduzível pelas chaves de landing-copy.ts e com prazos relativos.
 * As abas trocam os exemplos por segmento; os dados são fictícios.
 */
export function HeroPanel() {
  const copy = landingCopy.panel;
  const [segment, setSegment] = useState<HeroSegmentId>("all");
  const items = heroPanelItems.filter((item) =>
    segment === "all" ? item.featured : item.segments.includes(segment),
  );

  return (
    <div className="hero-visual">
      <div className="hero-tabs" role="group" aria-label={copy.tabsLabel}>
        {segmentIds.map((id) => (
          <button
            key={id}
            type="button"
            className="hero-tab"
            aria-pressed={segment === id}
            onClick={() => setSegment(id)}
          >
            {copy.tabs[id]}
          </button>
        ))}
      </div>

      <figure className="hero-panel" aria-label={copy.ariaLabel}>
        <div className="hero-panel-bar" aria-hidden="true">
          <span className="hero-panel-dots"><i /><i /><i /></span>
          <span className="hero-panel-domain">{copy.domain}</span>
        </div>
        <div className="hero-panel-head">
          <span className="hero-panel-brand">
            <Image src="/brand/expirion-icon.png" width={28} height={28} alt={copy.brandAlt} />
            <span>Expir<span>ion</span></span>
          </span>
          <Link className="hero-panel-new" href="/cadastro">{copy.newItem}</Link>
        </div>
        <div className="hero-panel-summary">
          <p className="hero-panel-heading">{copy.heading}</p>
          <p className="hero-panel-count">
            {formatCopy(copy.monitoredItems, { count: formatLandingNumber(heroPanelMonitoredCount) })}
          </p>
        </div>
        <ul className="hero-panel-items">
          {items.map((item) => {
            const text = copy.items[item.id];
            return (
              <li key={item.id}>
                <span className="hero-panel-item-text">
                  <strong>{text.name}</strong>
                  <small>{text.owner}</small>
                </span>
                <span className={`status ${statusClass(item.dueInDays)}`}>
                  {formatDueInDays(item.dueInDays)}
                </span>
              </li>
            );
          })}
        </ul>
        <figcaption className="hero-panel-note">{copy.fictionalNote}</figcaption>
      </figure>

      <div className="hero-alert-card">
        <span className="hero-alert-icon"><Mail size={20} aria-hidden="true" /></span>
        <span>
          <small>{landingCopy.emailAlert.label}</small>
          <strong>{landingCopy.emailAlert.title}</strong>
          <small>{landingCopy.emailAlert.text}</small>
        </span>
      </div>
    </div>
  );
}
