"use client";

import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import CountrySelect from "@/components/shared/country-select";
import StudentSourceSelect from "@/components/shared/student-source-select";
import {
  calculateAgeFromBirthDate,
  formatBirthDateDisplay,
} from "@/lib/counselor-booking-context";
import { AUTH_COUNTRIES, buildFullPhone, matchPhoneCountry } from "@/lib/auth-countries";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import { getStudentSourceLabel } from "@/lib/student-source-label";

export default function CounselorFollowupStudentPanel({ studentId, open }) {
  const { direction, t } = useLocale();
  const toast = useToast();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.counselor.students.${key}`, fallback);
  const followLoc = (key, fallback = "") => t(`pages.counselor.followups.${key}`, fallback);

  const { data, loading, error, refetch } = useCounselorApi(
    open && studentId ? `/counselor/students/${studentId}` : null,
  );

  const student = data?.data?.student;
  const canEdit = data?.data?.can_edit;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [phoneCountryOpen, setPhoneCountryOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    birth_date: "",
    country: "",
    student_source_id: "",
  });

  const age = useMemo(
    () => calculateAgeFromBirthDate(student?.birth_date),
    [student?.birth_date],
  );

  const startEdit = () => {
    if (!student) return;
    const matched = matchPhoneCountry(student.phone);
    setPhoneCountry(matched.country);
    setPhoneCountryOpen(false);
    setForm({
      name: student.name || "",
      phone: matched.local,
      birth_date: student.birth_date || "",
      country: student.country || "",
      student_source_id: student.student_source?.id ? String(student.student_source.id) : "",
    });
    setEditing(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error(loc("error_required_edit", "Name is required."));
      return;
    }
    const fullPhone = buildFullPhone(form.phone, phoneCountry);
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: fullPhone || null,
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
      setEditing(false);
      toast.success(followLoc("student_saved", "Student profile saved."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_update", "Failed to update student."));
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  if (loading) {
    return <div className="mt-4 h-28 animate-pulse rounded-2xl bg-slate-100" />;
  }

  if (error || !student) {
    return (
      <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {loc("error_detail", "Unable to load student.")}
      </div>
    );
  }

  const fieldClass =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1277BE]";

  return (
    <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      {!editing ? (
        <>
          <div className={`flex flex-wrap items-start justify-between gap-3 ${align}`}>
            <div>
              <p className="text-base font-medium text-slate-900">{student.name}</p>
              <p className="mt-0.5 text-sm text-slate-500">{student.phone || "—"}</p>
            </div>
            {canEdit ? (
              <button
                type="button"
                onClick={startEdit}
                className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {loc("edit_student", "Edit")}
              </button>
            ) : null}
          </div>
          <dl className={`grid gap-3 sm:grid-cols-2 ${align}`}>
            <div>
              <dt className="text-xs text-slate-400">{loc("phone", "Phone")}</dt>
              <dd className="mt-1 text-sm text-slate-700">{student.phone || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("nationality", "Nationality")}</dt>
              <dd className="mt-1 text-sm text-slate-700">{student.country || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("birth_date", "Date of birth")}</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {formatBirthDateDisplay(student.birth_date, isRtl ? "ar" : "en") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("age", "Age")}</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {age != null
                  ? loc("age_years", "{age} years").replace("{age}", String(age))
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("source", "Student source")}</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {getStudentSourceLabel(student.student_source, "—")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("bookings_count", "Quotes")}</dt>
              <dd className="mt-1 text-sm text-slate-700">{student.bookings_count ?? "—"}</dd>
            </div>
          </dl>
        </>
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm sm:col-span-1">
              <span className="text-slate-600">{loc("name", "Student name")}</span>
              <input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={loc("name", "Student name")}
                className={fieldClass}
                required
              />
            </label>
            <div className="space-y-1 text-sm">
              <span className="text-slate-600">{loc("phone", "Phone")}</span>
              <CountryPhoneInput
                country={phoneCountry}
                onCountryChange={setPhoneCountry}
                countryOpen={phoneCountryOpen}
                onCountryOpenChange={setPhoneCountryOpen}
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                isRtl={isRtl}
                variant="booking"
              />
            </div>
            <BirthDatePicker
              label={loc("birth_date", "Date of birth")}
              placeholder={loc("birth_date_placeholder", "Select date of birth")}
              value={form.birth_date}
              onChange={(birthDate) => setForm((p) => ({ ...p, birth_date: birthDate }))}
            />
            <CountrySelect
              label={loc("nationality", "Nationality")}
              placeholder={loc("nationality_placeholder", "Select nationality")}
              value={form.country}
              onChange={(value) => setForm((p) => ({ ...p, country: value }))}
            />
            <div className="sm:col-span-2">
              <StudentSourceSelect
                value={form.student_source_id}
                onChange={(value) => setForm((p) => ({ ...p, student_source_id: value }))}
                placeholder={loc("source", "Student source")}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? loc("saving", "Saving…") : loc("save", "Save student")}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
            >
              {followLoc("close", "Close")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
