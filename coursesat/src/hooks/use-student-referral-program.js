"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import { useApi } from "@/lib/api";

const StudentReferralProgramContext = createContext(null);

export function StudentReferralProgramProvider({ children }) {
  const { data, loading, error, refetch } = useApi("/courseenglish/student/referrals");

  const referrals = data?.data || {};
  const joined = referrals.joined === true;
  const programActive = referrals.program_active !== false;

  const refresh = useCallback(() => refetch(), [refetch]);

  const value = useMemo(
    () => ({
      referrals,
      joined,
      programActive,
      loading,
      error,
      refresh,
    }),
    [referrals, joined, programActive, loading, error, refresh],
  );

  return (
    <StudentReferralProgramContext.Provider value={value}>
      {children}
    </StudentReferralProgramContext.Provider>
  );
}

export function useStudentReferralProgram() {
  const context = useContext(StudentReferralProgramContext);
  if (!context) {
    throw new Error("useStudentReferralProgram must be used within StudentReferralProgramProvider");
  }
  return context;
}
