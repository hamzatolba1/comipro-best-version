"use client";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Network, ShieldCheck } from "lucide-react";
import { registrationSchema } from "@/lib/recruitment/domain";
import { membershipSnapshotSchema, membershipText, membershipView, ownMembershipSchema, type MembershipSnapshot } from "@/lib/recruitment/membership";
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
  recoverOnly = false,
  existingEmail,
  initialMembership,
}: {
  register?: boolean;
  recoverOnly?: boolean;
  existingEmail?: string;
  initialMembership?: MembershipSnapshot;
}) {
  const { language, t } = useRecruitmentLanguage();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const recover = recoverOnly;
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");
  const [phone, setPhone] = React.useState("+212");
  const [snapshot, setSnapshot] = React.useState<MembershipSnapshot | null>(initialMembership ?? null);
  const [checking, setChecking] = React.useState(register);
  const [receipt, setReceipt] = React.useState(false);
  const sequence = React.useRef(0);
  const submitting = React.useRef(false);
  const text = membershipText[language];
  const view = membershipView(snapshot, checking);
  const accountEmail = register ? snapshot?.authenticated ? snapshot.email ?? undefined : undefined : existingEmail;
  const refreshMembership = React.useCallback(async (signal?: AbortSignal) => {
    if (submitting.current) return;
    const version = ++sequence.current;
    try {
      const response = await fetch("/api/recruitment/membership", { cache: "no-store", signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(15000)]) });
      const data = membershipSnapshotSchema.parse(await response.json());
      if (signal?.aborted || version !== sequence.current) return;
      setSnapshot(data);
      if (data.authenticated) setReceipt(false);
    } catch {
      if (!signal?.aborted && version === sequence.current) setSnapshot({ authenticated: false, email: null, membership: null, error: "unavailable" });
    } finally { if (!signal?.aborted && version === sequence.current) setChecking(false); }
  }, []);
  React.useEffect(() => {
    if (!register) return;
    const controller = new AbortController();
    const reload = () => { if (document.visibilityState === "visible") void refreshMembership(controller.signal); };
    const bootstrap = setTimeout(reload, 0);
    const timer = setInterval(reload, 30000);
    window.addEventListener("focus", reload);
    window.addEventListener("online", reload);
    return () => { controller.abort(); clearTimeout(bootstrap); clearInterval(timer); window.removeEventListener("focus", reload); window.removeEventListener("online", reload); };
  }, [register, existingEmail, refreshMembership]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    if (register && (checking || view !== "none" || receipt)) { setBusy(false); return; }
    submitting.current = true;
    sequence.current++;
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      const payload = register
        ? (accountEmail
            ? registrationSchema.omit({ password: true })
            : registrationSchema
          ).parse({
            ...values,
            email: accountEmail ?? values.email,
            phone,
            language,
          })
        : recover
          ? { email: values.identifier }
          : { identifier: values.identifier, password: values.password };
      const result = await recruitmentRequest("auth", "POST", {
        action: register ? "register" : recover ? "recover" : "login",
        payload,
      });
      if (register) {
        if (result.verifyOrLogin) setNotice("verifyOrLogin");
        else {
          const membership = ownMembershipSchema.parse(result.membership);
          if (result.authenticated) setSnapshot({ authenticated: true, email: accountEmail ?? String(values.email), membership, error: null });
          else setReceipt(true);
          router.refresh();
        }
      }
      else if (recover) setNotice("recoverySent");
      else {
        router.push("/recruitment/dashboard");
        router.refresh();
      }
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError" ? e.message : "invalid",
      );
      if (register && e instanceof Error && e.message === "expired") {
        submitting.current = false;
        setChecking(true);
        await refreshMembership();
      }
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }
  return (
    <section className="mx-auto max-w-lg space-y-6 py-4">
      <Network size={36} className="text-corporate-green" />
      <h1 className="text-3xl font-bold">
        {register ? text.title : recover ? t.recovery : t.members}
      </h1>
      <p className="text-sm leading-7 text-muted-foreground">
        {recover ? t.recoveryDescription : register ? text.purpose : t.independent}
      </p>
      {register && view === "loading" ? <p role="status">{text.loading}</p> : register && (view === "unavailable" || view === "blocked") ? (
        <div className="space-y-4"><p role="alert">{text[view]}</p><div className="flex flex-wrap gap-3"><button className="r-secondary" type="button" onClick={() => { setChecking(true); void refreshMembership(); }}>{text.retry}</button><Link className="r-secondary" href="/contact">{text.contact}</Link></div></div>
      ) : register && view !== "none" ? (
        <div className="space-y-4"><p role="status">{text[view]}</p><div className="flex flex-wrap gap-3"><Link className="r-secondary" href={view === "active" ? "/recruitment/dashboard" : "/contact"}>{view === "active" ? t.members : text.contact}</Link><button type="button" className="r-secondary" onClick={() => { setChecking(true); void refreshMembership(); }}>{text.retry}</button></div></div>
      ) : register && (receipt || notice === "verifyOrLogin") ? (
        <div className="space-y-4"><p role="status">{receipt ? text.pending : text.verifyOrLogin}</p>{receipt && <p className="text-sm text-muted-foreground">{text.verification}</p>}<Link className="r-secondary" href="/recruitment/login">{t.login}</Link></div>
      ) : notice ? (
        <div className="space-y-5">
          <RAlert code={notice} success />
          <Link className="r-secondary" href={recover ? "/recruitment/login" : "/recruitment/dashboard"}>
            {recover ? t.login : t.members}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {register && <p className="text-sm leading-relaxed text-muted-foreground">{text.none}</p>}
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
                  key={accountEmail ?? "new-membership-email"}
                  defaultValue={accountEmail}
                  readOnly={!!accountEmail}
                  autoComplete="email"
                  dir="ltr"
                />
              </RField>
              <p id="membership-number-help" className="text-xs leading-relaxed text-muted-foreground">{text.number}</p>
              <RField label={`${t.membership_number} · ${text.optional}`}>
                <input
                  name="membership_number"
                  aria-describedby="membership-number-help"
                  className="r-input"
                  maxLength={40}
                  placeholder={text.optional}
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
          {!recover && !accountEmail && (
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
          {!register && !recoverOnly && (
            <Link className="block text-sm font-semibold text-corporate-green underline" href="/recruitment/forgot-password">
              {t.forgotten}
            </Link>
          )}
        </form>
      )}
      <div className="flex items-center gap-2 border-t border-border pt-5 text-sm text-muted-foreground">
        <ShieldCheck size={18} />
        {t.independent}
      </div>
      <Link
        className="text-sm underline"
        href={recoverOnly ? "/recruitment/login" : register && snapshot?.authenticated ? "/dashboard" : register ? "/recruitment/login" : "/recruitment/register"}
      >
        {recoverOnly ? t.login : register && snapshot?.authenticated ? { en: "My account", fr: "Mon compte", ar: "حسابي الحالي" }[language] : register ? t.existing : t.register}
      </Link>
    </section>
  );
}
