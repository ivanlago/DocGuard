"use client";

import { useState } from "react";

export function CopyButton({ value, label, copiedLabel, manualLabel }: {
  value: string; label: string; copiedLabel: string; manualLabel: string;
}) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(copiedLabel);
    } catch {
      setStatus(manualLabel);
    }
  }
  return <div className="mfa-copy">
    <button className="quiet-button" type="button" onClick={copy}>{label}</button>
    <span role="status">{status}</span>
  </div>;
}
