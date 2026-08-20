"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import CountrySelect from "@/components/shared/country-select";
import StudentSourceSelect from "@/components/shared/student-source-select";
import PartnerSourceFilter from "@/components/shared/partner-source-filter";
import { AUTH_COUNTRIES, buildFullPhone, matchPhoneCountry } from "@/lib/auth-countries";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import {
  buildCounselorBookingStartUrl,
  calculateAgeFromBirthDate,
  formatBirthDateDisplay,
  stashCounselorBookingStudent,
} from "@/lib/counselor-booking-context";
import { getStudentSourceLabel } from "@/lib/student-source-label";
import { formatStudentLoginCredentials, generateStudentPassword } from "@/lib/student-login-credentials";

export default function CounselorStudents() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.counselor.students.${key}`, fallback);
  const toast = useToast();
  const [tab, setTab] = useState("my");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [phoneCountryOpen, setPhoneCountryOpen] = useState(false);
  const [editPhoneCountry, setEditPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [editPhoneCountryOpen, setEditPhoneCountryOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    birth_date: "",
    country: "",
    student_source_id: "",
  });
  const [formError, setFormError] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    birth_date: "",
    country: "",
    student_source_id: "",
  });

  const perPage = 10;
  const query = useMemo(() => {
    const params = new URLSearchParams({
      scope: tab,
      page: String(page),
      per_page: String(tab === "sources" && sourceFilter ? 200 : perPage),
    });
    if (search) params.set("search", search);
    if (tab === "sources" && sourceFilter) params.set("student_source_id", sourceFilter);
    return `/counselor/students?${params.toString()}`;
  }, [tab, page, search, sourceFilter]);

  const { data, loading, error, refetch } = useCounselorApi(query);
  const students = data?.data || [];

  const openCreateModal = () => {
    setFormError("");
    setPhoneCountry(AUTH_COUNTRIES[0]);
    setPhoneCountryOpen(false);
    setForm({
      name: "",
      phone: "",
      birth_date: "",
      country: "",
      student_source_id: "",
    });
    setShowModal(true);
  };

  const visibleStudents = useMemo(() => {
    if (tab !== "sources" || !sourceFilter) return students;

    return students.filter(
      (student) => String(student?.student_source?.id ?? "") === String(sourceFilter),
    );
  }, [students, sourceFilter, tab]);

  const total = tab === "sources" && sourceFilter
    ? visibleStudents.length
    : (data?.meta?.total ?? visibleStudents.length);
  const totalPages = Math.max(1, Math.ceil(total / (tab === "sources" && sourceFilter ? 200 : perPage)));

  const changePage = (next) => {
    setPage((current) => Math.min(Math.max(1, next), totalPages));
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const fullPhone = buildFullPhone(form.phone, phoneCountry);
    if (!form.name.trim() || !fullPhone || !form.student_source_id) {
      setFormError(loc("error_required", "Name, phone, and source are required."));
      return;
    }

    const password = generateStudentPassword(8);

    setSaving(true);
    setFormError("");
    try {
      const result = await fetchCounselorJson("/counselor/new-student", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: fullPhone,
          password,
          birth_date: form.birth_date || null,
          country: form.country || null,
          student_source_id: Number(form.student_source_id),
        }),
      });

      const phone = result?.credentials?.phone || fullPhone;
      const savedPassword = result?.credentials?.password || password;
      const credentialsText = formatStudentLoginCredentials({ phone, password: savedPassword });

      const toastId = toast.success(loc("account_created", "Student account created."), {
        persist: true,
        detail: credentialsText,
        action: {
          label: loc("copy_credentials", "Copy credentials"),
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(credentialsText);
              toast.dismiss(toastId);
              toast.success(loc("credentials_copied", "Credentials copied."), { ttl: 2500 });
            } catch {
              toast.error(loc("copy_failed", "Could not copy credentials."));
            }
          },
        },
      });

      setForm({
        name: "",
        phone: "",
        birth_date: "",
        country: "",
        student_source_id: "",
      });
      setPhoneCountry(AUTH_COUNTRIES[0]);
      setPhoneCountryOpen(false);
      setShowModal(false);
      setPage(1);
      await refetch();
    } catch (err) {
      setFormError(err.message || loc("error_add", "Failed to add student."));
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (student) => {
    setEditingStudentId(student?.id ?? null);
    setEditError("");
    const matched = matchPhoneCountry(student?.phone);
    setEditPhoneCountry(matched.country);
    setEditPhoneCountryOpen(false);
    setEditForm({
      name: student?.name || "",
      phone: matched.local,
      birth_date: student?.birth_date || "",
      country: student?.country || "",
      student_source_id: student?.student_source?.id ? String(student.student_source.id) : "",
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!editingStudentId) return;

    if (!editForm.name.trim()) {
      setEditError(loc("error_required_edit", "Name is required."));
      return;
    }

    setEditSaving(true);
    setEditError("");
    try {
      const fullPhone = buildFullPhone(editForm.phone, editPhoneCountry);
      const payload = {
        name: editForm.name.trim(),
        phone: fullPhone || null,
        birth_date: editForm.birth_date || null,
        country: editForm.country || null,
      };
      if (editForm.student_source_id) {
        payload.student_source_id = Number(editForm.student_source_id);
      }
      await fetchCounselorJson(`/counselor/students/${editingStudentId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setShowEditModal(false);
      toast.success(loc("student_saved", "Student profile saved."));
      await refetch();
    } catch (err) {
      setEditError(err?.message || loc("error_update", "Failed to update student."));
    } finally {
      setEditSaving(false);
    }
  };

  const align = isRtl ? "text-right" : "text-left";

  return (
    <div className="space-y-3 text-[12px]" dir={direction}>
      <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-between ${align}`}>
        <div>
          <p className="text-[10px] font-normal uppercase tracking-[0.14em] text-slate-600">{loc("eyebrow", "Students")}</p>
        </div>
        {tab === "my" ? (
        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-full bg-[#1277BE] px-4 py-2 text-xs font-normal text-white shadow-sm hover:bg-[#0f649f]"
        >
          {loc("add", "Add new student")}
        </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => { setTab("my"); setPage(1); }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${tab === "my" ? "bg-[#1277BE] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
        >
          {loc("tab_mine", "My students")}
        </button>
        <button
          type="button"
          onClick={() => { setTab("platform"); setPage(1); }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${tab === "platform" ? "bg-[#1277BE] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
        >
          {loc("tab_platform", "Platform students")}
        </button>
        <button
          type="button"
          onClick={() => { setTab("sources"); setPage(1); setSourceFilter(""); }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${tab === "sources" ? "bg-[#1277BE] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
        >
          {loc("tab_sources", "Other sources")}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{loc("error", "Failed to load students.")}</div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {tab === "sources" ? (
          <PartnerSourceFilter
            value={sourceFilter}
            onChange={(next) => {
              setSourceFilter(next);
              setPage(1);
            }}
            label={loc("filter_agent", "Filter by agent")}
            allLabel={loc("filter_agent_all", "All agents / sources")}
            placeholder={loc("filter_agent_placeholder", "Select agent")}
          />
        ) : null}
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder={loc("search", "Search by name or email")}
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-slate-300"
        />
        <span className="text-xs text-slate-600">
          {loc("page", "Page")} {page} / {totalPages}
        </span>
        {tab === "sources" && sourceFilter ? null : (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-300 px-2.5 py-1 text-xs disabled:opacity-50"
            onClick={() => changePage(page - 1)}
            disabled={page === 1}
          >
            {loc("prev", "Prev")}
          </button>
          <button
            type="button"
            className="rounded-full border border-slate-300 px-2.5 py-1 text-xs disabled:opacity-50"
            onClick={() => changePage(page + 1)}
            disabled={page >= totalPages}
          >
            {loc("next", "Next")}
          </button>
        </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : visibleStudents.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-[960px] w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("name", "Name")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("phone", "Phone")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("birth_date", "Date of birth")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("age", "Age")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("nationality", "Nationality")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("source", "Source")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("total_bookings", "Quotes")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.map((student) => {
                  const age = calculateAgeFromBirthDate(student.birth_date);
                  const dobLabel = formatBirthDateDisplay(
                    student.birth_date,
                    direction === "rtl" ? "ar" : "en",
                  );
                  const bookingUrl = buildCounselorBookingStartUrl(student);

                  return (
                    <tr key={student.id} className="border-b border-slate-100 last:border-b-0">
                      <td className={`px-3 py-3 text-slate-900 ${align}`}>{student.name}</td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {student.phone || loc("no_phone", "Not set")}
                      </td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {dobLabel || loc("no_dob", "Not set")}
                      </td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {age != null
                          ? loc("age_years", "{age} years").replace("{age}", String(age))
                          : loc("no_age", "Not set")}
                      </td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {student.country || loc("no_nationality", "Not set")}
                      </td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {getStudentSourceLabel(student.student_source, loc("no_source", "Not set"))}
                      </td>
                      <td className={`px-3 py-3 text-slate-700 ${align}`}>
                        {student.bookings_count ?? 0}
                      </td>
                      <td className={`px-3 py-3 ${align}`}>
                        <div className={`flex flex-wrap gap-1.5 ${isRtl ? "justify-end" : "justify-start"}`}>
                          <Link
                            href={bookingUrl}
                            onClick={() => stashCounselorBookingStudent(student)}
                            className="inline-flex items-center justify-center rounded-full bg-[#1277BE] px-3 py-1.5 text-[11px] font-medium text-white shadow-sm transition hover:bg-[#0f649f]"
                          >
                            {loc("add_booking_short", "Add quote")}
                          </Link>
                          {student.latest_followup_id ? (
                            <Link
                              href={`/counselor/followups/${student.latest_followup_id}`}
                              className="inline-flex items-center justify-center rounded-full border border-[#1277BE] px-3 py-1.5 text-[11px] font-medium text-[#1277BE] hover:bg-sky-50"
                            >
                              {loc("followup_short", "Followup")}
                            </Link>
                          ) : null}
                          <Link
                            href={`/counselor/students/${student.id}`}
                            className="inline-flex items-center justify-center rounded-full border border-slate-300 px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-white"
                          >
                            {loc("view_short", "View")}
                          </Link>
                          {tab === "my" || student.is_mine ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              className="inline-flex items-center justify-center rounded-full border border-slate-300 px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-white"
                            >
                              {loc("edit_student", "Edit")}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-sm text-slate-500">
            {tab === "my"
              ? loc("empty_mine", "No students in your list yet. Add a new student to get started.")
              : tab === "platform"
                ? loc("empty_platform", "No platform students found.")
                : sourceFilter
                  ? loc("empty_sources_filtered", "No students found for this agent.")
                  : loc("empty_sources", "No partner-source students found.")}
          </div>
        )}
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowModal(false)} />
          <div
            className={`relative z-10 max-h-[90vh] w-full max-w-md rounded-3xl bg-white p-6 shadow-xl ${
              phoneCountryOpen ? "overflow-visible" : "overflow-y-auto overflow-x-visible"
            }`}
            dir={direction}
          >
            <div className={`flex items-center justify-between ${align}`}>
              <h2 className="text-lg font-normal text-slate-900">{loc("modal_title", "Add new student")}</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-sm text-slate-500">
                {loc("close", "Close")}
              </button>
            </div>
            <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder={loc("name", "Student name")}
                value={form.name}
                onChange={handleChange("name")}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-300"
              />
              <CountryPhoneInput
                country={phoneCountry}
                onCountryChange={setPhoneCountry}
                countryOpen={phoneCountryOpen}
                onCountryOpenChange={setPhoneCountryOpen}
                value={form.phone}
                onChange={handleChange("phone")}
                placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                isRtl={isRtl}
                variant="booking"
              />
              <div>
                <BirthDatePicker
                  label={loc("birth_date", "Date of birth")}
                  placeholder={loc("birth_date_placeholder", "Select date of birth")}
                  value={form.birth_date}
                  onChange={(birthDate) => setForm((prev) => ({ ...prev, birth_date: birthDate }))}
                />
              </div>
              <CountrySelect
                label={loc("nationality", "Nationality")}
                placeholder={loc("nationality_placeholder", "Select nationality")}
                value={form.country}
                onChange={(country) => setForm((prev) => ({ ...prev, country }))}
              />
              <StudentSourceSelect
                label={loc("source", "Source")}
                placeholder={loc("source_placeholder", "Select source")}
                value={form.student_source_id}
                onChange={(studentSourceId) => setForm((prev) => ({ ...prev, student_source_id: studentSourceId }))}
                required
              />
              {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-slate-900 px-4 py-2.5 text-sm font-normal text-white hover:bg-slate-800 disabled:opacity-70"
              >
                {saving ? loc("saving", "Saving...") : loc("save", "Save student")}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {showEditModal ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowEditModal(false)} />
          <div
            className={`relative z-10 max-h-[90vh] w-full max-w-md rounded-3xl bg-white p-6 shadow-xl ${
              editPhoneCountryOpen ? "overflow-visible" : "overflow-y-auto overflow-x-visible"
            }`}
            dir={direction}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={`flex items-center justify-between ${align}`}>
              <h2 className="text-lg font-normal text-slate-900">{loc("edit_student", "Edit")}</h2>
              <button type="button" onClick={() => setShowEditModal(false)} className="text-sm text-slate-500">
                {loc("close", "Close")}
              </button>
            </div>
            <form className="mt-4 space-y-3" onSubmit={handleEditSubmit}>
              <input
                type="text"
                placeholder={loc("name", "Student name")}
                value={editForm.name}
                onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-300"
                required
              />
              <CountryPhoneInput
                country={editPhoneCountry}
                onCountryChange={setEditPhoneCountry}
                countryOpen={editPhoneCountryOpen}
                onCountryOpenChange={setEditPhoneCountryOpen}
                value={editForm.phone}
                onChange={(event) => setEditForm((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                isRtl={isRtl}
                variant="booking"
              />
              <div>
                <BirthDatePicker
                  label={loc("birth_date", "Date of birth")}
                  placeholder={loc("birth_date_placeholder", "Select date of birth")}
                  value={editForm.birth_date}
                  onChange={(birthDate) => setEditForm((prev) => ({ ...prev, birth_date: birthDate }))}
                />
              </div>
              <CountrySelect
                label={loc("nationality", "Nationality")}
                placeholder={loc("nationality_placeholder", "Select nationality")}
                value={editForm.country}
                onChange={(country) => setEditForm((prev) => ({ ...prev, country }))}
              />
              <StudentSourceSelect
                label={loc("source", "Source")}
                placeholder={loc("source_placeholder", "Select source")}
                value={editForm.student_source_id}
                onChange={(studentSourceId) => setEditForm((prev) => ({ ...prev, student_source_id: studentSourceId }))}
              />
              {editError ? <p className="text-sm text-red-600">{editError}</p> : null}
              <button
                type="submit"
                disabled={editSaving}
                className="w-full rounded-full bg-slate-900 px-4 py-2.5 text-sm font-normal text-white hover:bg-slate-800 disabled:opacity-70"
              >
                {editSaving ? loc("saving", "Saving...") : loc("save_changes", "Save changes")}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
