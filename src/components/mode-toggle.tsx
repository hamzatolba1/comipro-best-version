"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useHydrated } from "@/lib/use-hydrated";

export function ModeToggle() {
    const { setTheme, resolvedTheme } = useTheme();
    const mounted = useHydrated();

    const isDark = resolvedTheme === "dark";

    const toggle = () => setTheme(isDark ? "light" : "dark");

    if (!mounted) {
        return (
            <div className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm" />
        );
    }

    return (
        <motion.button
            onClick={toggle}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/5 dark:border-white/10 shadow-sm overflow-hidden"
            style={{
                background: isDark
                    ? "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
                    : "linear-gradient(135deg, #fff9c4 0%, #ffe082 100%)",
            }}
            animate={{
                background: isDark
                    ? ["linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"]
                    : ["linear-gradient(135deg, #fff9c4 0%, #ffe082 100%)"],
                boxShadow: isDark
                    ? "0 0 12px rgba(147, 167, 255, 0.3)"
                    : "0 0 12px rgba(255, 200, 50, 0.5)",
            }}
            transition={{ duration: 0.4 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            aria-label="Toggle theme"
        >
            <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                    <motion.div
                        key="moon"
                        initial={{ rotate: -90, scale: 0, opacity: 0 }}
                        animate={{ rotate: 0, scale: 1, opacity: 1 }}
                        exit={{ rotate: 90, scale: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: "easeInOut" }}
                    >
                        <Moon className="h-[1.15rem] w-[1.15rem] text-indigo-200" />
                    </motion.div>
                ) : (
                    <motion.div
                        key="sun"
                        initial={{ rotate: 90, scale: 0, opacity: 0 }}
                        animate={{ rotate: 0, scale: 1, opacity: 1 }}
                        exit={{ rotate: -90, scale: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: "easeInOut" }}
                    >
                        <Sun className="h-[1.15rem] w-[1.15rem] text-amber-600" />
                    </motion.div>
                )}
            </AnimatePresence>
            <span className="sr-only">Toggle theme</span>
        </motion.button>
    );
}

