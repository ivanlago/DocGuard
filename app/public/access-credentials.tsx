"use client";

import { useState } from "react";
import Link from "next/link";

type Labels = {
  email: string;
  emailPlaceholder: string;
  password: string;
  signIn: string;
  showPassword: string;
  hidePassword: string;
  forgotPassword: string;
  orDivider: string;
  sendCodeToEmail: string;
  codeHint: string;
  createWithCode: string;
  signupCodeHint: string;
};

/**
 * Formulário de credenciais da tela de acesso: e-mail compartilhado entre
 * o login com senha (visível) e o envio de código por e-mail. No cadastro,
 * o e-mail é confirmado por código (a senha pode ser definida depois).
 */
export function AccessCredentials({ mode, labels, forgotHref, passwordAction, codeAction }: {
  mode: "login" | "cadastro";
  labels: Labels;
  forgotHref: string;
  passwordAction: (formData: FormData) => Promise<void>;
  codeAction: (formData: FormData) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const signup = mode === "cadastro";
  const emailField = (
    <>
      <label htmlFor="access-email">{labels.email}</label>
      <input
        id="access-email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder={labels.emailPlaceholder}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
    </>
  );
  if (signup) {
    return (
      <form action={codeAction} className="access-form auth-credentials">
        {emailField}
        <p className="auth-hint">{labels.signupCodeHint}</p>
        <button className="button auth-submit" type="submit">{labels.createWithCode}</button>
      </form>
    );
  }
  return (
    <>
      <form action={passwordAction} className="access-form auth-credentials">
        {emailField}
        <label htmlFor="access-password">{labels.password}</label>
        <div className="auth-password">
          <input
            id="access-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
          />
          <button
            type="button"
            className="auth-password-toggle"
            aria-pressed={showPassword}
            aria-controls="access-password"
            onClick={() => setShowPassword((value) => !value)}
          >
            {showPassword ? labels.hidePassword : labels.showPassword}
          </button>
        </div>
        <button className="button auth-submit" type="submit">{labels.signIn}</button>
        <p className="auth-forgot">
          <Link href={forgotHref}>{labels.forgotPassword}</Link>
        </p>
      </form>
      <div className="auth-divider" role="separator"><span>{labels.orDivider}</span></div>
      <form action={codeAction} className="auth-code">
        <input type="hidden" name="email" value={email} />
        <p className="auth-hint">{labels.codeHint}</p>
        <button className="quiet-button auth-code-button" type="submit">{labels.sendCodeToEmail}</button>
      </form>
    </>
  );
}
