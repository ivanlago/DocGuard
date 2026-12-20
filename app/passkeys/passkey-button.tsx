"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  startAuthentication, startRegistration,
  type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

async function post(action: string, response?: object) {
  const result = await fetch("/api/passkeys", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, response }),
  });
  if (!result.ok) throw new Error("Falha ao usar passkey");
  return result;
}

export function PasskeyButton({ registration = false, returnTo }: { registration?: boolean; returnTo?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function activate() {
    if (!window.PublicKeyCredential) {
      setError("Este navegador não oferece suporte a passkeys. Use outro navegador ou entre por e-mail.");
      return;
    }
    setPending(true);
    setError("");
    try {
      if (registration) {
        const optionsJSON: PublicKeyCredentialCreationOptionsJSON = await (await post("registration-options")).json();
        await post("register", await startRegistration({ optionsJSON }));
        router.replace("/passkeys?criada=1");
      } else {
        const optionsJSON: PublicKeyCredentialRequestOptionsJSON = await (await post("authentication-options")).json();
        await post("authenticate", await startAuthentication({ optionsJSON }));
        router.replace(returnTo ?? "/workspace");
      }
      router.refresh();
      setPending(false);
    } catch {
      setError(registration
        ? "Não foi possível cadastrar a passkey. Confira se o dispositivo já está cadastrado ou tente novamente."
        : "Não foi possível entrar com a passkey. Tente novamente ou solicite um link por e-mail abaixo.");
      setPending(false);
    }
  }

  return <>
    <button className="button" type="button" onClick={activate} disabled={pending}>
      {pending ? "Aguardando confirmação…" : registration ? "Adicionar passkey" : "Entrar com passkey"}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
}
