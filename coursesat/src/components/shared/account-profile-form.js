"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faPen, faUser } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { buildAuthUrl, getStoredAuthToken, getStoredAuthTokenType } from "@/lib/auth";
import { fetchAgentJson } from "@/lib/agent-api";
import { fetchCounselorJson } from "@/lib/counselor-api";
import {
  ProfileChangePasswordSheet,
  ProfileChangePhoneSheet,
  ProfileOtpSheet,
  formatProfilePhoneDisplay,
} from "@/components/shared/profile-edit-sheets";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountrySelect from "@/components/shared/country-select";

function scallopedCirclePath(size, bumps = 12, amplitude = 5) {
  const cx = size / 2;
  const cy = size / 2;
  const baseR = size / 2 - 2;
  const points = [];

  for (let i = 0; i < bumps * 2; i += 1) {
    const angle = (i / (bumps * 2)) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? baseR : baseR - amplitude;
    points.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }

  const [start, ...rest] = points;
  return `M ${start[0].toFixed(2)} ${start[1].toFixed(2)} ${rest.map(([x, y]) => `L ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ")} Z`;
}

function ProfileEditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M10.2 2.8l3 3-7.4 7.4H2.8v-3l7.4-7.4Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8.6 4.4l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M3 13.5h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function stripPhonePrefix(phone = "") {
  return String(phone).replace(/^(\+966|966)/, "").trim();
}

function PhonePrefix() {
  return (
    <div className="flex h-full shrink-0 items-center gap-2 border-s border-[#E2E8F0] px-3">
      <Image src="/assets/flags/sa.svg" alt="" width={22} height={16} className="h-4 w-[22px] rounded-sm object-cover" unoptimized />
      <span className="whitespace-nowrap text-[14px] font-medium text-[#102233]" dir="ltr">
        +966
      </span>
      <FontAwesomeIcon icon={faChevronDown} className="text-[10px] text-slate-400" />
    </div>
  );
}

function EditIconButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-full shrink-0 items-center px-4 text-[#0070CD]"
      aria-label="Edit"
    >
      <FontAwesomeIcon icon={faPen} className="text-[13px]" />
    </button>
  );
}

function ProfileField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  isPhone = false,
  showEditIcon = false,
  readOnly = false,
  onEditClick,
  isRtl,
  inputRef,
}) {
  const handleEdit = onEditClick || (() => inputRef?.current?.focus());

  return (
    <div className="space-y-2">
      <label className={`block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
        {label}
      </label>
      <div
        className={`flex h-[52px] items-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(16,34,51,0.04)] ${readOnly ? "" : "transition-all focus-within:border-[#0070CD] focus-within:ring-1 focus-within:ring-[#0070CD]/25"}`}
        dir={isRtl ? "rtl" : "ltr"}
      >
        {isPhone ? <PhonePrefix /> : null}
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={readOnly ? undefined : (event) => onChange(event.target.value)}
          placeholder={placeholder || ""}
          readOnly={readOnly}
          tabIndex={readOnly ? -1 : 0}
          className={`h-full min-w-0 flex-1 bg-transparent px-4 text-[15px] font-normal text-[#102233] placeholder:font-light placeholder:text-slate-400 outline-none ${readOnly ? "cursor-default" : ""} ${isRtl ? "text-right" : "text-left"}`}
          dir={type === "email" || isPhone ? "ltr" : "auto"}
        />
        {showEditIcon ? <EditIconButton onClick={handleEdit} /> : null}
      </div>
    </div>
  );
}

function ProfileAvatar({ preview, mobile, onEditClick, fileRef, onChange }) {
  const size = mobile ? 104 : 128;
  const iconSize = mobile ? 46 : 52;

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} dir="ltr">
      {mobile ? (
        <svg
          className="absolute inset-0 h-full w-full drop-shadow-[0_4px_14px_rgba(16,34,51,0.1)]"
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
        >
          <path d={scallopedCirclePath(size, 24, 2.8)} fill="white" />
        </svg>
      ) : (
        <div className="absolute inset-0 rounded-full border border-slate-200 bg-white shadow-sm" />
      )}

      <div className="absolute inset-[10px] flex items-center justify-center overflow-hidden rounded-full bg-white">
        {preview ? (
          <img loading="lazy" decoding="async" src={preview} alt="avatar" className="h-full w-full object-cover" />
        ) : (
          <FontAwesomeIcon
            icon={faUser}
            className="text-[#C5D0DC]"
            style={{ fontSize: iconSize }}
          />
        )}
      </div>

      <button
        type="button"
        onClick={onEditClick}
        className="absolute -bottom-0.5 -right-0.5 z-10 grid h-[34px] w-[34px] place-items-center rounded-full border-[2.5px] border-white bg-[#0070CD] text-white shadow-[0_3px_10px_rgba(0,112,205,0.35)] md:h-9 md:w-9"
      >
        <ProfileEditIcon />
      </button>
      <input ref={fileRef} type="file" className="hidden" accept="image/*" onChange={onChange} />
    </div>
  );
}

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  password_confirmation: "",
  birth_date: "",
  gender: "",
  country: "",
  city: "",
  address: "",
  postal_code: "",
  national_id: "",
  alt_phone: "",
  bank_account_name: "",
  bank_name: "",
  bank_account_number: "",
  bank_iban: "",
  bank_swift_code: "",
};

export default function AccountProfileForm({ variant = "student" }) {
  const { direction, language, t } = useLocale();
  const toast = useToast();
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const isDesktop = useIsDesktop(false);
  const isAgent = variant === "agent";
  const isCounselor = variant === "counselor";
  const localeKey = isAgent
    ? "pages.agent.profile"
    : isCounselor
      ? "pages.counselor.profile"
      : "pages.student.profile";
  const loc = (key, fallback = "") => t(`${localeKey}.${key}`, fallback);
  const fileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [phoneSheetOpen, setPhoneSheetOpen] = useState(false);
  const [otpSheetOpen, setOtpSheetOpen] = useState(false);
  const [passwordSheetOpen, setPasswordSheetOpen] = useState(false);
  const [pendingPhone, setPendingPhone] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [profileMeta, setProfileMeta] = useState({});
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    let ignore = false;

    async function loadMe() {
      try {
        let user = {};
        if (isAgent) {
          const json = await fetchAgentJson("/agent/me");
          user = json?.data || {};
        } else if (isCounselor) {
          const json = await fetchCounselorJson("/counselor/me");
          user = json?.data || {};
        } else {
          const token = getStoredAuthToken();
          const tokenType = getStoredAuthTokenType();
          if (!token) {
            setLoading(false);
            return;
          }
          const res = await fetch(buildAuthUrl("/student/me"), {
            headers: {
              Accept: "application/json",
              Authorization: `${tokenType} ${token}`,
            },
            cache: "no-store",
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json?.message || "Failed");
          user = json?.data || {};
        }

        if (ignore) return;

        setProfileMeta(user);
        setForm((prev) => ({
          ...prev,
          name: user.name || "",
          email: user.email || "",
          phone: stripPhonePrefix(user.phone || ""),
          birth_date: user.birth_date || "",
          gender: user.gender || "",
          country: user.nationality || user.country || "",
          city: user.city || "",
          address: user.address || "",
          postal_code: user.postal_code || "",
          national_id: user.national_id || "",
          alt_phone: stripPhonePrefix(user.alt_phone || ""),
          bank_account_name: user.bank_account_name || "",
          bank_name: user.bank_name || "",
          bank_account_number: user.bank_account_number || "",
          bank_iban: user.bank_iban || "",
          bank_swift_code: user.bank_swift_code || "",
        }));
        setAvatarPreview(user.avatar || "");
      } catch {
        if (!ignore) toast.error(loc("error", "Something went wrong"));
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadMe();
    return () => {
      ignore = true;
    };
    // Load once per role — do not depend on translators (they change every render and reset the form).
  }, [isAgent, isCounselor]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const buildPayload = (overrides = {}) => {
    const phone = overrides.phone ?? form.phone;
    const altPhone = overrides.alt_phone ?? form.alt_phone;
    const payload = {
      ...form,
      ...overrides,
      phone: phone ? `+966${String(phone).replace(/^\+966/, "")}` : "",
      alt_phone: altPhone ? `+966${String(altPhone).replace(/^\+966/, "")}` : "",
      nationality: overrides.country ?? overrides.nationality ?? form.country,
    };
    delete payload.password;
    delete payload.password_confirmation;
    delete payload.current_password;
    return payload;
  };

  const buildFormData = (payload, passwordFields = {}) => {
    const fd = new FormData();
    Object.entries({ ...payload, ...passwordFields }).forEach(([key, value]) => {
      if (value == null || value === "") return;
      fd.append(key, String(value));
    });
    if (avatarFile) {
      fd.append("avatar", avatarFile);
    }
    return fd;
  };

  const profileApiError = (json) => {
    if (json?.errors?.current_password?.[0]) {
      return loc("current_password_invalid", "Current password is incorrect.");
    }
    if (json?.errors?.password?.[0]) {
      return json.errors.password[0];
    }
    const firstError = json?.errors
      ? Object.values(json.errors).flat().find(Boolean)
      : null;
    return firstError || json?.message || loc("error", "Something went wrong");
  };

  const persistProfile = async (overrides = {}) => {
    const payload = buildPayload(overrides);
    const passwordFields = overrides.password
      ? {
          password: overrides.password,
          password_confirmation: overrides.password_confirmation,
          current_password: overrides.current_password,
        }
      : {};

    if (isAgent) {
      try {
        const json = await fetchAgentJson("/agent/profile", {
          method: "POST",
          body: JSON.stringify({ ...payload, ...passwordFields }),
        });
        return json?.data || {};
      } catch (err) {
        throw new Error(profileApiError(err.body || {}));
      }
    }

    if (isCounselor) {
      try {
        const json = await fetchCounselorJson("/counselor/profile", {
          method: "POST",
          body: JSON.stringify({ ...payload, ...passwordFields }),
        });
        return json?.data || {};
      } catch (err) {
        throw new Error(profileApiError(err.body || {}));
      }
    }

    const token = getStoredAuthToken();
    const tokenType = getStoredAuthTokenType();
    const useFormData = Boolean(avatarFile);
    const res = await fetch(buildAuthUrl("/student/profile"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(useFormData ? {} : { "Content-Type": "application/json" }),
        Authorization: `${tokenType} ${token}`,
      },
      body: useFormData
        ? buildFormData(payload, passwordFields)
        : JSON.stringify({ ...payload, ...passwordFields }),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      throw new Error(profileApiError(json));
    }
    localStorage.setItem("auth_user", JSON.stringify(json.data));
    return json?.data || {};
  };

  const applyUserToForm = (user) => {
    setProfileMeta(user);
    setForm((prev) => ({
      ...prev,
      name: user.name || prev.name,
      email: user.email || prev.email,
      phone: stripPhonePrefix(user.phone || ""),
      birth_date: user.birth_date || prev.birth_date,
      gender: user.gender || prev.gender,
      country: user.nationality || user.country || prev.country,
      city: user.city || prev.city,
      address: user.address || prev.address,
      postal_code: user.postal_code || prev.postal_code,
      national_id: user.national_id || prev.national_id,
      alt_phone: stripPhonePrefix(user.alt_phone || ""),
    }));
    if (user.avatar) setAvatarPreview(user.avatar);
  };

  const handlePhoneSubmit = (phone) => {
    setPendingPhone(phone);
    setPhoneSheetOpen(false);
    setOtpSheetOpen(true);
  };

  const handleOtpVerify = async () => {
    setSheetLoading(true);
    try {
      const user = await persistProfile({ phone: pendingPhone });
      applyUserToForm(user);
      setOtpSheetOpen(false);
      setPendingPhone("");
      toast.success(loc("phone_updated", "Mobile number updated successfully"));
    } catch (err) {
      toast.error(err?.message || loc("error", "Something went wrong"));
    } finally {
      setSheetLoading(false);
    }
  };

  const handlePasswordSubmit = async ({ currentPassword, newPassword, confirmPassword }) => {
    setSheetLoading(true);
    try {
      await persistProfile({
        password: newPassword,
        password_confirmation: confirmPassword,
        current_password: currentPassword,
      });
      setPasswordSheetOpen(false);
      toast.success(loc("password_updated", "Password updated successfully"));
    } finally {
      setSheetLoading(false);
    }
  };

  const onAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setSaving(true);

    try {
      const user = await persistProfile();
      applyUserToForm(user);
      setAvatarFile(null);
      toast.success(loc("success", "Profile updated successfully"));
    } catch (err) {
      toast.error(err?.message || loc("error", "Something went wrong"));
    } finally {
      setSaving(false);
    }
  };

  const showBankSection = isAgent
    ? true
    : Boolean(profileMeta.has_commission_balance || Number(profileMeta.commission_balance) > 0);

  if (loading) {
    return <div className="py-12 text-center text-slate-500">...</div>;
  }

  const maskedPlaceholder = "••••••••••••••••";

  return (
    <div className={`${isDesktop ? "space-y-6" : "space-y-4"}`} dir={direction}>
      <section className={`hidden md:block ${isRtl ? "text-right" : "text-left"}`}>
        <h1 className="text-3xl font-semibold text-[#102233]">{loc("title", "Profile")}</h1>
        <p className="mt-1 text-lg text-slate-500">{loc("subtitle", "Manage your account information.")}</p>
      </section>

      <form
        onSubmit={submit}
        className="space-y-5 rounded-3xl border-none bg-transparent p-0 md:space-y-8 md:border md:border-slate-200 md:bg-white md:p-6"
      >
        <div className={`flex flex-col items-center justify-center ${isDesktop ? "pb-2 pt-4" : "pb-1 pt-1"}`}>
          <ProfileAvatar
            preview={avatarPreview}
            mobile={!isDesktop}
            onEditClick={() => fileRef.current?.click()}
            fileRef={fileRef}
            onChange={onAvatarChange}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          <ProfileField label={loc("name", "Name")} value={form.name} onChange={(v) => setField("name", v)} isRtl={isRtl} />
          <ProfileField label={loc("email", "Email")} value={form.email} onChange={(v) => setField("email", v)} type="email" isRtl={isRtl} />
          <ProfileField
            label={loc("phone", "Phone")}
            value={form.phone}
            onChange={() => {}}
            isPhone
            readOnly
            showEditIcon
            onEditClick={() => setPhoneSheetOpen(true)}
            isRtl={isRtl}
          />
          <ProfileField
            label={loc("password", "Password")}
            value={maskedPlaceholder}
            onChange={() => {}}
            type="text"
            readOnly
            showEditIcon
            onEditClick={() => setPasswordSheetOpen(true)}
            isRtl={isRtl}
          />
          <div className="space-y-2">
            <BirthDatePicker
              variant="profile"
              label={loc("birth_date", "Birth date")}
              value={form.birth_date}
              onChange={(value) => setField("birth_date", value)}
              placeholder={loc("birth_date_placeholder", isArabic ? "يوم / شهر / سنة" : "Select date of birth")}
            />
          </div>

          <div className="space-y-2">
            <label className={`block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
              {loc("gender", "Gender")}
            </label>
            <div className="relative" dir={isRtl ? "rtl" : "ltr"}>
              <select
                value={form.gender}
                onChange={(event) => setField("gender", event.target.value)}
                className={`h-[52px] w-full appearance-none rounded-2xl border border-[#E2E8F0] bg-white px-4 pe-10 text-[15px] font-normal text-[#102233] shadow-[0_1px_3px_rgba(16,34,51,0.04)] outline-none transition-all focus:border-[#0070CD] focus:ring-1 focus:ring-[#0070CD]/25 ${isRtl ? "text-right" : "text-left"} ${form.gender ? "" : "text-slate-400"}`}
              >
                <option value="">{loc("gender_placeholder", "Select gender")}</option>
                <option value="male">{loc("male", "Male")}</option>
                <option value="female">{loc("female", "Female")}</option>
              </select>
              <FontAwesomeIcon
                icon={faChevronDown}
                className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-[12px] text-slate-400"
              />
            </div>
          </div>

          <div className="space-y-2">
            <CountrySelect
              variant="profile"
              label={loc("nationality", variant === "student" ? "Nationality" : "Country")}
              value={form.country}
              onChange={(value) => setField("country", value)}
              placeholder={loc("nationality_placeholder", "Select nationality")}
            />
          </div>
          <ProfileField
            label={loc("city", "City")}
            value={form.city}
            onChange={(v) => setField("city", v)}
            placeholder={loc("city_placeholder", isArabic ? "أدخل مدينتك" : "Enter your city")}
            isRtl={isRtl}
          />
          <ProfileField
            label={loc("address", "Address")}
            value={form.address}
            onChange={(v) => setField("address", v)}
            placeholder={loc("address_placeholder", isArabic ? "أدخل عنوانك" : "Enter your address")}
            isRtl={isRtl}
          />
          <ProfileField
            label={loc("postal_code", "Postal code")}
            value={form.postal_code}
            onChange={(v) => setField("postal_code", v)}
            placeholder={loc("postal_code_placeholder", isArabic ? "أدخل الرمز البريدي" : "Enter postal code")}
            isRtl={isRtl}
          />
          <ProfileField
            label={loc("national_id", "National ID")}
            value={form.national_id}
            onChange={(v) => setField("national_id", v)}
            placeholder={loc("national_id_placeholder", isArabic ? "أدخل رقم هويتك" : "Enter your ID number")}
            isRtl={isRtl}
          />
          <ProfileField
            label={loc("alt_phone", "Alternative phone")}
            value={form.alt_phone}
            onChange={(v) => setField("alt_phone", v)}
            isPhone
            isRtl={isRtl}
          />
        </div>

        {showBankSection ? (
          <div className="space-y-5 border-t border-slate-100 pt-6">
            <h3 className={`text-lg font-semibold text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>{loc("bank_details", "Bank details for payouts")}</h3>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <ProfileField label={loc("bank_account_name", "Account holder name")} value={form.bank_account_name} onChange={(v) => setField("bank_account_name", v)} isRtl={isRtl} />
              <ProfileField label={loc("bank_name", "Bank name")} value={form.bank_name} onChange={(v) => setField("bank_name", v)} isRtl={isRtl} />
              <ProfileField label={loc("bank_account_number", "Account number")} value={form.bank_account_number} onChange={(v) => setField("bank_account_number", v)} isRtl={isRtl} />
              <ProfileField label={loc("bank_iban", "IBAN")} value={form.bank_iban} onChange={(v) => setField("bank_iban", v)} isRtl={isRtl} />
              <ProfileField label={loc("bank_swift_code", "SWIFT / BIC")} value={form.bank_swift_code} onChange={(v) => setField("bank_swift_code", v)} isRtl={isRtl} />
            </div>
          </div>
        ) : null}

        <div className="pt-2 md:pt-4">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#0070CD] px-8 py-4 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#005EB3] disabled:opacity-60 md:w-auto md:rounded-xl md:py-3.5"
          >
            {saving ? "..." : loc("save", "Save changes")}
          </button>
        </div>
      </form>

      <ProfileChangePhoneSheet
        open={phoneSheetOpen}
        onClose={() => setPhoneSheetOpen(false)}
        initialPhone={form.phone}
        onSubmit={handlePhoneSubmit}
        loading={sheetLoading}
        loc={loc}
      />

      <ProfileOtpSheet
        open={otpSheetOpen}
        onClose={() => {
          setOtpSheetOpen(false);
          setPendingPhone("");
        }}
        phoneDisplay={formatProfilePhoneDisplay(pendingPhone || form.phone)}
        onVerify={handleOtpVerify}
        loading={sheetLoading}
        loc={loc}
        otpEnabled={false}
      />

      <ProfileChangePasswordSheet
        open={passwordSheetOpen}
        onClose={() => setPasswordSheetOpen(false)}
        onSubmit={handlePasswordSubmit}
        loading={sheetLoading}
        loc={loc}
      />
    </div>
  );
}
