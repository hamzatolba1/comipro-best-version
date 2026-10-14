"use client";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Network, ShieldCheck } from "lucide-react";
import { registrationSchema } from "@/lib/recruitment/domain";
import {
  RAlert,
  RButton,
  RField,
  PhoneField,
  recruitmentRequest,
  useRecruitmentLanguage,
} from "./shared";
export function MemberAuth({
  register = false,
  existingEmail,
}: {
  register?: boolean;
  existingEmail?: string;
}) {
  const { language, t } = useRecruitmentLanguage();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [recover, setRecover] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");
  const [phone, setPhone] = React.useState("+212");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      const payload = register
        ? (existingEmail
            ? registrationSchema.omit({ password: true })
            : registrationSchema
          ).parse({
            ...values,
            email: existingEmail ?? values.email,
            phone,
            language,
          })
        : recover
          ? { email: values.identifier }
          : { identifier: values.identifier, password: values.password };
      await recruitmentRequest("auth", "POST", {
        action: register ? "register" : recover ? "recover" : "login",
        payload,
      });
      if (register) setNotice("registered");
      else if (recover) setNotice("recoverySent");
      else {
        router.push("/recruitment/dashboard");
        router.refresh();
      }
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError" ? e.message : "invalid",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-lg space-y-6 py-4">
      <Network size={36} className="text-corporate-green" />
      <h1 className="text-3xl font-bold">
        {register ? t.register : recover ? t.recovery : t.members}
      </h1>
      <p className="text-sm leading-7 text-muted-foreground">
        {register ? t.pendingNotice : t.independent}
      </p>
      {notice ? (
        <div className="space-y-5">
          <RAlert code={notice} success />
          <Link className="r-secondary" href="/recruitment/dashboard">
            {t.members}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {register ? (
            <>
              <RField label={t.full_name}>
                <input
                  name="full_name"
                  className="r-input"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                />
              </RField>
              <RField label={t.username}>
                <input
                  name="username"
                  className="r-input"
                  required
                  pattern="[a-zA-Z][a-zA-Z0-9_]{2,29}"
                  autoComplete="username"
                  dir="ltr"
                />
              </RField>
              <div className="grid gap-5 sm:grid-cols-2">
                <RField label={t.city}>
                  <input
                    name="city"
                    className="r-input"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </RField>
                <PhoneField value={phone} onChange={setPhone} />
              </div>
              <RField label={t.email}>
                <input
                  name="email"
                  className="r-input"
                  type="email"
                  required
                  defaultValue={existingEmail}
                  readOnly={!!existingEmail}
                  autoComplete="email"
                  dir="ltr"
                />
              </RField>
              <RField label={t.membership_number}>
                <input
                  name="membership_number"
                  className="r-input"
                  required
                  pattern="[a-zA-Z0-9-]{3,40}"
                  dir="ltr"
                />
              </RField>
            </>
          ) : (
            <RField label={recover ? t.email : `${t.username} / ${t.email}`}>
              <input
                name="identifier"
                className="r-input"
                type={recover ? "email" : "text"}
                required
                autoComplete="username"
                dir="ltr"
              />
            </RField>
          )}
          {!recover && !existingEmail && (
            <RField
              label={`${t.password}${register ? ` · ${t.passwordHelp}` : ""}`}
            >
              <input
                name="password"
                className="r-input"
                type="password"
                required
                minLength={register ? 12 : 1}
                maxLength={128}
                autoComplete={register ? "new-password" : "current-password"}
              />
            </RField>
          )}
          <RAlert code={error} />
          <RButton type="submit" busy={busy}>
            {register ? t.register : recover ? t.recovery : t.login}
          </RButton>
          {!register && (
            <button
              type="button"
              className="text-sm underline"
              onClick={() => {
                setRecover(!recover);
                setError("");
              }}
            >
              {recover ? t.back : t.forgotten}
            </button>
          )}
        </form>
      )}
      <div className="flex items-center gap-2 border-t border-border pt-5 text-sm text-muted-foreground">
        <ShieldCheck size={18} />
        {t.independent}
      </div>
      <Link
        className="text-sm underline"
        href={register ? "/recruitment/login" : "/recruitment/register"}
      >
        {register ? t.existing : t.register}
      </Link>
    </section>
  );
}
