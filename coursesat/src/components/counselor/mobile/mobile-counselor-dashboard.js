"use client";

import Link from "next/link";

import { useCounselorDashboard } from "@/hooks/use-counselor-dashboard";

function Metric({ title, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
      <p className="text-[10px] font-normal uppercase tracking-[0.16em] text-slate-500">{title}</p>
      <p className="pt-2 text-2xl font-normal text-slate-900">{value ?? "—"}</p>
      {hint ? <p className="text-xs text-emerald-600">{hint}</p> : null}
    </div>
  );
}

export default function MobileCounselorDashboard() {
  const {
    direction,
    isRtl,
    loc,
    user,
    counselor,
    students,
    firstName,
    stats,
    overviewError,
    studentsLoading,
  } = useCounselorDashboard();

  const align = isRtl ? "text-right" : "text-left";

  return (
    <div className="space-y-3.5" dir={direction}>
      <section className={`rounded-xl border border-slate-200 bg-white px-4 py-3 ${align}`}>
        <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-slate-600">
          {loc("eyebrow", "Counselor dashboard")}
        </p>
        <h1 className="mt-1 text-xl font-normal text-slate-900">
          {loc("title", "Welcome back, {name}").replace("{name}", firstName)}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {loc("subtitle", "Manage students and bookings from one workspace.")}
        </p>
        <div className="mt-2.5 flex flex-col gap-1.5 sm:flex-row">
          <Link
            href="/counselor/students"
            className="rounded-full bg-[#1277BE] px-3 py-2 text-center text-xs font-medium text-white shadow-sm"
          >
            {loc("add_student", "Add student")}
          </Link>
          <Link
            href="/language-institutes"
            className="rounded-full border border-slate-300 bg-white px-3 py-2 text-center text-xs font-medium text-slate-800"
          >
            {loc("new_booking", "New booking")}
          </Link>
        </div>
        {overviewError ? (
          <p className="mt-3 text-sm text-red-600">{loc("error", "Failed to load dashboard data.")}</p>
        ) : null}
      </section>

      <section className="grid grid-cols-2 gap-2">
        {stats.map((stat) => (
          <Metric key={stat.title} title={stat.title} value={stat.value} hint={stat.hint} />
        ))}
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className={align}>
            <p className="text-[10px] font-normal uppercase tracking-[0.18em] text-slate-600">
              {loc("your_students", "Your students")}
            </p>
            <h2 className="text-sm font-normal text-slate-900">{loc("latest", "Latest students")}</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-normal text-slate-700">
            {students.length} {loc("total", "total")}
          </span>
        </div>
        <div className="space-y-2">
          {studentsLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl border border-slate-100 bg-slate-50" />
            ))
          ) : students.length ? (
            students.slice(0, 5).map((student) => (
              <div key={student.id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                <p className={`text-[13px] font-normal text-slate-900 ${align}`}>{student.name}</p>
                <p className={`mt-1 text-xs text-slate-500 ${align}`}>
                  {student.email || loc("no_email", "No email")}
                </p>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
              {loc("no_students", "No students yet.")}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className={align}>
          <p className="text-[10px] font-normal uppercase tracking-[0.18em] text-slate-600">
            {loc("profile", "Profile")}
          </p>
          <h2 className="text-sm font-normal text-slate-900">{loc("your_details", "Your details")}</h2>
        </div>
        <div className={`space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 ${align}`}>
          <p className="break-all">
            <span className="font-normal text-slate-900">{loc("name", "Name")}:</span>{" "}
            {counselor?.name || user?.name || "—"}
          </p>
          <p className="break-all">
            <span className="font-normal text-slate-900">{loc("email", "Email")}:</span>{" "}
            {counselor?.email || user?.email || "—"}
          </p>
        </div>
      </section>
    </div>
  );
}
