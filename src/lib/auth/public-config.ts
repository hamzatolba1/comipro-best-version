export function containsPrivilegedKey(key: string | undefined) {
  if (!key) return false;
  if (key.startsWith("sb_secret_")) return true;
  try {
    const encoded = key.split(".")[1];
    if (!encoded) return false;
    return (
      JSON.parse(atob(encoded.replaceAll("-", "+").replaceAll("_", "/")))
        .role === "service_role"
    );
  } catch {
    return false;
  }
}
export function publicAuthConfigured(
  url: string | undefined,
  key: string | undefined,
) {
  if (
    !url ||
    !key ||
    containsPrivilegedKey(key) ||
    /placeholder/i.test(url) ||
    /placeholder/i.test(key)
  )
    return false;
  try {
    const parsed = new URL(url);
    return (
      ["https:", "http:"].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export type AuthFailure =
  | "configuration"
  | "credentials"
  | "network"
  | "limited"
  | "unconfirmed"
  | "unknown";
export function authFailure(error: unknown, configured = true): AuthFailure {
  if (!configured) return "configuration";
  const detail = error as {
    code?: string;
    status?: number;
    name?: string;
  } | null;
  if (detail?.code === "invalid_credentials") return "credentials";
  if (detail?.code === "email_not_confirmed") return "unconfirmed";
  if (detail?.status === 429) return "limited";
  if (
    error instanceof TypeError ||
    detail?.name === "AuthRetryableFetchError" ||
    detail?.status === 0
  )
    return "network";
  return "unknown";
}

export const authErrors = {
  en: {
    configuration:
      "Sign-in is not configured for this website yet. Please contact support.",
    credentials:
      "Incorrect email or password. Please try again or reset your password.",
    network: "Unable to connect. Check your connection and try again.",
    limited: "Too many attempts. Please wait before trying again.",
    unconfirmed: "Confirm your email address before signing in.",
    unknown: "Sign-in could not be completed. Please try again.",
  },
  fr: {
    configuration:
      "La connexion n'est pas encore configuree pour ce site. Contactez l'assistance.",
    credentials:
      "Email ou mot de passe incorrect. Reessayez ou reinitialisez votre mot de passe.",
    network:
      "Connexion impossible. Verifiez votre connexion internet puis reessayez.",
    limited: "Trop de tentatives. Patientez avant de reessayer.",
    unconfirmed: "Confirmez votre adresse email avant de vous connecter.",
    unknown: "Impossible de vous connecter. Veuillez reessayer.",
  },
  ar: {
    configuration:
      "تسجيل الدخول غير مهيأ لهذا الموقع بعد. يرجى التواصل مع الدعم.",
    credentials:
      "البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول مجددًا أو أعد تعيين كلمة المرور.",
    network: "تعذر الاتصال. تحقق من اتصالك بالإنترنت وحاول مجددًا.",
    limited: "محاولات كثيرة. يرجى الانتظار قبل المحاولة مجددًا.",
    unconfirmed: "يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.",
    unknown: "تعذر تسجيل الدخول. يرجى المحاولة مجددًا.",
  },
} as const;
