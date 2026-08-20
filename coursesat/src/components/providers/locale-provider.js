"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  getLocaleMessages,
  getLocaleValue,
  isRtlLanguage,
  resolveLanguage,
} from "@/lib/locale";

const LocaleContext = createContext(null);

function readLocaleCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)locale=([^;]+)/);
  return match?.[1] ? resolveLanguage(match[1]) : null;
}

export function LocaleProvider({
  children,
  initialLanguage = "ar",
  locked = false,
}) {
  const [language, setLanguage] = useState(resolveLanguage(initialLanguage));

  const messages = useMemo(() => getLocaleMessages(language), [language]);
  const direction = isRtlLanguage(language) ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;

    if (!locked) return undefined;

    return () => {
      const restored = readLocaleCookie() || "ar";
      document.documentElement.lang = restored;
      document.documentElement.dir = isRtlLanguage(restored) ? "rtl" : "ltr";
    };
  }, [direction, language, locked]);

  const handleSetLanguage = (lang) => {
    if (locked) return;
    const resolved = resolveLanguage(lang);
    setLanguage(resolved);
    if (typeof window !== "undefined") {
      document.cookie = `locale=${resolved}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  const value = useMemo(
    () => ({
      direction,
      language,
      locked,
      messages,
      setLanguage: handleSetLanguage,
      t: (path, fallback = "") => getLocaleValue(messages, path, fallback),
    }),
    [direction, language, locked, messages]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }

  return context;
}
