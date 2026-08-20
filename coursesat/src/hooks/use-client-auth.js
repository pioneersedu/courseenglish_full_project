"use client";

import { useEffect, useState } from "react";
import { getStoredAuthToken, getStoredAuthUser } from "@/lib/auth";

export function useClientAuth() {
  const [auth, setAuth] = useState({
    ready: false,
    isAuthenticated: false,
    role: "",
  });

  useEffect(() => {
    setAuth({
      ready: true,
      isAuthenticated: Boolean(getStoredAuthToken()),
      role: getStoredAuthUser()?.role || "",
    });
  }, []);

  return auth;
}
