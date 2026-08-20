"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import CountrySelect from "@/components/shared/country-select";
import { AUTH_COUNTRIES } from "@/lib/auth-countries";
import { fetchAgentJson, useAgentApi, useAgentUser } from "@/lib/agent-api";
import { formatBirthDateDisplay } from "@/lib/counselor-booking-context";
import {
  getAgentDisplayName,
  getStudentSourceLabel,
} from "@/lib/student-source-label";
import { formatStudentLoginCredentials } from "@/lib/student-login-credentials";

function buildFullPhone(phone, country) {
  const trimmed = String(phone || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("+")) return trimmed;
  const local = trimmed.replace(/^0+(?=\d)/, "");
  return `${country.dial}${local}`;
}

export default function AgentStudents() {
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.agent.students.${key}`, fallback);
  const toast = useToast();
  const [tab, setTab] = useState("my");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [phoneCountryOpen, setPhoneCountryOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", password: "", birth_date: "", country: "" });
  const [formError, setFormError] = useState("");

  const perPage = 10;
  const query = useMemo(() => {
    const params = new URLSearchParams({
      scope: tab,
      page: String(page),
      per_page: String(perPage),
    });
    if (search) params.set("search", search);
    return `/agent/students?${params.toString()}`;
  }, [tab, page, search]);

  const { user } = useAgentUser();
  const { data, loading, error, refetch } = useAgentApi(query);
  const { data: agentData } = useAgentApi("/agent/me");
  const { data: sourceData } = useAgentApi(`/agent/default-student-source?locale=${language}`);
  const agentDisplayName = getAgentDisplayName(agentData?.data) || (user?.name || "").trim();
  const defaultSource = sourceData?.data;
  const defaultSourceLabel = getStudentSourceLabel(
    defaultSource,
    loc("source_agent", "Agent"),
    agentDisplayName,
  );

  const students = data?.data || [];
  const total = data?.meta?.total || students.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const isReferralTab = tab === "referrals";

  const changePage = (next) => {
    setPage((current) => Math.min(Math.max(1, next), totalPages));
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const fullPhone = buildFullPhone(form.phone, phoneCountry);
    const password = form.password.trim();

    if (!form.name.trim()) {
      setFormError(loc("error_required", "Student name is required."));
      return;
    }
    if (password && !fullPhone) {
      setFormError(loc("error_phone_with_password", "Phone is required when setting a login password."));
      return;
    }
    if (fullPhone && password && password.length < 8) {
      setFormError(loc("error_password_length", "Password must be at least 8 characters."));
      return;
    }
    if (fullPhone && !password) {
      // Allowed: contact phone only, no login account.
    }

    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        birth_date: form.birth_date || null,
        country: form.country || null,
      };
      if (fullPhone) payload.phone = fullPhone;
      if (password) payload.password = password;

      const result = await fetchAgentJson("/agent/new-student", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (result?.credentials?.phone && result?.credentials?.password) {
        const credentialsText = formatStudentLoginCredentials({
          phone: result.credentials.phone,
          password: result.credentials.password,
        });
        toast.success(loc("account_created", "Student account created."), {
          ttl: 20000,
          detail: credentialsText,
          action: {
            label: loc("copy_credentials", "Copy credentials"),
            onClick: async () => {
              try {
                await navigator.clipboard.writeText(credentialsText);
                toast.success(loc("credentials_copied", "Credentials copied."), { ttl: 2500 });
              } catch {
                toast.error(loc("copy_failed", "Could not copy credentials."));
              }
            },
          },
        });
      } else {
        toast.success(loc("student_added", "Student added."));
      }

      setForm({ name: "", phone: "", password: "", birth_date: "", country: "" });
      setPhoneCountry(AUTH_COUNTRIES[0]);
      setShowModal(false);
      setPage(1);
      await refetch();
    } catch (err) {
      setFormError(err.message || loc("error_add", "Failed to add student."));
    } finally {
      setSaving(false);
    }
  };

  const align = isRtl ? "text-right" : "text-left";

  const studentDetailHref = (student) => (
    student?.kind === "referral" || isReferralTab
      ? `/agent/students/${student.student_user_id || student.id}?scope=referrals`
      : `/agent/students/${student.id}`
  );

  return (
    <div className="space-y-3 text-[12px]" dir={direction}>
      <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-between ${align}`}>
        <h1 className="text-xl font-normal text-slate-900 md:text-2xl">{loc("title", "My students")}</h1>
        {tab === "my" ? (
          <button
            type="button"
            onClick={() => setShowModal(true)}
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
          onClick={() => { setTab("referrals"); setPage(1); }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${tab === "referrals" ? "bg-[#1277BE] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
        >
          {loc("tab_referrals", "My referral students")}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{loc("error", "Failed to load students.")}</div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder={
            isReferralTab
              ? loc("search_name", "Search by name")
              : loc("search", "Search by name or phone")
          }
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-slate-300"
        />
        <span className="text-xs text-slate-600">
          {loc("page", "Page")} {page} / {totalPages}
        </span>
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
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : students.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("name", "Name")}</th>
                  {!isReferralTab ? (
                    <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("phone", "Phone")}</th>
                  ) : null}
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("birth_date", "Date of birth")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("nationality", "Nationality")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("bookings_count", "Bookings")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const dobLabel = formatBirthDateDisplay(
                    student.birth_date,
                    direction === "rtl" ? "ar" : "en",
                  );

                  return (
                    <tr key={`${student.kind || tab}-${student.id}`} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className={`px-3 py-2.5 font-medium text-slate-900 ${align}`}>{student.name}</td>
                      {!isReferralTab ? (
                        <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                          {student.phone || loc("no_phone", "Not set")}
                        </td>
                      ) : null}
                      <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                        {dobLabel || loc("no_dob", "Not set")}
                      </td>
                      <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                        {student.country || loc("no_nationality", "Not set")}
                      </td>
                      <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                        {student.bookings_count ?? 0}
                      </td>
                      <td className={`px-3 py-2.5 ${align}`}>
                        <Link
                          href={studentDetailHref(student)}
                          className="inline-flex items-center justify-center rounded-full border border-slate-300 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-white"
                        >
                          {loc("view", "View")}
                        </Link>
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
              : loc("empty_referrals", "No referral students yet. Share your referral link to get signups.")}
          </div>
        )}
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowModal(false)} />
          <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto overflow-x-visible rounded-3xl bg-white p-6 shadow-xl" dir={direction}>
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
              <div>
                <label className={`mb-1.5 block text-xs text-slate-500 ${align}`}>
                  {loc("phone", "Phone")}{" "}
                  <span className="font-normal text-slate-400">({loc("optional", "optional")})</span>
                </label>
                <CountryPhoneInput
                  country={phoneCountry}
                  onCountryChange={setPhoneCountry}
                  countryOpen={phoneCountryOpen}
                  onCountryOpenChange={setPhoneCountryOpen}
                  value={form.phone}
                  onChange={handleChange("phone")}
                  placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                  isRtl={isRtl}
                />
              </div>
              <input
                type="text"
                placeholder={loc("password", "Password (optional — for student login)")}
                value={form.password}
                onChange={handleChange("password")}
                autoComplete="new-password"
                minLength={8}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-300"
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
              <div>
                <label className={`mb-1.5 block text-xs text-slate-500 ${align}`}>
                  {loc("source", "Student source")}
                </label>
                <input
                  type="text"
                  value={defaultSourceLabel}
                  readOnly
                  disabled
                  className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-600 outline-none"
                />
              </div>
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
    </div>
  );
}
