"use client";
import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  RAlert,
  RButton,
  RField,
  recruitmentRequest,
  useRecruitmentLanguage,
} from "./shared";
export function MemberPasswordReset() {
  const { t, language } = useRecruitmentLanguage();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const params = useSearchParams();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      if (form.get("password") !== form.get("confirm"))
        throw new Error("invalid");
      await recruitmentRequest("auth", "POST", {
        action: "change_password",
        payload: { password: form.get("password") },
      });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">{t.password}</h1>
      {done ? (
        <>
          <RAlert code="success" success />
          <Link className="r-button" href="/recruitment/login">
            {t.login}
          </Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <RField label={`${t.password} · ${t.passwordHelp}`}>
            <input
              className="r-input"
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </RField>
          <RField
            label={
              language === "ar"
                ? "تأكيد كلمة المرور"
                : "Confirmer le mot de passe"
            }
          >
            <input
              className="r-input"
              name="confirm"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </RField>
          <RAlert code={error || (params.has("error") ? "expired" : "")} />
          <RButton busy={busy} type="submit">
            {t.save}
          </RButton>
          <Link className="block text-sm underline" href="/recruitment/login">
            {t.recovery}
          </Link>
        </form>
      )}
    </section>
  );
}
