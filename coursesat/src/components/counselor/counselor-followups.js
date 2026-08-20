"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import StudentSourceSelect from "@/components/shared/student-source-select";
import { AUTH_COUNTRIES, buildFullPhone, matchPhoneCountry } from "@/lib/auth-countries";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import { createFollowup } from "@/lib/counselor-followup-api";
import { generateStudentPassword } from "@/lib/student-login-credentials";
import {
  LEADS_OPTIONS,
  STUDENT_TYPES,
  followupPeriodDateClass,
  followupStatusLabel,
  followupStatusLabelsForType,
  followupStatusesForType,
  followupStatusTextClass,
  followupUpdateAgeClass,
  formatFollowupDate,
  formatFollowupDateTime,
  studentTypeLabel,
  studentTypeShort,
} from "@/lib/counselor-followup-status";

function SortChevron({ active, direction }) {
  // desc = latest→oldest (point down); asc = oldest→latest (point up)
  const pointingDown = !active || direction === "desc";
  return (
    <svg
      className={`ms-1 inline-block h-3 w-3 shrink-0 ${active ? "text-[#1277BE]" : "text-slate-400"}`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      {pointingDown ? (
        <path
          fillRule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
          clipRule="evenodd"
        />
      ) : (
        <path
          fillRule="evenodd"
          d="M14.77 12.79a.75.75 0 01-1.06-.02L10 8.832l-3.71 3.938a.75.75 0 11-1.08-1.04l4.25-4.5a.75.75 0 011.08 0l4.25 4.5a.75.75 0 01-.02 1.06z"
          clipRule="evenodd"
        />
      )}
    </svg>
  );
}

function SortableTh({ label, column, sortBy, sortDir, onSort, align, title }) {
  const active = sortBy === column;
  return (
    <th className={`px-3 py-2.5 font-medium ${align}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSort(column);
        }}
        title={title}
        className={`inline-flex items-center ${align === "text-right" ? "flex-row-reverse" : ""} ${
          active ? "text-[#1277BE]" : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <span>{label}</span>
        <SortChevron active={active} direction={sortDir} />
      </button>
    </th>
  );
}

function FollowupDateCell({ value, align }) {
  if (!value) {
    return <td className={`px-3 py-2.5 text-slate-600 ${align}`}>—</td>;
  }
  return (
    <td className={`px-3 py-2.5 whitespace-nowrap ${align}`}>
      <span className={followupPeriodDateClass(value)}>{formatFollowupDate(value)}</span>
    </td>
  );
}

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  student_type: "self_funded",
  status: "sent_quotes_ask_choose_pay_initial_fg",
  student_source_id: "",
  student_user_id: null,
  school_name: "",
  notes: "",
};

function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function CounselorFollowups() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const router = useRouter();
  const loc = (key, fallback = "") => t(`pages.counselor.followups.${key}`, fallback);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [leads, setLeads] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [studentType, setStudentType] = useState("");
  const [activeFilter, setActiveFilter] = useState("active");
  const [sortBy, setSortBy] = useState("last_update");
  const [sortDir, setSortDir] = useState("desc");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [creatingStudent, setCreatingStudent] = useState(false);
  const nameWrapRef = useRef(null);
  const [phoneCountry, setPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [phoneCountryOpen, setPhoneCountryOpen] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), per_page: "25" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (leads) params.set("leads", leads);
    if (sourceId) params.set("student_source_id", sourceId);
    if (studentType) params.set("student_type", studentType);
    if (activeFilter === "active") params.set("active_only", "1");
    if (activeFilter === "inactive") params.set("inactive_only", "1");
    params.set("sort_by", sortBy);
    params.set("sort_dir", sortDir);
    return `/counselor/followups?${params.toString()}`;
  }, [page, search, status, leads, sourceId, studentType, activeFilter, sortBy, sortDir]);

  const { data, loading, error } = useCounselorApi(query);
  const rows = data?.data || [];
  const meta = data?.meta || {};
  const totalPages = meta.last_page || 1;
  const statusLabels = meta.statuses || {};
  const filterStatuses = useMemo(
    () => followupStatusesForType(studentType),
    [studentType],
  );
  const filterStatusLabels = useMemo(
    () => followupStatusLabelsForType(studentType),
    [studentType],
  );

  const handleSort = (column) => {
    setPage(1);
    if (sortBy === column) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
      return;
    }
    setSortBy(column);
    setSortDir("desc");
  };
  const debouncedName = useDebouncedValue(form.name.trim(), 300);

  const resetModal = useCallback(() => {
    setForm(EMPTY_FORM);
    setFormError("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setSelectedStudent(null);
    setCreatingStudent(false);
  }, []);

  const openModal = () => {
    resetModal();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    resetModal();
  };

  useEffect(() => {
    if (!showModal) return undefined;
    const onDoc = (event) => {
      if (nameWrapRef.current && !nameWrapRef.current.contains(event.target)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [showModal]);

  useEffect(() => {
    if (!showModal || selectedStudent) {
      setSuggestions([]);
      return undefined;
    }

    const term = debouncedName;
    if (term.length < 2) {
      setSuggestions([]);
      setSuggestLoading(false);
      return undefined;
    }

    let cancelled = false;
    setSuggestLoading(true);

    (async () => {
      try {
        const scopes = ["my", "platform", "sources"];
        const results = await Promise.all(
          scopes.map((scope) =>
            fetchCounselorJson(
              `/counselor/students?scope=${scope}&search=${encodeURIComponent(term)}&per_page=8`,
            ).catch(() => ({ data: [] })),
          ),
        );

        const byId = new Map();
        results.forEach((res) => {
          (res?.data || []).forEach((student) => {
            if (!byId.has(student.id)) byId.set(student.id, student);
          });
        });

        const list = Array.from(byId.values()).slice(0, 12);
        if (!cancelled) {
          setSuggestions(list);
          setSuggestionsOpen(true);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSuggestLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedName, showModal, selectedStudent]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleNameChange = (event) => {
    const value = event.target.value;
    setSelectedStudent(null);
    setCreatingStudent(false);
    setForm((prev) => ({
      ...prev,
      name: value,
      student_user_id: null,
    }));
    setSuggestionsOpen(true);
  };

  const selectStudent = (student) => {
    setSelectedStudent(student);
    setSuggestionsOpen(false);
    setSuggestions([]);
    setCreatingStudent(false);
    const matched = matchPhoneCountry(student.phone);
    setPhoneCountry(matched.country);
    setForm((prev) => ({
      ...prev,
      name: student.name || "",
      phone: matched.local,
      email: student.email || "",
      student_user_id: student.id,
      student_source_id: student.student_source?.id
        ? String(student.student_source.id)
        : prev.student_source_id,
    }));
  };

  const clearSelectedStudent = () => {
    setSelectedStudent(null);
    setForm((prev) => ({
      ...prev,
      student_user_id: null,
    }));
  };

  const exactNameMatch = useMemo(() => {
    const term = form.name.trim().toLowerCase();
    if (!term) return false;
    return suggestions.some((s) => String(s.name || "").toLowerCase() === term);
  }, [form.name, suggestions]);

  const showAddStudentCta =
    !selectedStudent &&
    form.name.trim().length >= 2 &&
    !suggestLoading &&
    suggestions.length === 0;

  const handleCreateStudent = async () => {
    if (!form.name.trim()) {
      setFormError(loc("error_name", "Name is required."));
      return;
    }
    const fullPhone = buildFullPhone(form.phone, phoneCountry);
    if (!fullPhone) {
      setFormError(loc("error_phone_for_student", "Phone with country code is required to create a student account."));
      setCreatingStudent(true);
      return;
    }
    if (!form.student_source_id) {
      setFormError(loc("error_source_for_student", "Student source is required to create a student account."));
      setCreatingStudent(true);
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const generatedPassword = generateStudentPassword(8);
      const created = await fetchCounselorJson("/counselor/new-student", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          password: generatedPassword,
          phone: fullPhone,
          student_source_id: Number(form.student_source_id),
        }),
      });
      const student = created?.data;
      if (!student?.id) throw new Error(loc("error_add_student", "Failed to create student."));
      selectStudent(student);
      setCreatingStudent(false);
    } catch (err) {
      setFormError(err?.message || loc("error_add_student", "Failed to create student."));
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError(loc("error_name", "Name is required."));
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        phone: buildFullPhone(form.phone, phoneCountry) || null,
        email: form.email || null,
        student_type: form.student_type,
        status: form.status,
        student_source_id: form.student_source_id || null,
        student_user_id: form.student_user_id || null,
        school_name: form.school_name || null,
        notes: form.notes || null,
      };
      const result = await createFollowup(payload);
      closeModal();
      router.push(`/counselor/followups/${result.data.id}`);
    } catch (err) {
      setFormError(err?.message || loc("error_create", "Failed to create follow-up."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 text-[12px]" dir={direction}>
      <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-end ${align}`}>
        <button
          type="button"
          onClick={openModal}
          className="rounded-xl bg-[#1277BE] px-4 py-2 text-xs font-medium text-white hover:bg-[#0f66a3]"
        >
          {loc("add", "Add follow-up")}
        </button>
      </div>

      <div>
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={loc("search", "Search name, phone, email, school")}
            className="min-w-[9rem] flex-[1.4] rounded-xl border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-[#1277BE]"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-[#1277BE]"
          >
            <option value="">{loc("all_statuses", "All statuses")}</option>
            {filterStatuses.map((s) => (
              <option key={s} value={s}>
                {followupStatusLabel(s, filterStatusLabels, studentType || undefined)}
              </option>
            ))}
          </select>
          <select
            value={leads}
            onChange={(e) => {
              setLeads(e.target.value);
              setPage(1);
            }}
            className="min-w-0 flex-[0.7] rounded-xl border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-[#1277BE]"
          >
            <option value="">{loc("all_leads", "All leads")}</option>
            {LEADS_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="min-w-0 flex-1">
            <StudentSourceSelect
              value={sourceId}
              onChange={(value) => {
                setSourceId(value);
                setPage(1);
              }}
              placeholder={loc("all_sources", "All sources")}
              allowEmpty
              compact
            />
          </div>
          <select
            value={studentType}
            onChange={(e) => {
              setStudentType(e.target.value);
              setPage(1);
            }}
            className="min-w-0 flex-[0.75] rounded-xl border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-[#1277BE]"
          >
            <option value="">{loc("all_types", "All types")}</option>
            {STUDENT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
            className="min-w-0 flex-[0.75] rounded-xl border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-[#1277BE]"
          >
            <option value="active">{loc("active_only", "Active only")}</option>
            <option value="inactive">{loc("inactive_only", "Inactive")}</option>
            <option value="all">{loc("filter_all", "All")}</option>
          </select>
        </div>
      </div>

      {loading && <p className="text-xs text-slate-500">{loc("loading", "Loading…")}</p>}
      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
          {error.message || loc("error", "Failed to load follow-ups.")}
        </p>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-lg text-slate-700">{loc("empty", "No follow-ups yet.")}</p>
          <p className="mt-2 text-sm text-slate-500">
            {loc("empty_hint", "Create a follow-up to start tracking a student in your CRM pipeline.")}
          </p>
          <button
            type="button"
            onClick={openModal}
            className="mt-6 rounded-2xl bg-[#1277BE] px-5 py-3 text-sm font-medium text-white"
          >
            {loc("add", "Add follow-up")}
          </button>
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <SortableTh
                    label={loc("col_updated", "Last update")}
                    column="last_update"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={handleSort}
                    align={align}
                    title={loc("sort_latest_oldest", "Latest ↔ oldest")}
                  />
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_status", "Status")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_name", "Name")}</th>
                  <SortableTh
                    label={loc("col_start_date", "Start date")}
                    column="start_date"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={handleSort}
                    align={align}
                    title={loc("sort_latest_oldest", "Latest ↔ oldest")}
                  />
                  <SortableTh
                    label={loc("col_end_date", "End date")}
                    column="end_date"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={handleSort}
                    align={align}
                    title={loc("sort_latest_oldest", "Latest ↔ oldest")}
                  />
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_source", "Source")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_type", "Type")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const start = row.period_start_date || row.start_date || null;
                  const end = row.period_confirmed
                    ? row.period_end_date || row.end_date || null
                    : row.end_date || null;
                  return (
                  <tr
                    key={row.id}
                    onClick={() => router.push(`/counselor/followups/${row.id}`)}
                    className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className={`px-3 py-2.5 whitespace-nowrap ${followupUpdateAgeClass(row.last_update_at || row.updated_at, row.leads)} ${align}`}>
                      {formatFollowupDateTime(row.last_update_at || row.updated_at)}
                    </td>
                    <td className={`px-3 py-2.5 font-medium ${followupStatusTextClass(row.status)} ${align}`}>
                      {followupStatusLabel(row.status, statusLabels, row.student_type)}
                    </td>
                    <td className={`px-3 py-2.5 font-medium text-slate-900 ${align}`}>{row.name}</td>
                    <FollowupDateCell value={start} align={align} />
                    <FollowupDateCell value={end} align={align} />
                    <td className={`px-3 py-2.5 text-slate-600 ${align}`}>{row.student_source?.name || "—"}</td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      <span
                        className="text-xs font-medium"
                        title={row.student_type_label || studentTypeLabel(row.student_type)}
                      >
                        {studentTypeShort(row.student_type)}
                      </span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {rows.map((row) => (
              <Link
                key={row.id}
                href={`/counselor/followups/${row.id}`}
                className="block rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">{row.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{row.phone || row.email || "—"}</p>
                  </div>
                  <span className={`text-xs font-medium ${followupStatusTextClass(row.status)}`}>
                    {followupStatusLabel(row.status, statusLabels, row.student_type)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span className={followupUpdateAgeClass(row.last_update_at || row.updated_at, row.leads)}>
                    {formatFollowupDateTime(row.last_update_at || row.updated_at)}
                  </span>
                  {(row.period_start_date || row.start_date) ? (
                    <>
                      <span>·</span>
                      <span className={followupPeriodDateClass(row.period_start_date || row.start_date)}>
                        {loc("col_start_date", "Start date")}:{" "}
                        {formatFollowupDate(row.period_start_date || row.start_date)}
                      </span>
                    </>
                  ) : null}
                  {(row.period_confirmed
                    ? row.period_end_date || row.end_date
                    : row.end_date) ? (
                    <>
                      <span>·</span>
                      <span
                        className={followupPeriodDateClass(
                          row.period_confirmed
                            ? row.period_end_date || row.end_date
                            : row.end_date,
                        )}
                      >
                        {loc("col_end_date", "End date")}:{" "}
                        {formatFollowupDate(
                          row.period_confirmed
                            ? row.period_end_date || row.end_date
                            : row.end_date,
                        )}
                      </span>
                    </>
                  ) : null}
                  <span>·</span>
                  <span title={row.student_type_label || studentTypeLabel(row.student_type)}>
                    {studentTypeShort(row.student_type)}
                  </span>
                  {row.student_source?.name ? (
                    <>
                      <span>·</span>
                      <span>{row.student_source.name}</span>
                    </>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs disabled:opacity-40"
            >
              {loc("prev", "Prev")}
            </button>
            <p className="text-xs text-slate-500">
              {loc("page", "Page")} {page} / {totalPages}
            </p>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs disabled:opacity-40"
            >
              {loc("next", "Next")}
            </button>
          </div>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className={`max-h-[90vh] w-full max-w-xl rounded-3xl bg-white p-6 shadow-xl ${
              phoneCountryOpen ? "overflow-visible" : "overflow-y-auto"
            }`}
            dir={direction}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl text-slate-900">{loc("modal_title", "Add follow-up")}</h2>
              <button type="button" onClick={closeModal} className="text-slate-500">
                {loc("close", "Close")}
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div ref={nameWrapRef} className="relative">
                <input
                  required
                  autoComplete="off"
                  value={form.name}
                  onChange={handleNameChange}
                  onFocus={() => {
                    if (!selectedStudent && (suggestions.length || form.name.trim().length >= 2)) {
                      setSuggestionsOpen(true);
                    }
                  }}
                  placeholder={loc("name_search", "Type student name to search…")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#1277BE]"
                />

                {selectedStudent && (
                  <div className="mt-2 flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    <span>
                      {loc("linked_student", "Linked")}: {selectedStudent.name}
                      {selectedStudent.email ? ` · ${selectedStudent.email}` : ""}
                    </span>
                    <button type="button" onClick={clearSelectedStudent} className="text-xs font-medium underline">
                      {loc("change_student", "Change")}
                    </button>
                  </div>
                )}

                {suggestionsOpen && !selectedStudent && (suggestLoading || suggestions.length > 0) && (
                  <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1 shadow-xl">
                    {suggestLoading && (
                      <li className="px-4 py-3 text-sm text-slate-500">{loc("searching_students", "Searching students…")}</li>
                    )}
                    {!suggestLoading &&
                      suggestions.map((student) => (
                        <li key={student.id}>
                          <button
                            type="button"
                            onClick={() => selectStudent(student)}
                            className={`flex w-full flex-col px-4 py-2.5 text-sm hover:bg-slate-50 ${align}`}
                          >
                            <span className="font-medium text-slate-900">{student.name}</span>
                            <span className="text-xs text-slate-500">
                              {[student.email, student.phone, student.student_source?.name]
                                .filter(Boolean)
                                .join(" · ") || `#${student.id}`}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              {(showAddStudentCta || creatingStudent) && !selectedStudent && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
                  <p className="text-sm text-slate-600">
                    {loc(
                      "no_student_match",
                      "No existing student found with this name. Create a student account, or continue as a lead.",
                    )}
                  </p>
                  {!creatingStudent ? (
                    <button
                      type="button"
                      onClick={() => setCreatingStudent(true)}
                      className="mt-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-[#1277BE] ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      {loc("add_student_btn", "Add student")}
                    </button>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs text-slate-500">
                        {loc("add_student_hint", "Phone (with country code) and source are required to create the student account.")}
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleCreateStudent}
                        className="rounded-xl bg-[#1277BE] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                      >
                        {saving
                          ? loc("saving", "Saving…")
                          : loc("create_student_account", "Create student account")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!selectedStudent && suggestions.length > 0 && !exactNameMatch && form.name.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => setCreatingStudent(true)}
                  className="text-sm font-medium text-[#1277BE] hover:underline"
                >
                  {loc("add_student_instead", "Not in the list? Add student")}
                </button>
              )}

              <div className="grid gap-3 md:grid-cols-2">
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
                <select
                  value={form.student_type}
                  onChange={handleChange("student_type")}
                  className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
                >
                  {STUDENT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
                {followupStatusLabel(form.status || "sent_quotes_ask_choose_pay_initial_fg")}
              </div>
              <StudentSourceSelect
                value={form.student_source_id}
                onChange={(value) => setForm((prev) => ({ ...prev, student_source_id: value }))}
                placeholder={loc("source", "Student source")}
                allowEmpty={!creatingStudent}
                required={creatingStudent}
              />
              <input
                value={form.school_name}
                onChange={handleChange("school_name")}
                placeholder={loc("school", "School agreed")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
              />
              <p className="text-xs text-slate-500">
                {loc(
                  "dates_from_bookings",
                  "Course start / weeks / end come from the student’s bookings or quotations after they are created.",
                )}
              </p>
              <textarea
                value={form.notes}
                onChange={handleChange("notes")}
                rows={3}
                placeholder={loc("notes", "Notes")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
              />
              {formError && <p className="text-sm text-red-600">{formError}</p>}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-[#1277BE] px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? loc("saving", "Saving…") : loc("save", "Save follow-up")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
