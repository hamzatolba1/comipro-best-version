"use client";

import { useAuth } from "@/components/auth-provider";
import { WorkspaceSwitch } from "@/components/auth/workspace-switch";
import { BrandLogo } from "@/components/brand-logo";
import { useLanguage } from "@/i18n/language-context";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import { workflowNames } from "@/lib/recruitment/membership";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import {
  ArrowUpRight,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import React from "react";

const navigation = {
  en: [
    "Home",
    "Services",
    "Members",
    workflowNames.en.careers,
    "Solutions",
    "Countries",
    "Process",
    "Support",
  ],
  fr: [
    "Accueil",
    "Services",
    "Membres",
    workflowNames.fr.careers,
    "Solutions",
    "Pays",
    "Processus",
    "Assistance",
  ],
  ar: [
    "الرئيسية",
    "الخدمات",
    "الأعضاء",
    workflowNames.ar.careers,
    "الحلول",
    "البلدان",
    "الخطوات",
    "الدعم",
  ],
};
const destinations = [
  "/",
  "/services",
  "/recruitment",
  "/recrutement",
  "/solutions",
  "/countries",
  "/how-it-works",
  "/support",
];
const accountText = {
  en: {
    login: "Login",
    signup: "Sign up",
    dashboard: "Dashboard",
    language: "Language",
    theme: "Toggle theme",
    home: "Comipro home",
    navigation: "Main navigation",
    mobileNavigation: "Mobile navigation",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    languageNames: { en: "English", fr: "French", ar: "Arabic" },
  },
  fr: {
    login: "Connexion",
    signup: "Créer un compte",
    dashboard: "Mon espace",
    language: "Langue",
    theme: "Changer de thème",
    home: "Accueil Comipro",
    navigation: "Navigation principale",
    mobileNavigation: "Navigation mobile",
    menuOpen: "Ouvrir le menu",
    menuClose: "Fermer le menu",
    languageNames: { en: "Anglais", fr: "Français", ar: "Arabe" },
  },
  ar: {
    login: "الدخول",
    signup: "إنشاء حساب",
    dashboard: "حسابي",
    language: "اللغة",
    theme: "تغيير المظهر",
    home: "الصفحة الرئيسية لـ Comipro",
    navigation: "التنقل الرئيسي",
    mobileNavigation: "قائمة التنقل للجوال",
    menuOpen: "فتح القائمة",
    menuClose: "إغلاق القائمة",
    languageNames: { en: "الإنجليزية", fr: "الفرنسية", ar: "العربية" },
  },
};

export function Header() {
  const pathname = usePathname();
  const { user, loading, canRecruitment } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const reducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = React.useState(false);
  const [menu, setMenu] = React.useState({ path: pathname, open: false });
  const menuButton = React.useRef<HTMLButtonElement>(null);
  const mobileMenu = React.useRef<HTMLDivElement>(null);
  const open = menu.path === pathname && menu.open;
  const hidden =
    pathname.startsWith("/recruitment") ||
    (pathname.startsWith("/admin") && pathname !== "/admin/login");
  const visibleMenu = open && !hidden;
  const copy = accountText[language];
  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  const setOpen = (value: boolean) => setMenu({ path: pathname, open: value });
  useMotionValueEvent(scrollY, "change", (value) => setScrolled(value > 24));

  React.useEffect(() => {
    if (!visibleMenu) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileMenu.current?.querySelector<HTMLElement>("a")?.focus();
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu({ path: pathname, open: false });
        menuButton.current?.focus();
      }
      if (event.key === "Tab") {
        const controls = mobileMenu.current?.querySelectorAll<HTMLElement>(
          "a, button:not([disabled])",
        );
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    const breakpoint = window.matchMedia("(min-width: 1280px)");
    const closeDesktop = () => {
      if (breakpoint.matches) setMenu({ path: pathname, open: false });
    };
    document.addEventListener("keydown", keyboard);
    breakpoint.addEventListener("change", closeDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keyboard);
      breakpoint.removeEventListener("change", closeDesktop);
    };
  }, [visibleMenu, pathname]);

  if (hidden) return null;

  const LanguageControls = (
    <div className="header-languages" aria-label={copy.language}>
      {(["fr", "en", "ar"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-pressed={language === lang}
          aria-label={copy.languageNames[lang]}
          onClick={() => setLanguage(lang)}
          className={cn("header-language", language === lang && "is-selected")}
        >
          {lang === "ar" ? "عربي" : lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
  const ThemeControl = (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="header-icon"
      aria-label={copy.theme}
      title={copy.theme}
    >
      {hydrated && resolvedTheme === "dark" ? (
        <Sun size={17} />
      ) : (
        <Moon size={17} />
      )}
    </button>
  );
  const AccountControls =
    user && !loading ? (
        canRecruitment ? (
        <WorkspaceSwitch className="header-primary" />
      ) : (
        <Link href="/dashboard" className="header-primary">
          <LayoutDashboard size={16} />
          {copy.dashboard}
        </Link>
      )
    ) : !loading ? (
      <>
        <Link href="/login" className="header-login">
          <LogIn size={16} />
          {copy.login}
        </Link>
        <Link href="/signup" className="header-primary">
          <UserPlus size={16} />
          {copy.signup}
        </Link>
      </>
    ) : (
      <span className="header-auth-loading" aria-hidden="true" />
    );

  return (
    <header className={cn("site-header", scrolled && "is-scrolled")}>
      <div className="site-header-inner">
        <Link href="/" className="header-brand" aria-label={copy.home}>
          <BrandLogo compact />
        </Link>
        <LayoutGroup id="comipro-navigation">
          <nav className="header-navigation" aria-label={copy.navigation}>
            {destinations.map((href, index) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn("header-nav-link", isActive(href) && "is-active")}
              >
                {navigation[language][index]}
                {isActive(href) && (
                  <motion.span
                    layoutId="active-route"
                    className="header-active-line"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 35 }
                    }
                  />
                )}
              </Link>
            ))}
          </nav>
        </LayoutGroup>
        <div className="header-desktop-actions">
          {LanguageControls}
          {ThemeControl}
          <span className="header-divider" />
          {AccountControls}
        </div>
        <div className="header-mobile-actions">
          {ThemeControl}
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(!open)}
            className="header-icon"
            aria-label={open ? copy.menuClose : copy.menuOpen}
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {visibleMenu && (
          <motion.div
            ref={mobileMenu}
            id="mobile-navigation"
            className="header-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={copy.mobileNavigation}
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
          >
            <div className="header-mobile-heading">
              {LanguageControls}
              <button
                className="header-icon"
                onClick={() => {
                  setOpen(false);
                  menuButton.current?.focus();
                }}
                title={copy.menuClose}
                aria-label={copy.menuClose}
              >
                <X size={18} />
              </button>
            </div>
            <nav aria-label={copy.mobileNavigation} className="grid">
              {destinations.map((href, index) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={cn(
                    "header-mobile-link",
                    isActive(href) && "is-active",
                  )}
                >
                  <span>{navigation[language][index]}</span>
                  <ArrowUpRight size={17} />
                </Link>
              ))}
            </nav>
            <div
              className="header-mobile-account"
              onClick={() => setOpen(false)}
            >
              {AccountControls}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
