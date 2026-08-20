"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountrySelect from "@/components/shared/country-select";
import StudentSourceSelect from "@/components/shared/student-source-select";
import {
  buildCounselorBookingStartUrl,
  calculateAgeFromBirthDate,
  formatBirthDateDisplay,
  stashCounselorBookingStudent,
} from "@/lib/counselor-booking-context";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import { bookingStatusClass, bookingStatusLabel } from "@/lib/counselor-booking-status";
import { getStudentSourceLabel } from "@/lib/student-source-label";

export default function CounselorStudentDetail({ studentId }) {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.counselor.students.${key}`, fallback);
  const bookingLoc = (key, fallback = "") => t(`pages.counselor.bookings.${key}`, fallback);
  const align = isRtl ? "text-right" : "text-left";

  const { data, loading, error, refetch } = useCounselorApi(
    studentId ? `/counselor/students/${studentId}` : null,
  );

  const student = data?.data?.student;
  const bookings = data?.data?.bookings || [];
  const canEdit = data?.data?.can_edit;
  const isMine = data?.data?.is_mine;

  const [showEdit, setShowEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", birth_date: "", country: "", student_source_id: "" });

  const age = useMemo(
    () => calculateAgeFromBirthDate(student?.birth_date),
    [student?.birth_date],
  );

  const openEdit = () => {
    setForm({
      name: student?.name || "",
      email: student?.email || "",
      phone: student?.phone || "",
      birth_date: student?.birth_date || "",
      country: student?.country || "",
      student_source_id: student?.student_source?.id ? String(student.student_source.id) : "",
    });
    setFormError("");
    setShowEdit(true);
  };

  useEffect(() => {
    if (!student || !canEdit || typeof window === "undefined") return;
    if (window.location.hash === "#edit-student") {
      openEdit();
    }
  }, [student, canEdit]);

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setFormError(loc("error_required_edit", "Name and email are required."));
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        birth_date: form.birth_date || null,
        country: form.country || null,
      };
      if (form.student_source_id) {
        payload.student_source_id = Number(form.student_source_id);
      }

      await fetchCounselorJson(`/counselor/students/${studentId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setShowEdit(false);
      await refetch();
    } catch (err) {
      const firstValidationError = err?.body?.errors
        ? Object.values(err.body.errors).flat().find(Boolean)
        : null;
      setFormError(
        firstValidationError || err.message || loc("error_update", "Failed to update student."),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" dir={direction}>
        <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-40 animate-pulse rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700" dir={direction}>
        {loc("error_detail", "Unable to load student.")}
      </div>
    );
  }

  const bookingUrl = buildCounselorBookingStartUrl(student);

  return (
    <div className="space-y-6" dir={direction}>
      <div className={`flex flex-wrap items-center gap-3 ${align}`}>
        <button
          type="button"
          onClick={() => router.push("/counselor/students")}
          className="text-sm font-medium text-[#1277BE] hover:underline"
        >
          {loc("back_to_list", "Back to students")}
        </button>
        <span className="text-slate-300">|</span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
          {isMine ? loc("tab_mine", "My students") : loc("tab_platform", "Platform students")}
        </span>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className={`flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between ${align}`}>
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-normal text-slate-900">{student.name}</h1>
              <p className="mt-1 text-sm text-slate-500">{student.email}</p>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <dt className="text-xs text-slate-400">{loc("phone", "Phone")}</dt>
                <dd className="mt-1 text-sm text-slate-700">{student.phone || loc("no_phone", "No phone")}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{loc("nationality", "Nationality")}</dt>
                <dd className="mt-1 text-sm text-slate-700">{student.country || loc("no_nationality", "Not set")}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{loc("birth_date", "Date of birth")}</dt>
                <dd className="mt-1 text-sm text-slate-700">
                  {formatBirthDateDisplay(student.birth_date, isRtl ? "ar" : "en") || loc("no_dob", "Not set")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{loc("age", "Age")}</dt>
                <dd className="mt-1 text-sm text-slate-700">
                  {age != null
                    ? loc("age_years", "{age} years").replace("{age}", String(age))
                    : loc("no_age", "Not set")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{loc("source", "Student source")}</dt>
                <dd className="mt-1 text-sm text-slate-700">
                  {getStudentSourceLabel(student.student_source, loc("no_source", "Not set"))}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{loc("bookings_count", "Bookings")}</dt>
                <dd className="mt-1 text-sm text-slate-700">{student.bookings_count ?? bookings.length}</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href={bookingUrl}
              onClick={() => stashCounselorBookingStudent(student)}
              className="inline-flex items-center justify-center rounded-full bg-[#1277BE] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0f649f]"
            >
              {loc("add_booking", "Add booking for this student")}
            </Link>
            {canEdit ? (
              <button
                type="button"
                onClick={openEdit}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {loc("edit_student", "Edit student")}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className={`mb-4 text-lg font-medium text-slate-900 ${align}`}>
          {loc("student_bookings", "Student bookings")}
        </h2>

        {bookings.length ? (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div
                key={`${booking.type}-${booking.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div className={align}>
                  <p className="text-sm font-medium text-slate-900">{booking.reference_no}</p>
                  <p className="text-xs text-slate-500">
                    {booking.school_name || bookingLoc("online_course", "Online course")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${bookingStatusClass(booking.status)}`}>
                    {booking.status_label || bookingStatusLabel(booking.status, {}, bookingLoc)}
                  </span>
                  <span className="text-sm text-slate-700">
                    {booking.total_amount} {booking.display_currency}
                  </span>
                  {booking.can_manage ? (
                    <Link
                      href={`/counselor/bookings/${booking.type}/${booking.id}`}
                      className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-white"
                    >
                      {loc("manage_booking", "Manage booking")}
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-400">{loc("read_only_booking", "View only")}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={`text-sm text-slate-500 ${align}`}>{loc("no_bookings", "No bookings yet for this student.")}</p>
        )}
      </div>

      {showEdit ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowEdit(false)} />
          <div
            className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className={`text-lg font-medium text-slate-900 ${align}`}>{loc("edit_student", "Edit student")}</h2>
            <form className="mt-4 space-y-3" onSubmit={handleSave}>
              <input
                type="text"
                placeholder={loc("name", "Student name")}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                required
              />
              <input
                type="email"
                placeholder={loc("email", "Email")}
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                required
              />
              <input
                type="tel"
                placeholder={loc("phone", "Phone")}
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
              />
              <BirthDatePicker
                label={loc("birth_date", "Date of birth")}
                placeholder={loc("birth_date_placeholder", "Select date of birth")}
                value={form.birth_date}
                onChange={(birthDate) => setForm((prev) => ({ ...prev, birth_date: birthDate }))}
              />
              <CountrySelect
                label={loc("nationality", "Nationality")}
                placeholder={loc("nationality_placeholder", "Select nationality")}
                value={form.country}
                onChange={(country) => setForm((prev) => ({ ...prev, country }))}
              />
              <StudentSourceSelect
                label={loc("source", "Student source")}
                placeholder={loc("source_placeholder", "Select source")}
                value={form.student_source_id}
                onChange={(studentSourceId) => setForm((prev) => ({ ...prev, student_source_id: studentSourceId }))}
              />
              {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-70"
              >
                {saving ? loc("saving", "Saving...") : loc("save_changes", "Save changes")}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
