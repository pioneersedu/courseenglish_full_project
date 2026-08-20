"use client";

import { useCallback, useEffect, useState } from "react";

import { getStoredAuthToken, getStoredAuthUser } from "@/lib/auth";
import {
  calculateAgeFromBirthDate,
  extractAccAgeFromStudent,
  mapAgeToAccAge,
  readActiveStashedCounselorBookingStudent,
  readStashedCounselorBookingStudent,
  stashCounselorBookingStudent,
} from "@/lib/counselor-booking-context";
import {
  extractAgentStudentAccAge,
  readActiveStashedAgentBookingStudent,
  readStashedAgentBookingStudent,
  stashAgentBookingStudent,
} from "@/lib/agent-booking-context";
import { fetchCounselorJson } from "@/lib/counselor-api";
import { fetchAgentJson } from "@/lib/agent-api";

function isCounsellorUser(user) {
  if (!user) return false;
  if (user.role === "counsellor") return true;
  return Array.isArray(user.roles) && user.roles.includes("counsellor");
}

function isAgentUser(user) {
  if (!user) return false;
  if (user.role === "lg_agent") return true;
  return Array.isArray(user.roles) && user.roles.includes("lg_agent");
}

function extractStudentAccAge(response) {
  const student = response?.data?.student ?? response?.data ?? null;
  return extractAccAgeFromStudent(student);
}

function resolveInitialAccAge(initialAccAge, studentUserId, agentStudentId, bookingStudent) {
  if (initialAccAge != null && !Number.isNaN(Number(initialAccAge))) {
    return Number(initialAccAge);
  }

  const fromBookingStudent = extractAccAgeFromStudent(bookingStudent);
  if (fromBookingStudent != null) {
    return fromBookingStudent;
  }

  const stashedAgent = readStashedAgentBookingStudent(agentStudentId, studentUserId);
  if (stashedAgent?.acc_age != null) {
    return stashedAgent.acc_age;
  }

  if (stashedAgent?.birth_date) {
    const derived = mapAgeToAccAge(calculateAgeFromBirthDate(stashedAgent.birth_date));
    if (derived != null) {
      return derived;
    }
  }

  const stashed = readStashedCounselorBookingStudent(studentUserId);
  if (stashed?.acc_age != null) {
    return stashed.acc_age;
  }

  if (stashed?.birth_date) {
    const derived = mapAgeToAccAge(calculateAgeFromBirthDate(stashed.birth_date));
    if (derived != null) {
      return derived;
    }
  }

  const activeCounselor = readActiveStashedCounselorBookingStudent();
  if (activeCounselor?.acc_age != null) {
    return activeCounselor.acc_age;
  }
  if (activeCounselor?.birth_date) {
    const derived = mapAgeToAccAge(calculateAgeFromBirthDate(activeCounselor.birth_date));
    if (derived != null) {
      return derived;
    }
  }

  const activeAgent = readActiveStashedAgentBookingStudent();
  if (activeAgent?.acc_age != null) {
    return activeAgent.acc_age;
  }
  if (activeAgent?.birth_date) {
    const derived = mapAgeToAccAge(calculateAgeFromBirthDate(activeAgent.birth_date));
    if (derived != null) {
      return derived;
    }
  }

  return null;
}

export function useInstituteBookingAge(
  initialAccAge,
  studentUserId,
  bookingStudent = null,
  agentStudentId = null,
) {
  const resolvedStudentUserId =
    studentUserId
    ?? readActiveStashedCounselorBookingStudent()?.student_user_id
    ?? readActiveStashedAgentBookingStudent()?.student_user_id
    ?? null;
  const resolvedAgentStudentId =
    agentStudentId
    ?? readActiveStashedAgentBookingStudent()?.agent_student_id
    ?? null;

  const [authUser, setAuthUser] = useState(null);
  const [accAge, setAccAge] = useState(() =>
    resolveInitialAccAge(initialAccAge, resolvedStudentUserId, resolvedAgentStudentId, bookingStudent),
  );
  const [ageLoading, setAgeLoading] = useState(false);
  const [counselorAgeResolved, setCounselorAgeResolved] = useState(() => {
    if (initialAccAge != null && !Number.isNaN(Number(initialAccAge))) return true;
    if (!resolvedStudentUserId && !resolvedAgentStudentId) return true;
    return resolveInitialAccAge(initialAccAge, resolvedStudentUserId, resolvedAgentStudentId, bookingStudent) != null;
  });

  const isCounselorStudentBooking = Boolean(
    resolvedStudentUserId && isCounsellorUser(authUser),
  );
  const isAgentStudentBooking = Boolean(
    resolvedAgentStudentId && isAgentUser(authUser),
  );

  useEffect(() => {
    const syncAuth = () => setAuthUser(getStoredAuthUser());
    syncAuth();
    window.addEventListener("auth-update", syncAuth);
    return () => window.removeEventListener("auth-update", syncAuth);
  }, []);

  useEffect(() => {
    if (initialAccAge != null && !Number.isNaN(Number(initialAccAge))) {
      setAccAge(Number(initialAccAge));
      setCounselorAgeResolved(true);
    }
  }, [initialAccAge]);

  useEffect(() => {
    if (!bookingStudent) return;

    const derived = extractAccAgeFromStudent(bookingStudent);
    if (derived != null) {
      setAccAge(derived);
      setCounselorAgeResolved(true);
      if (isAgentUser(authUser)) {
        stashAgentBookingStudent(bookingStudent);
      } else {
        stashCounselorBookingStudent(bookingStudent);
      }
    }
  }, [bookingStudent, authUser]);

  useEffect(() => {
    if (initialAccAge != null && !Number.isNaN(Number(initialAccAge))) {
      return undefined;
    }

    if (!resolvedStudentUserId && !resolvedAgentStudentId) {
      setCounselorAgeResolved(true);
      return undefined;
    }

    if (extractAccAgeFromStudent(bookingStudent) != null) {
      return undefined;
    }

    const stashedAgent = readStashedAgentBookingStudent(resolvedAgentStudentId, resolvedStudentUserId);
    const stashedAgentAge =
      stashedAgent?.acc_age ??
      (stashedAgent?.birth_date
        ? mapAgeToAccAge(calculateAgeFromBirthDate(stashedAgent.birth_date))
        : null);

    if (stashedAgentAge != null) {
      setAccAge(stashedAgentAge);
      setCounselorAgeResolved(true);
      return undefined;
    }

    const stashed = readStashedCounselorBookingStudent(resolvedStudentUserId);
    const stashedAge =
      stashed?.acc_age ??
      (stashed?.birth_date
        ? mapAgeToAccAge(calculateAgeFromBirthDate(stashed.birth_date))
        : null);

    if (stashedAge != null) {
      setAccAge(stashedAge);
      setCounselorAgeResolved(true);
      return undefined;
    }

    let active = true;
    let retryTimer;

    const resolveAge = (attempt = 0) => {
      const token = getStoredAuthToken();
      if (!token) {
        if (attempt < 10) {
          retryTimer = window.setTimeout(() => resolveAge(attempt + 1), 200);
          return;
        }

        if (active) {
          setCounselorAgeResolved(true);
        }
        return;
      }

      setAgeLoading(true);
      setCounselorAgeResolved(false);

      const currentUser = getStoredAuthUser();
      const agentFetch = resolvedAgentStudentId && isAgentUser(currentUser)
        ? fetchAgentJson(`/agent/students/${resolvedAgentStudentId}`)
            .then((response) => {
              if (!active) return;
              const derived = extractAgentStudentAccAge(response);
              if (derived != null) {
                setAccAge(derived);
                const student = response?.data?.student ?? response?.data ?? null;
                if (student) {
                  stashAgentBookingStudent(student);
                }
              }
            })
        : resolvedStudentUserId && isAgentUser(currentUser) && !resolvedAgentStudentId
          ? fetchAgentJson(`/agent/students/${resolvedStudentUserId}?scope=referrals`)
              .then((response) => {
                if (!active) return;
                const derived = extractAgentStudentAccAge(response);
                if (derived != null) {
                  setAccAge(derived);
                  const student = response?.data?.student ?? response?.data ?? null;
                  if (student) {
                    stashAgentBookingStudent(student);
                  }
                }
              })
          : Promise.resolve();

      const counsellorFetch = resolvedStudentUserId && isCounsellorUser(currentUser)
        ? fetchCounselorJson(`/counselor/students/${resolvedStudentUserId}`)
            .then((response) => {
              if (!active) return;
              const derived = extractStudentAccAge(response);
              if (derived != null) {
                setAccAge(derived);
                const student = response?.data?.student ?? response?.data ?? null;
                if (student) {
                  stashCounselorBookingStudent(student);
                }
              }
            })
        : Promise.resolve();

      Promise.all([agentFetch, counsellorFetch])
        .catch(() => {})
        .finally(() => {
          if (!active) return;
          setAgeLoading(false);
          setCounselorAgeResolved(true);
        });
    };

    resolveAge();

    return () => {
      active = false;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [initialAccAge, resolvedStudentUserId, resolvedAgentStudentId, bookingStudent]);

  const requiresAgePrompt = useCallback(() => {
    if (accAge) return false;
    if ((resolvedStudentUserId || resolvedAgentStudentId) && (!counselorAgeResolved || ageLoading)) return false;
    return true;
  }, [accAge, resolvedStudentUserId, resolvedAgentStudentId, counselorAgeResolved, ageLoading]);

  const ageLocked = Boolean((isCounselorStudentBooking || isAgentStudentBooking) && accAge);

  return {
    accAge,
    setAccAge,
    ageLoading,
    isCounselorStudentBooking,
    isAgentStudentBooking,
    ageLocked,
    requiresAgePrompt,
  };
}
