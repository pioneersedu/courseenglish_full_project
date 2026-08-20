"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import BirthDatePicker from "@/components/shared/birth-date-picker";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import CountrySelect from "@/components/shared/country-select";
import StudentSourceSelect from "@/components/shared/student-source-select";
import CounselorFollowupBookingPanel from "@/components/counselor/counselor-followup-booking-panel";
import CounselorFollowupStudentPanel from "@/components/counselor/counselor-followup-student-panel";
import { AUTH_COUNTRIES, buildFullPhone, matchPhoneCountry } from "@/lib/auth-countries";
import { useCounselorApi, fetchCounselorJson } from "@/lib/counselor-api";
import {
  extendFollowup,
  linkFollowupStudent,
  sendFollowupChecklistMail,
  setFollowupCoursePeriod,
  updateFollowup,
} from "@/lib/counselor-followup-api";
import {
  FOLLOWUP_CHECKLIST,
  FOLLOWUP_MANUAL_STATUSES,
  LEADS_OPTIONS,
  STUDENT_TYPES,
  computeEndDate,
  followupStatusLabel,
  followupStatusLabelsForType,
  followupStatusBorderClass,
  followupStatusSelectedOptionClass,
  followupStatusTextClass,
  followupUpdateAgeClass,
  formatFollowupDate,
  formatFollowupDateTime,
  getFollowupChecklist,
  checklistFieldStatusColorKey,
  isChecklistFieldEnabled,
  isChecklistStepDone,
  isFollowupDateWithinFourWeeks,
  isFollowupDateWithinTwoWeeks,
  leadsLabel,
  leadsOptionClass,
  studentTypeLabel,
} from "@/lib/counselor-followup-status";
import {
  buildCounselorBookingStartUrl,
  stashCounselorBookingStudent,
} from "@/lib/counselor-booking-context";
import { bookingStatusLabel } from "@/lib/counselor-booking-status";
import { formatMoneyAmount } from "@/lib/format";
import { ksaDatetimeLocalToIso, toKsaDatetimeLocalValue } from "@/lib/ksa-time";

const DEFAULT_STATUS = "sent_quotes_ask_choose_pay_initial_fg";

/** Checklist steps with a single "send reminder" email (Yes does not send mail). */
const REMINDER_CHECKLIST_FIELDS = new Set([
  "confirm_initial_pay_to_school",
  "sent_confirmation_visa_to_student",
]);

const COURSE_PERIOD_CHECKLIST_FIELDS = new Set([
  "student_picked_quote",
  "confirmed_price_accommodation",
  "sent_initial_pay_to_team",
]);

const OPEN_BOOKING_STATUSES = new Set([
  "pending",
  "confirmed",
  "confirmed_with_student",
  "confirmed_with_school",
  "ready_for_payment",
  "paid",
]);

const DEFAULT_DISCOUNT_PAY_NOTE = [
  "1- sF - Airport Pickup, paid by:",
  "2- sP - cash 200/FG OR if 50/month if less then 3 months, paid by:",
  "3- sF & sP - Books after student started, paid by:",
  "4- sP - IELST, paid by:",
].join("\n");

function emptyChecklistFields() {
  return Object.fromEntries(FOLLOWUP_CHECKLIST.map((item) => [item.field, ""]));
}

/** Convert ISO/date string to datetime-local input value (Saudi / Asia/Riyadh). */
function toDatetimeLocalValue(value) {
  return toKsaDatetimeLocalValue(value);
}

/** Build school / city / course parts from free-text or linked booking (never an unselected quote). */
function courseIdentityParts(schoolName, bookings = []) {
  const trimmed = String(schoolName || "").trim();
  if (trimmed) {
    const parts = trimmed.split(/\s*-\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 3) {
      return { school: parts[0], city: parts[1], course: parts.slice(2).join(" - ") };
    }
    if (parts.length === 2) {
      return { school: parts[0], city: "", course: parts[1] };
    }
    return { school: parts[0] || trimmed, city: "", course: "" };
  }

  const linked = bookings.find((b) => b.is_linked) || null;
  if (!linked) return { school: "", city: "", course: "" };
  return {
    school: linked.school_name || "",
    city: linked.city_name || "",
    course: linked.course_name || "",
  };
}

/** True when counselor selected a booking or saved a manual course period. */
function hasCoursePeriodSelection(detail) {
  if (detail?.linked_booking_id) return true;
  return detail?.linked_booking_type === "manual";
}

function emptyForm() {
  return {
    name: "",
    phone: "",
    email: "",
    student_type: "self_funded",
    leads: "hot",
    status: DEFAULT_STATUS,
    student_source_id: "",
    school_name: "",
    start_date: "",
    weeks: "",
    notes: "",
    discount_pay_note: DEFAULT_DISCOUNT_PAY_NOTE,
    ...emptyChecklistFields(),
  };
}

function formFromData(data) {
  if (!data) return emptyForm();
  const yesOnlyFields = new Set([
    "student_picked_quote",
    "confirmed_price_accommodation",
    "sent_initial_pay_to_team",
    "confirm_initial_pay_to_school",
    "sent_visa_to_school",
    "sent_final_accommodation_to_student",
    "student_started",
  ]);
  const checklist = Object.fromEntries(
    FOLLOWUP_CHECKLIST.map((item) => {
      let value = data[item.field] || "";
      if (yesOnlyFields.has(item.field)) {
        if (value === "no_need") value = "yes";
        if (value === "no") value = "";
      }
      return [item.field, value];
    }),
  );
  return {
    name: data.name || "",
    phone: data.phone || "",
    email: data.email || "",
    student_type: data.student_type || "self_funded",
    leads: data.leads || "hot",
    status: data.status || DEFAULT_STATUS,
    student_source_id: data.student_source?.id ? String(data.student_source.id) : "",
    school_name: data.school_name || "",
    start_date: data.start_date || "",
    weeks: data.weeks ?? "",
    notes: data.notes || "",
    discount_pay_note: data.discount_pay_note?.trim()
      ? data.discount_pay_note
      : DEFAULT_DISCOUNT_PAY_NOTE,
    ...checklist,
  };
}

export default function CounselorFollowupDetail({ followupId }) {
  const { direction, t, language } = useLocale();
  const toast = useToast();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const router = useRouter();
  const loc = (key, fallback = "") => t(`pages.counselor.followups.${key}`, fallback);

  const { data, loading, error, refetch } = useCounselorApi(
    followupId ? `/counselor/followups/${followupId}` : null,
  );
  const detail = data?.data;
  const { data: sourcesData } = useCounselorApi(
    `/counselor/student-sources?locale=${language || "en"}`,
  );
  const sourceOptions = useMemo(() => {
    const list = Array.isArray(sourcesData?.data) ? sourcesData.data : [];
    const isArabic = language === "ar";
    return list.map((source) => ({
      value: String(source.id),
      label: isArabic ? source.name_ar || source.name : source.name,
    }));
  }, [sourcesData, language]);

  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [linkMode, setLinkMode] = useState("link");
  const [linkForm, setLinkForm] = useState({
    student_user_id: "",
    name: "",
    email: "",
    phone: "",
    birth_date: "",
    country: "",
    student_source_id: "",
  });
  const [linkPhoneCountry, setLinkPhoneCountry] = useState(AUTH_COUNTRIES[0]);
  const [linkPhoneCountryOpen, setLinkPhoneCountryOpen] = useState(false);
  const [showStudentPanel, setShowStudentPanel] = useState(false);
  const [expandedBookingKey, setExpandedBookingKey] = useState("");
  const [editingBookingKey, setEditingBookingKey] = useState("");
  const [editBookingForm, setEditBookingForm] = useState({ start_date: "", weeks: "" });
  const [savingBookingSchedule, setSavingBookingSchedule] = useState(false);
  const [editingLastUpdate, setEditingLastUpdate] = useState(false);
  const [lastUpdateDraft, setLastUpdateDraft] = useState("");
  const [savingLastUpdate, setSavingLastUpdate] = useState(false);
  const [checklistConfirm, setChecklistConfirm] = useState(null);
  const [savingChecklist, setSavingChecklist] = useState(false);
  const [checklistMailModal, setChecklistMailModal] = useState(null);
  const [checklistMailFiles, setChecklistMailFiles] = useState([]);
  /** "initial" | "full" — used for {{payment_type}} on Initial Pay/FG mail */
  const [checklistMailPaymentType, setChecklistMailPaymentType] = useState("initial");
  const [checklistMailAttachItems, setChecklistMailAttachItems] = useState({
    quote: false,
    id: false,
    optional: false,
  });
  const [sendingChecklistMail, setSendingChecklistMail] = useState(false);
  const checklistMailInputRef = useRef(null);
  const [headerMenu, setHeaderMenu] = useState(null);
  const [fieldSaveConfirm, setFieldSaveConfirm] = useState(null);
  const [savingField, setSavingField] = useState(false);
  const [noteSaveConfirm, setNoteSaveConfirm] = useState(null);
  const [savingNote, setSavingNote] = useState(false);
  const [showCoursePeriodModal, setShowCoursePeriodModal] = useState(false);
  const [manualCourseForm, setManualCourseForm] = useState({
    school: "",
    city: "",
    course: "",
    start_date: "",
    weeks: "",
  });
  const [savingCoursePeriod, setSavingCoursePeriod] = useState(false);
  const [selectingBookingKey, setSelectingBookingKey] = useState("");
  const notesRef = useRef(null);
  const discountNotesRef = useRef(null);
  const syncingNoteHeightsRef = useRef(false);
  const savedNotesRef = useRef({ notes: "", discount_pay_note: "" });
  const draftNotesRef = useRef({ notes: "", discount_pay_note: "" });
  const noteSaveConfirmRef = useRef(null);

  const syncNoteHeights = (mode = "content") => {
    const a = notesRef.current;
    const b = discountNotesRef.current;
    if (!a || !b || syncingNoteHeightsRef.current) return;
    syncingNoteHeightsRef.current = true;
    try {
      if (mode === "content") {
        a.style.height = "auto";
        b.style.height = "auto";
        const h = Math.max(a.scrollHeight, b.scrollHeight, 120);
        a.style.height = `${h}px`;
        b.style.height = `${h}px`;
      } else {
        const h = Math.max(a.offsetHeight, b.offsetHeight, 120);
        a.style.height = `${h}px`;
        b.style.height = `${h}px`;
      }
    } finally {
      // Defer unlock so ResizeObserver callbacks from our height writes are ignored.
      requestAnimationFrame(() => {
        syncingNoteHeightsRef.current = false;
      });
    }
  };

  useEffect(() => {
    if (detail) {
      const next = formFromData(detail);
      setForm(next);
      savedNotesRef.current = {
        notes: next.notes || "",
        discount_pay_note: next.discount_pay_note || "",
      };
      draftNotesRef.current = {
        notes: next.notes || "",
        discount_pay_note: next.discount_pay_note || "",
      };
    }
  }, [detail]);

  useEffect(() => {
    draftNotesRef.current = {
      notes: form.notes || "",
      discount_pay_note: form.discount_pay_note || "",
    };
  }, [form.notes, form.discount_pay_note]);

  useEffect(() => {
    noteSaveConfirmRef.current = noteSaveConfirm;
  }, [noteSaveConfirm]);

  useEffect(() => {
    syncNoteHeights("content");
  }, [form.notes, form.discount_pay_note, detail?.id]);

  useEffect(() => {
    if (loading || !detail) return undefined;
    const a = notesRef.current;
    const b = discountNotesRef.current;
    if (!a || !b || typeof ResizeObserver === "undefined") return undefined;

    const ro = new ResizeObserver(() => {
      if (syncingNoteHeightsRef.current) return;
      syncNoteHeights("resize");
    });
    ro.observe(a);
    ro.observe(b);
    syncNoteHeights("content");
    return () => ro.disconnect();
  }, [loading, detail?.id]);

  const statusLabels = useMemo(
    () => followupStatusLabelsForType(form.student_type),
    [form.student_type]
  );

  const checklistConfig = useMemo(
    () => getFollowupChecklist(form.student_type),
    [form.student_type]
  );

  const activeChecklistIndex = useMemo(() => {
    return checklistConfig.findIndex((item) => !isChecklistStepDone(item, form[item.field]));
  }, [checklistConfig, form]);

  const activeChecklistBorderClass = useMemo(
    () => followupStatusBorderClass(form.status),
    [form.status],
  );

  const endPreview = computeEndDate(form.start_date, form.weeks);

  const coursePeriodSelected = useMemo(
    () => hasCoursePeriodSelection(detail),
    [detail?.linked_booking_id, detail?.linked_booking_type],
  );

  const coursePeriodSummary = useMemo(() => {
    if (!coursePeriodSelected) {
      return { segments: [], hasAny: false };
    }
    const { school, city, course } = courseIdentityParts(
      form.school_name,
      detail?.bookings || [],
    );
    const startRaw = form.start_date || "";
    const endRaw = endPreview || detail?.end_date || "";
    const weeksNum =
      form.weeks !== "" && form.weeks !== null && form.weeks !== undefined
        ? String(form.weeks)
        : "";
    const segments = [
      school ? { key: "school", text: school } : null,
      city ? { key: "city", text: city } : null,
      course ? { key: "course", text: course } : null,
      startRaw
        ? {
            key: "start",
            text: formatFollowupDate(startRaw),
            alert: isFollowupDateWithinTwoWeeks(startRaw),
          }
        : null,
      endRaw
        ? {
            key: "end",
            text: formatFollowupDate(endRaw),
            alert: isFollowupDateWithinFourWeeks(endRaw),
          }
        : null,
      weeksNum ? { key: "weeks", text: `${weeksNum} weeks` } : null,
    ].filter(Boolean);

    return {
      segments,
      hasAny: segments.length > 0,
    };
  }, [
    coursePeriodSelected,
    form.school_name,
    form.start_date,
    form.weeks,
    endPreview,
    detail?.bookings,
    detail?.end_date,
  ]);

  const selectableBookings = useMemo(() => {
    const list = Array.isArray(detail?.bookings) ? detail.bookings : [];
    return list
      .filter((b) => b.is_linked || OPEN_BOOKING_STATUSES.has(String(b.status || "")))
      .slice()
      .sort((a, b) => {
        if (!!a.is_linked !== !!b.is_linked) return a.is_linked ? -1 : 1;
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      });
  }, [detail?.bookings]);

  const openCoursePeriodModal = () => {
    const parts = courseIdentityParts(form.school_name, detail?.bookings || []);
    setManualCourseForm({
      school: parts.school || "",
      city: parts.city || "",
      course: parts.course || "",
      start_date: form.start_date || "",
      weeks: form.weeks === "" || form.weeks == null ? "" : String(form.weeks),
    });
    setShowCoursePeriodModal(true);
  };

  const selectCourseBooking = async (booking) => {
    if (!booking?.id || savingCoursePeriod) return;
    const key = `${booking.type}-${booking.id}`;
    setSelectingBookingKey(key);
    setSavingCoursePeriod(true);
    try {
      await setFollowupCoursePeriod(followupId, {
        source: "booking",
        booking_type: booking.type,
        booking_id: booking.id,
      });
      toast.success(loc("course_period_booking_saved", "Booking attached."));
      setShowCoursePeriodModal(false);
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_course_period", "Failed to save course period."));
    } finally {
      setSavingCoursePeriod(false);
      setSelectingBookingKey("");
    }
  };

  const saveManualCoursePeriod = async (event) => {
    event.preventDefault();
    if (savingCoursePeriod) return;
    setSavingCoursePeriod(true);
    try {
      await setFollowupCoursePeriod(followupId, {
        source: "manual",
        school: manualCourseForm.school.trim() || null,
        city: manualCourseForm.city.trim() || null,
        course: manualCourseForm.course.trim() || null,
        start_date: manualCourseForm.start_date || null,
        weeks:
          manualCourseForm.weeks === "" || manualCourseForm.weeks == null
            ? null
            : Number(manualCourseForm.weeks),
      });
      toast.success(loc("course_period_manual_saved", "Course period saved."));
      setShowCoursePeriodModal(false);
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_course_period", "Failed to save course period."));
    } finally {
      setSavingCoursePeriod(false);
    }
  };

  const eventTypeLabel = (type) => {
    const map = {
      created: loc("event_created", "Follow-up created"),
      updated: loc("event_updated", "Fields updated"),
      status_changed: loc("event_status_changed", "Status changed"),
      note_added: loc("event_note_added", "Note added"),
      linked_student: loc("event_linked_student", "Student linked"),
      synced_from_booking: loc("event_synced_from_booking", "Synced from booking"),
      extension_created: loc("event_extension_created", "Extension created"),
      course_period_attached: loc("event_course_period_attached", "Course booking attached"),
      course_period_manual: loc("event_course_period_manual", "Course period set manually"),
    };
    return map[type] || String(type || "").replace(/_/g, " ");
  };

  const fieldLabel = (field) => {
    const checklistItem = checklistConfig.find((c) => c.field === field);
    if (checklistItem) return checklistItem.label;
    const map = {
      name: loc("name", "Name"),
      phone: loc("phone", "Phone"),
      email: loc("email", "Email"),
      status: loc("status", "Status"),
      student_type: loc("student_type", "Student type"),
      school_name: loc("school_course_agreed", "School and course agreed"),
      start_date: loc("start_date", "Start date"),
      end_date: loc("end_date", "End date"),
      weeks: loc("weeks", "Weeks"),
      notes: loc("general_note", "General note"),
      discount_pay_note: loc("discounts_note", "Discounts note"),
      student_user_id: loc("student_account", "Student account"),
      student_source_id: loc("source", "Source"),
      new_followup_id: loc("extension_followup", "Extension follow-up"),
      from_followup_id: loc("from_followup", "From follow-up"),
    };
    return map[field] || String(field || "").replace(/_/g, " ");
  };

  const formatChangeValue = (field, value) => {
    if (value === null || value === undefined || value === "") {
      return loc("empty_value", "Not set");
    }
    if (field === "status") return followupStatusLabel(String(value), statusLabels);
    const checklistItem = checklistConfig.find((c) => c.field === field);
    if (checklistItem) {
      const opt = checklistItem.options.find((o) => o.value === value);
      return opt?.label || String(value).replace(/_/g, " ");
    }
    if (field === "student_type") {
      return STUDENT_TYPES.find((s) => s.value === value)?.label || String(value).replace(/_/g, " ");
    }
    if (field === "leads") {
      return leadsLabel(value);
    }
    return String(value);
  };

  const setField = (field) => (event) => {
    const value = event?.target ? event.target.value : event;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleNoteBlur = (field) => (event) => {
    const related = event.relatedTarget;
    if (related?.closest?.("[data-skip-note-save-confirm]")) return;
    if (noteSaveConfirmRef.current || savingNote) return;

    window.setTimeout(() => {
      if (noteSaveConfirmRef.current || savingNote) return;
      const draft = String(draftNotesRef.current[field] ?? "");
      const saved = String(savedNotesRef.current[field] ?? "");
      if (draft === saved) return;
      setNoteSaveConfirm({
        field,
        draft,
        label: fieldLabel(field),
      });
    }, 0);
  };

  const discardNoteSave = () => {
    if (!noteSaveConfirm || savingNote) return;
    const { field } = noteSaveConfirm;
    const saved = savedNotesRef.current[field] ?? "";
    setForm((prev) => ({ ...prev, [field]: saved }));
    draftNotesRef.current[field] = saved;
    setNoteSaveConfirm(null);
  };

  const confirmNoteSave = async () => {
    if (!noteSaveConfirm || savingNote) return;
    const { field, draft } = noteSaveConfirm;
    setSavingNote(true);
    try {
      await updateFollowup(followupId, { [field]: draft });
      savedNotesRef.current[field] = draft;
      setNoteSaveConfirm(null);
      toast.success(loc("note_saved", "Note saved."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_save", "Failed to save."));
    } finally {
      setSavingNote(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const checklistPayload = Object.fromEntries(
        checklistConfig.map((item) => [item.field, form[item.field] || null]),
      );
      const payload = {
        name: form.name,
        phone: form.phone,
        email: form.email,
        student_type: form.student_type,
        leads: form.leads || "hot",
        student_source_id: form.student_source_id || null,
        school_name: form.school_name,
        weeks: form.weeks === "" ? null : Number(form.weeks),
        start_date: form.start_date || null,
        notes: form.notes,
        discount_pay_note: form.discount_pay_note,
        ...checklistPayload,
      };
      // Only send manual terminal statuses; pipeline is checklist-driven.
      if (FOLLOWUP_MANUAL_STATUSES.includes(form.status)) {
        payload.status = form.status;
      }
      await updateFollowup(followupId, payload);
      toast.success(loc("saved", "Follow-up saved."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_save", "Failed to save."));
    } finally {
      setSaving(false);
    }
  };

  const requestHeaderFieldSave = (field, nextValue, optionLabel) => {
    if (String(form[field] ?? "") === String(nextValue ?? "")) {
      setHeaderMenu(null);
      return;
    }
    setHeaderMenu(null);
    setFieldSaveConfirm({
      field,
      nextValue,
      optionLabel,
    });
  };

  const confirmHeaderFieldSave = async () => {
    if (!fieldSaveConfirm || savingField) return;
    const { field, nextValue } = fieldSaveConfirm;
    setSavingField(true);
    try {
      const payload =
        field === "student_source_id"
          ? { student_source_id: nextValue ? Number(nextValue) : null }
          : { [field]: nextValue };
      await updateFollowup(followupId, payload);
      setForm((prev) => ({ ...prev, [field]: nextValue || "" }));
      setFieldSaveConfirm(null);
      toast.success(loc("checklist_saved", "Checklist updated."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_save", "Failed to save."));
    } finally {
      setSavingField(false);
    }
  };

  const requestChecklistChange = (item, option) => {
    const current = form[item.field] || "";
    if (current === option.value) {
      setChecklistConfirm({
        mode: "clear",
        field: item.field,
        label: item.label,
        optionLabel: option.label,
        nextValue: "",
      });
      return;
    }

    if (item.field === "sent_initial_pay_to_team" && option.value === "yes") {
      setChecklistMailModal({
        field: item.field,
        label: item.label,
        optionLabel: option.label,
        marksYes: true,
      });
      setChecklistMailFiles([]);
      setChecklistMailPaymentType("initial");
      return;
    }

    if (item.field === "want_to_extend" && option.value === "yes") {
      setChecklistConfirm({
        mode: "extend_yes",
        field: item.field,
        label: item.label,
        optionLabel: option.label,
        nextValue: "yes",
      });
      return;
    }

    if (item.field === "want_to_extend" && option.value === "no") {
      setChecklistConfirm({
        mode: "extend_no",
        field: item.field,
        label: item.label,
        optionLabel: option.label,
        nextValue: "no",
      });
      return;
    }

    setChecklistConfirm({
      mode: "set",
      field: item.field,
      label: item.label,
      optionLabel: option.label,
      nextValue: option.value,
    });
  };

  const closeChecklistMailModal = () => {
    if (sendingChecklistMail) return;
    setChecklistMailModal(null);
    setChecklistMailFiles([]);
    setChecklistMailPaymentType("initial");
    setChecklistMailAttachItems({ quote: false, id: false, optional: false });
  };

  const onChecklistMailFilesSelected = (event) => {
    const picked = Array.from(event.target.files || []);
    if (!picked.length) return;
    setChecklistMailFiles((prev) => [...prev, ...picked]);
    event.target.value = "";
  };

  const removeChecklistMailFile = (index) => {
    setChecklistMailFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const sendChecklistMail = async () => {
    if (!checklistMailModal || sendingChecklistMail) return;
    const requireAttach = checklistMailModal.attachmentsRequired !== false;
    if (requireAttach && checklistMailFiles.length < 1) return;
    const selectedItems = Object.entries(checklistMailAttachItems)
      .filter(([, on]) => on)
      .map(([key]) => key);
    if (checklistMailModal.mailAction === "attach" && selectedItems.length < 1) {
      toast.error(loc("error_attach_items", "Choose at least one item: Quote, ID, or Optional."));
      return;
    }
    setSendingChecklistMail(true);
    try {
      await sendFollowupChecklistMail(followupId, {
        field: checklistMailModal.field,
        value: "yes",
        mailAction: checklistMailModal.mailAction,
        fullPay:
          checklistMailModal.field === "sent_initial_pay_to_team"
            ? checklistMailPaymentType === "full"
            : false,
        attachItems: selectedItems,
        attachments: checklistMailFiles,
      });
      if (checklistMailModal.marksYes !== false) {
        setForm((prev) => ({ ...prev, [checklistMailModal.field]: "yes" }));
        toast.success(loc("checklist_mail_sent", "Email sent and checklist updated."));
      } else {
        toast.success(loc("checklist_mail_only_sent", "Email sent."));
      }
      setChecklistMailModal(null);
      setChecklistMailFiles([]);
      setChecklistMailPaymentType("initial");
      setChecklistMailAttachItems({ quote: false, id: false, optional: false });
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_send_mail", "Failed to send email."));
    } finally {
      setSendingChecklistMail(false);
    }
  };

  const confirmChecklistChange = async () => {
    if (!checklistConfirm || savingChecklist) return;
    const { field, nextValue, mode } = checklistConfirm;
    setSavingChecklist(true);
    try {
      if (mode === "extend_yes") {
        await updateFollowup(followupId, { want_to_extend: "yes" });
        setForm((prev) => ({ ...prev, want_to_extend: "yes" }));
        setChecklistConfirm(null);
        const result = await extendFollowup(followupId, {});
        toast.success(loc("extended", "Extension created."));
        router.push(`/counselor/followups/${result.data.id}`);
        return;
      }

      if (mode === "send_reminder") {
        await sendFollowupChecklistMail(followupId, {
          field,
          value: "yes",
          mailAction: checklistConfirm.mailAction || "reminder",
          attachments: [],
        });
        setChecklistConfirm(null);
        toast.success(loc("checklist_reminder_sent", "Reminder email sent."));
        await refetch();
        return;
      }

      await updateFollowup(followupId, { [field]: nextValue || null });
      setForm((prev) => ({ ...prev, [field]: nextValue || "" }));
      setChecklistConfirm(null);
      toast.success(
        mode === "clear"
          ? loc("checklist_cleared", "Checklist value removed.")
          : loc("checklist_saved", "Checklist updated."),
      );
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_save", "Failed to save."));
    } finally {
      setSavingChecklist(false);
    }
  };

  const confirmExtendNoStatus = async (status) => {
    if (!checklistConfirm || savingChecklist) return;
    setSavingChecklist(true);
    try {
      await updateFollowup(followupId, {
        want_to_extend: "no",
        status,
      });
      setForm((prev) => ({ ...prev, want_to_extend: "no", status }));
      setChecklistConfirm(null);
      toast.success(loc("checklist_saved", "Checklist updated."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_save", "Failed to save."));
    } finally {
      setSavingChecklist(false);
    }
  };

  const lastUpdateValue = detail?.last_update_at || detail?.updated_at || "";

  const openEditLastUpdate = () => {
    setLastUpdateDraft(toDatetimeLocalValue(lastUpdateValue));
    setEditingLastUpdate(true);
  };

  const cancelEditLastUpdate = () => {
    setEditingLastUpdate(false);
    setLastUpdateDraft("");
  };

  const saveLastUpdate = async () => {
    if (!lastUpdateDraft) {
      toast.error(loc("error_last_update", "Pick a date and time."));
      return;
    }
    const iso = ksaDatetimeLocalToIso(lastUpdateDraft);
    if (!iso) {
      toast.error(loc("error_last_update", "Pick a date and time."));
      return;
    }
    const pickedMs = new Date(iso).getTime();
    if (pickedMs > Date.now() + 60_000) {
      toast.error(loc("error_last_update_future", "Last update cannot be in the future."));
      return;
    }
    setSavingLastUpdate(true);
    try {
      await updateFollowup(followupId, { last_update_at: iso });
      toast.success(loc("last_update_saved", "Last update saved."));
      cancelEditLastUpdate();
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_last_update_save", "Failed to update last update."));
    } finally {
      setSavingLastUpdate(false);
    }
  };

  const openEditBooking = (booking) => {
    const key = `${booking.type}-${booking.id}`;
    setEditingBookingKey(key);
    setEditBookingForm({
      start_date: booking.start_date || "",
      weeks: booking.weeks ?? "",
    });
  };

  const cancelEditBooking = () => {
    setEditingBookingKey("");
    setEditBookingForm({ start_date: "", weeks: "" });
  };

  const saveEditBooking = async (booking) => {
    if (!editBookingForm.start_date || editBookingForm.weeks === "") {
      toast.error(loc("error_booking_schedule", "Start date and weeks are required."));
      return;
    }
    setSavingBookingSchedule(true);
    try {
      const apiType =
        booking.type === "online_course" || booking.type === "online"
          ? "online_course"
          : "language_course";
      await fetchCounselorJson(`/counselor/bookings/${apiType}/${booking.id}/schedule`, {
        method: "PUT",
        body: JSON.stringify({
          start_date: editBookingForm.start_date,
          weeks: Number(editBookingForm.weeks),
        }),
      });
      toast.success(loc("booking_schedule_saved", "Booking schedule updated."));
      cancelEditBooking();
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_booking_schedule", "Failed to update booking schedule."));
    } finally {
      setSavingBookingSchedule(false);
    }
  };

  const handleLink = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (linkMode === "create") {
        const fullPhone = buildFullPhone(linkForm.phone || form.phone, linkPhoneCountry);
        if (!fullPhone) {
          toast.error(loc("error_phone_for_student", "Phone with country code is required."));
          setSaving(false);
          return;
        }
        await linkFollowupStudent(followupId, {
          mode: "create",
          name: linkForm.name || form.name,
          phone: fullPhone,
          birth_date: linkForm.birth_date || null,
          country: linkForm.country || null,
          student_source_id: Number(linkForm.student_source_id || form.student_source_id),
        });
      } else {
        await linkFollowupStudent(followupId, {
          mode: "link",
          student_user_id: Number(linkForm.student_user_id),
        });
      }
      setShowLink(false);
      toast.success(loc("linked", "Student linked."));
      await refetch();
    } catch (err) {
      toast.error(err?.message || loc("error_link", "Failed to link student."));
    } finally {
      setSaving(false);
    }
  };

  const startBooking = () => {
    if (!detail?.student_user_id) return;
    const student = {
      id: detail.student_user_id,
      name: detail.name,
      email: detail.email,
      phone: detail.phone,
    };
    stashCounselorBookingStudent(student);
    router.push(buildCounselorBookingStartUrl(student));
  };

  const sourceLabel =
    sourceOptions.find((o) => o.value === String(form.student_source_id))?.label ||
    detail?.student_source?.name ||
    "";

  const copyPhoneNumber = async () => {
    const phone = String(form.phone || detail?.phone || "").trim();
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      toast.success(loc("phone_copied", "Phone number copied."));
    } catch {
      toast.error(loc("copy_failed", "Could not copy."));
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">{loc("loading", "Loading…")}</p>;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4" dir={direction}>
        <Link href="/counselor/followups" className="text-sm text-[#1277BE]">
          ← {loc("back", "Back to follow-ups")}
        </Link>
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error?.message || loc("error_detail", "Unable to load follow-up.")}
        </p>
      </div>
    );
  }

  const fieldClass = "w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#1277BE]";
  const sectionClass = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4";

  return (
    <div className="space-y-6" dir={direction}>
      <form onSubmit={handleSave} className="space-y-6">
        <section className={sectionClass}>
          <div className={`flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between ${align}`}>
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="text-xl font-medium text-slate-900 md:text-2xl">{detail.name}</h1>

              {sourceLabel || form.phone || detail.phone ? (
                <div className="flex flex-wrap items-center gap-1 text-sm text-slate-700">
                  {sourceLabel ? (
                    <span>
                      <span className="text-slate-400">{loc("source", "Source")}: </span>
                      {sourceLabel}
                    </span>
                  ) : null}
                  {sourceLabel && (form.phone || detail.phone) ? (
                    <span className="text-slate-400">,</span>
                  ) : null}
                  {form.phone || detail.phone ? (
                    <>
                      <span>
                        <span className="text-slate-400">{loc("phone", "Phone")}: </span>
                        <span className="font-medium" dir="ltr">
                          {form.phone || detail.phone}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={copyPhoneNumber}
                        title={loc("copy_phone", "Copy phone number")}
                        aria-label={loc("copy_phone", "Copy phone number")}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-[#1277BE]"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </>
                  ) : null}
                </div>
              ) : null}

              <div className={`flex flex-wrap items-center gap-1.5 text-sm font-medium ${followupUpdateAgeClass(lastUpdateValue, form.leads || "hot")}`}>
                {editingLastUpdate ? (
                  <>
                    <input
                      type="datetime-local"
                      value={lastUpdateDraft}
                      max={toDatetimeLocalValue(new Date().toISOString())}
                      onChange={(e) => setLastUpdateDraft(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-[#1277BE]"
                    />
                    <button
                      type="button"
                      disabled={savingLastUpdate}
                      onClick={saveLastUpdate}
                      className="rounded-full border border-[#1277BE] px-2 py-0.5 text-[11px] font-medium text-[#1277BE] hover:bg-sky-50 disabled:opacity-60"
                    >
                      {savingLastUpdate ? loc("saving", "Saving…") : loc("save_last_update", "Save")}
                    </button>
                    <button
                      type="button"
                      disabled={savingLastUpdate}
                      onClick={cancelEditLastUpdate}
                      className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-50"
                    >
                      {loc("cancel_edit", "Cancel")}
                    </button>
                  </>
                ) : (
                  <>
                    <span>
                      {loc("last_update", "Last update")}: {formatFollowupDateTime(lastUpdateValue)}
                    </span>
                    <button
                      type="button"
                      onClick={openEditLastUpdate}
                      title={loc("edit_last_update", "Edit last update (for warning color)")}
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-[#1277BE]"
                      aria-label={loc("edit_last_update", "Edit last update")}
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M4 20h4.586a1 1 0 00.707-.293l9.414-9.414a2 2 0 000-2.828l-2.172-2.172a2 2 0 00-2.828 0L4.293 14.707A1 1 0 004 15.414V20z" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              {!detail.student_user_id ? (
                <button
                  type="button"
                  onClick={() => setShowLink(true)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {loc("link_student", "Link / create student")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowStudentPanel((prev) => !prev)}
                  className="rounded-full border border-[#1277BE] px-3 py-1.5 text-xs font-medium text-[#1277BE] hover:bg-sky-50"
                >
                  {showStudentPanel
                    ? loc("hide_student", "Hide")
                    : loc("view_student", "View")}
                </button>
              )}
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    disabled={savingField}
                    onClick={() => setHeaderMenu((m) => (m === "leads" ? null : "leads"))}
                    className={`inline-flex min-w-[4.5rem] items-center justify-between gap-1 rounded-xl border px-2 py-1 text-xs hover:border-slate-300 disabled:opacity-60 ${leadsOptionClass(form.leads || "hot")}`}
                  >
                    <span className="truncate">{leadsLabel(form.leads || "hot")}</span>
                    <span className="opacity-60">▾</span>
                  </button>
                  {headerMenu === "leads" ? (
                    <>
                      <button
                        type="button"
                        aria-label="Close"
                        className="fixed inset-0 z-[40]"
                        onClick={() => setHeaderMenu(null)}
                      />
                      <ul className="absolute end-0 z-[50] mt-1 min-w-[7.5rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                        {LEADS_OPTIONS.map((option) => (
                          <li key={option.value}>
                            <button
                              type="button"
                              onClick={() =>
                                requestHeaderFieldSave("leads", option.value, option.label)
                              }
                              className={`flex w-full px-2.5 py-1.5 text-xs hover:bg-slate-50 ${
                                (form.leads || "hot") === option.value
                                  ? "bg-sky-50 text-[#1277BE]"
                                  : "text-slate-800"
                              } ${align}`}
                            >
                              {option.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
                <div className="relative">
                  <button
                    type="button"
                    disabled={savingField}
                    onClick={() => setHeaderMenu((m) => (m === "type" ? null : "type"))}
                    className="inline-flex min-w-[5.5rem] items-center justify-between gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 hover:border-slate-300 disabled:opacity-60"
                  >
                    <span className="truncate">
                      {studentTypeLabel(form.student_type)}
                    </span>
                    <span className="text-slate-400">▾</span>
                  </button>
                  {headerMenu === "type" ? (
                    <>
                      <button
                        type="button"
                        aria-label="Close"
                        className="fixed inset-0 z-[40]"
                        onClick={() => setHeaderMenu(null)}
                      />
                      <ul className="absolute end-0 z-[50] mt-1 min-w-[9rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                        {STUDENT_TYPES.map((option) => (
                          <li key={option.value}>
                            <button
                              type="button"
                              onClick={() =>
                                requestHeaderFieldSave("student_type", option.value, option.label)
                              }
                              className={`flex w-full px-2.5 py-1.5 text-xs hover:bg-slate-50 ${
                                form.student_type === option.value
                                  ? "bg-sky-50 text-[#1277BE]"
                                  : "text-slate-800"
                              } ${align}`}
                            >
                              {option.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
          <CounselorFollowupStudentPanel
            studentId={detail.student_user_id}
            open={showStudentPanel && !!detail.student_user_id}
          />
        </section>

        <section className={sectionClass}>
          <div className={`flex flex-col gap-3 ${align}`}>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-[1.35rem] leading-snug text-slate-900">
                {loc("status", "Status")}:{" "}
                <span className={`font-bold ${followupStatusTextClass(form.status)}`}>
                  {followupStatusLabel(form.status, statusLabels)}
                </span>
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <p
                  className={`min-w-0 font-medium leading-snug ${
                    coursePeriodSummary.hasAny
                      ? "text-[1.08rem] text-slate-700"
                      : "text-[1.35rem] text-red-600"
                  }`}
                >
                  <span
                    className={`font-normal ${
                      coursePeriodSummary.hasAny ? "text-slate-500" : "text-red-600"
                    }`}
                  >
                    {loc("school_agreed", "school agreed")}:{" "}
                  </span>
                  {coursePeriodSummary.hasAny ? (
                    coursePeriodSummary.segments.map((segment, index) => (
                      <span key={segment.key}>
                        {index > 0 ? <span className="text-slate-400">--</span> : null}
                        <span className={segment.alert ? "font-semibold text-red-600" : undefined}>
                          {segment.text}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="font-normal text-red-600">
                      {loc("course_period_not_selected", "No selected — please select")}
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={openCoursePeriodModal}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:border-[#1277BE] hover:text-[#1277BE]"
                  title={loc("edit_course_period", "Edit course period")}
                  aria-label={loc("edit_course_period", "Edit course period")}
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M4 20h4.586a1 1 0 00.707-.293l9.414-9.414a2 2 0 000-2.828l-2.172-2.172a2 2 0 00-2.828 0L4.293 14.707A1 1 0 004 15.414V20z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {checklistConfig.map((item, index) => {
              const needsCoursePeriod = COURSE_PERIOD_CHECKLIST_FIELDS.has(item.field);
              const enabled =
                isChecklistFieldEnabled(checklistConfig, form, index) &&
                (!needsCoursePeriod || coursePeriodSelected);
              const value = form[item.field] || "";
              const optionValues = (item.options || []).map((o) => o.value);
              const displayOptions = (item.options || []).filter((o) => {
                if (o.value !== "no") return true;
                return !optionValues.includes("no_need");
              });
              const isActive = enabled && index === activeChecklistIndex;
              const isDone = isChecklistStepDone(item, value);
              const selectedOptionClass = followupStatusSelectedOptionClass(
                checklistFieldStatusColorKey(item.field, form.student_type),
              );

              return (
                <div
                  key={item.field}
                  className={`rounded-2xl border px-3 py-2.5 ${
                    isActive
                      ? `bg-white border-2 ${activeChecklistBorderClass}`
                      : enabled
                        ? "border-slate-100 bg-white"
                        : "border-slate-100 bg-slate-50 opacity-50"
                  }`}
                >
                  <p
                    className={`mb-2 text-xs font-medium leading-snug ${
                      isDone || !enabled ? "text-slate-400" : "text-slate-700"
                    } ${align}`}
                  >
                    {item.label}
                  </p>
                  <div className="flex flex-wrap items-center gap-1">
                    {displayOptions.map((o) => {
                      const selected = value === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          disabled={!enabled || savingChecklist}
                          onClick={() => requestChecklistChange(item, o)}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            selected
                              ? selectedOptionClass
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          } ${enabled ? "" : "cursor-not-allowed"}`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                    {REMINDER_CHECKLIST_FIELDS.has(item.field) ? (
                      <button
                        type="button"
                        disabled={!enabled || savingChecklist}
                        onClick={() =>
                          setChecklistConfirm({
                            mode: "send_reminder",
                            field: item.field,
                            label: item.label,
                            optionLabel: loc("send_reminder", "send reminder"),
                            nextValue: "",
                            mailAction: "reminder",
                          })
                        }
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                          enabled ? "" : "cursor-not-allowed"
                        }`}
                      >
                        {loc("send_reminder", "send reminder")}
                      </button>
                    ) : null}
                    {item.field === "confirmed_price_accommodation" ? (
                      <>
                        <button
                          type="button"
                          disabled={!enabled || savingChecklist}
                          onClick={() => {
                            setChecklistMailModal({
                              field: item.field,
                              label: loc("send_email_team", "Send Email Team"),
                              optionLabel: loc("send_email_team", "Send Email Team"),
                              mailAction: "attach",
                              marksYes: false,
                              attachmentsRequired: true,
                            });
                            setChecklistMailFiles([]);
                            setChecklistMailPaymentType("initial");
                            setChecklistMailAttachItems({ quote: false, id: false, optional: false });
                          }}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                            enabled ? "" : "cursor-not-allowed"
                          }`}
                        >
                          {loc("send_email_team", "Send Email Team")}
                        </button>
                        <button
                          type="button"
                          disabled={!enabled || savingChecklist}
                          onClick={() =>
                            setChecklistConfirm({
                              mode: "send_reminder",
                              field: item.field,
                              label: item.label,
                              optionLabel: loc("reminder", "reminder"),
                              nextValue: "",
                              mailAction: "reminder",
                            })
                          }
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                            enabled ? "" : "cursor-not-allowed"
                          }`}
                        >
                          {loc("reminder", "reminder")}
                        </button>
                      </>
                    ) : null}
                    {item.field === "sent_visa_to_school" ? (
                      <>
                        <button
                          type="button"
                          disabled={!enabled || savingChecklist}
                          onClick={() => {
                            setChecklistMailModal({
                              field: item.field,
                              label: loc("send_visa", "send visa"),
                              optionLabel: loc("send_visa", "send visa"),
                              mailAction: "send_visa",
                              marksYes: false,
                            });
                            setChecklistMailFiles([]);
                            setChecklistMailPaymentType("initial");
                          }}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                            enabled ? "" : "cursor-not-allowed"
                          }`}
                        >
                          {loc("send_visa", "send visa")}
                        </button>
                        <button
                          type="button"
                          disabled={!enabled || savingChecklist}
                          onClick={() =>
                            setChecklistConfirm({
                              mode: "send_reminder",
                              field: item.field,
                              label: item.label,
                              optionLabel: loc("reminder", "reminder"),
                              nextValue: "",
                              mailAction: "reminder",
                            })
                          }
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                            enabled ? "" : "cursor-not-allowed"
                          }`}
                        >
                          {loc("reminder", "reminder")}
                        </button>
                      </>
                    ) : null}
                    {item.field === "sent_flight_details_to_school" ? (
                      <button
                        type="button"
                        disabled={!enabled || savingChecklist}
                        onClick={() => {
                          setChecklistMailModal({
                            field: item.field,
                            label: loc("send_to_school_email", "Send to School by Email"),
                            optionLabel: loc("send_to_school_email", "Send to School by Email"),
                            mailAction: "send_to_school",
                            marksYes: false,
                            attachmentsRequired: true,
                          });
                          setChecklistMailFiles([]);
                        }}
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                          enabled ? "" : "cursor-not-allowed"
                        }`}
                      >
                        {loc("send_to_school_email", "Send to School by Email")}
                      </button>
                    ) : null}
                    {item.field === "sent_final_accommodation_to_student" ? (
                      <button
                        type="button"
                        disabled={!enabled || savingChecklist}
                        onClick={() => {
                          setChecklistMailModal({
                            field: item.field,
                            label: loc("request_from_team_email", "Request From Team by Email"),
                            optionLabel: loc("request_from_team_email", "Request From Team by Email"),
                            mailAction: "request_from_team",
                            marksYes: false,
                            attachmentsRequired: false,
                          });
                          setChecklistMailFiles([]);
                        }}
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors border-slate-200 bg-white text-slate-600 hover:border-slate-300 ${
                          enabled ? "" : "cursor-not-allowed"
                        }`}
                      >
                        {loc("request_from_team_email", "Request From Team by Email")}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 sm:items-stretch">
            <label className="flex h-full flex-col space-y-1 text-sm">
              <span className="text-slate-600">{loc("general_note", "General note")}</span>
              <textarea
                ref={notesRef}
                value={form.notes}
                onChange={setField("notes")}
                onBlur={handleNoteBlur("notes")}
                rows={5}
                className={`${fieldClass} min-h-[7.5rem] flex-1 resize-y`}
                placeholder={loc("general_note_placeholder", "General follow-up notes")}
              />
            </label>
            <label className="flex h-full flex-col space-y-1 text-sm">
              <span className="text-slate-600">{loc("discounts_note", "Discounts note")}</span>
              <textarea
                ref={discountNotesRef}
                value={form.discount_pay_note}
                onChange={setField("discount_pay_note")}
                onBlur={handleNoteBlur("discount_pay_note")}
                rows={5}
                className={`${fieldClass} min-h-[7.5rem] flex-1 resize-y text-red-600`}
              />
            </label>
          </div>
        </section>

      </form>

      <section className={sectionClass}>
        <div className={`flex flex-wrap items-center justify-between gap-2 ${align}`}>
          <h2 className="text-lg text-slate-900">{loc("section_bookings", "Bookings & quotations")}</h2>
          {detail.student_user_id ? (
            <button
              type="button"
              onClick={startBooking}
              className="rounded-full bg-[#1277BE] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0f68a8]"
            >
              {loc("add_booking", "Add quote")}
            </button>
          ) : null}
        </div>
        {!detail.student_user_id && (
          <p className="text-sm text-slate-500">{loc("link_to_see_bookings", "Link a student account to see bookings and quotations.")}</p>
        )}
        {detail.student_user_id && (detail.bookings?.length || 0) === 0 && (detail.quotations?.length || 0) === 0 && (
          <p className="text-sm text-slate-500">{loc("no_bookings", "No bookings or quotations yet.")}</p>
        )}
        {(detail.bookings || []).length > 0 && (
          <div className="space-y-2">
            {detail.bookings.map((b) => {
              const key = `${b.type}-${b.id}`;
              const expanded = expandedBookingKey === key;
              const editing = editingBookingKey === key;
              const title =
                b.title ||
                [b.school_name, b.city_name, b.course_name].filter(Boolean).join(" - ") ||
                b.reference_no ||
                b.type;
              const amountLabel =
                b.total_amount != null && b.total_amount !== ""
                  ? `${formatMoneyAmount(b.total_amount, 2)} ${b.display_currency || ""}`.trim()
                  : "—";
              const canEdit = b.can_manage !== false;

              return (
                <div key={key} className="rounded-2xl border border-slate-100 px-4 py-3">
                  <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${align}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{title}</p>
                      {b.reference_no ? (
                        <p className="mt-0.5 text-xs text-slate-400">{b.reference_no}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span>
                        {loc("start_date", "Start date")}: {formatFollowupDate(b.start_date)}
                      </span>
                      <span>
                        {loc("weeks", "Weeks")}: {b.weeks ?? "—"}
                      </span>
                      <span className="font-medium text-slate-800">
                        {loc("total", "Total")}: {amountLabel}
                      </span>
                      <span className="font-medium text-slate-700">
                        {b.status_label || bookingStatusLabel(b.status)}
                      </span>
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={() => (editing ? cancelEditBooking() : openEditBooking(b))}
                          className="rounded-full border border-[#1277BE] px-3 py-1 text-xs font-medium text-[#1277BE] hover:bg-sky-50"
                        >
                          {editing ? loc("cancel_edit", "Cancel") : loc("edit_booking", "Edit")}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setExpandedBookingKey((prev) => (prev === key ? "" : key))}
                        className="rounded-full border border-[#1277BE] px-3 py-1 text-xs font-medium text-[#1277BE] hover:bg-sky-50"
                      >
                        {expanded
                          ? loc("hide_booking", "Hide quote")
                          : loc("view_booking", "View quote")}
                      </button>
                    </div>
                  </div>
                  {editing ? (
                    <form
                      className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_1fr_auto]"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEditBooking(b);
                      }}
                    >
                      <label className="space-y-1 text-sm">
                        <span className="text-slate-600">{loc("start_date", "Start date")}</span>
                        <input
                          type="date"
                          required
                          value={editBookingForm.start_date}
                          onChange={(e) =>
                            setEditBookingForm((prev) => ({ ...prev, start_date: e.target.value }))
                          }
                          className={fieldClass}
                        />
                      </label>
                      <label className="space-y-1 text-sm">
                        <span className="text-slate-600">{loc("weeks", "Weeks")}</span>
                        <input
                          type="number"
                          min="0"
                          max="104"
                          required
                          value={editBookingForm.weeks}
                          onChange={(e) =>
                            setEditBookingForm((prev) => ({ ...prev, weeks: e.target.value }))
                          }
                          className={fieldClass}
                        />
                      </label>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          disabled={savingBookingSchedule}
                          className="rounded-full bg-[#1277BE] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
                        >
                          {savingBookingSchedule
                            ? loc("saving", "Saving…")
                            : loc("save_booking_schedule", "Save schedule")}
                        </button>
                      </div>
                      <p className="sm:col-span-3 text-xs text-slate-500">
                        {loc(
                          "edit_booking_hint",
                          "Changing weeks recalculates the booking total from current course pricing.",
                        )}
                      </p>
                    </form>
                  ) : null}
                  <CounselorFollowupBookingPanel
                    bookings={[b]}
                    schoolName={form.school_name || detail.school_name || b.school_name || ""}
                    open={expanded}
                    onStatusUpdated={refetch}
                  />
                </div>
              );
            })}
          </div>
        )}
        {(detail.quotations || []).length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-slate-700">{loc("quotations", "Quotations")}</h3>
            {detail.quotations.map((q) => (
              <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 px-4 py-3">
                <div>
                  <p className="font-medium text-slate-900">{q.reference_no}</p>
                  <p className="text-xs text-slate-500">{q.school_name || q.status}</p>
                </div>
                <span className="text-sm text-slate-600">{q.total_amount} {q.display_currency}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={sectionClass}>
        <h2 className={`text-lg text-slate-900 ${align}`}>{loc("section_timeline", "Activity timeline")}</h2>
        {(detail.events || []).length === 0 && (
          <p className="text-sm text-slate-500">{loc("no_events", "No activity yet.")}</p>
        )}
        <ul className="space-y-3">
          {(detail.events || []).map((e) => {
            const changeEntries = Object.entries(e.changes || {}).filter(([, diff]) => {
              if (!diff || typeof diff !== "object") return false;
              return String(diff.before ?? "") !== String(diff.after ?? "");
            });

            return (
              <li key={e.id} className="rounded-2xl border border-slate-100 px-4 py-3 text-sm">
                <div className={`flex items-start justify-between gap-4 ${align}`}>
                  <div className="min-w-0 shrink-0">
                    <span className="font-medium text-slate-800">{eventTypeLabel(e.event_type)}</span>
                    {e.actor_name ? (
                      <p className="mt-1 text-xs text-slate-400">{e.actor_name}</p>
                    ) : null}
                  </div>
                  <div className={`min-w-0 flex-1 ${isRtl ? "text-left" : "text-right"}`}>
                    <span className="text-xs text-slate-500">{formatFollowupDateTime(e.created_at)}</span>
                    {e.message ? (
                      <p className="mt-1 text-xs text-slate-600 whitespace-pre-wrap">{e.message}</p>
                    ) : null}
                    {changeEntries.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {changeEntries.map(([field, diff]) => (
                          <li key={`${e.id}-${field}`} className="text-xs text-slate-600">
                            <span className="font-medium text-slate-700">{fieldLabel(field)}:</span>{" "}
                            <span className="text-slate-400">{formatChangeValue(field, diff?.before)}</span>
                            <span className="mx-1 text-slate-300">→</span>
                            <span className="text-slate-800">{formatChangeValue(field, diff?.after)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {showCoursePeriodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-period-modal-title"
          >
            <div className={`flex items-start justify-between gap-3 ${align}`}>
              <div>
                <h2 id="course-period-modal-title" className="text-lg font-medium text-slate-900">
                  {loc("edit_course_period", "Edit course period")}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {loc(
                    "edit_course_period_hint",
                    "Select an open quote or enter the school details manually.",
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={savingCoursePeriod}
                onClick={() => setShowCoursePeriodModal(false)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                {loc("cancel_edit", "Cancel")}
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className={`text-sm font-medium text-slate-800 ${align}`}>
                {loc("select_booking_title", "Open quotes")}
              </h3>
              {!detail?.student_user_id ? (
                <p className="text-sm text-slate-500">
                  {loc("link_to_see_bookings", "Link a student account to see quotes.")}
                </p>
              ) : selectableBookings.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {loc("no_open_bookings", "No open quotes for this student.")}
                </p>
              ) : (
                <div className="space-y-2">
                  {selectableBookings.map((b) => {
                    const key = `${b.type}-${b.id}`;
                    const selecting = selectingBookingKey === key;
                    const amountLabel =
                      b.total_amount != null && b.total_amount !== ""
                        ? `${formatMoneyAmount(b.total_amount, 2)} ${b.display_currency || ""}`.trim()
                        : "—";
                    return (
                      <div
                        key={key}
                        className={`rounded-2xl border px-4 py-3 ${
                          b.is_linked ? "border-[#1277BE] bg-sky-50/50" : "border-slate-100"
                        }`}
                      >
                        <div className={`flex flex-wrap items-start justify-between gap-3 ${align}`}>
                          <div className="min-w-0 flex-1 space-y-1 text-sm">
                            <p className="font-medium text-slate-900">
                              {b.title ||
                                [b.school_name, b.city_name, b.course_name].filter(Boolean).join(" - ") ||
                                b.reference_no ||
                                `#${b.id}`}
                              {b.is_linked ? (
                                <span className="ms-2 text-xs font-medium text-[#1277BE]">
                                  {loc("selected_booking", "Selected")}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-500">
                              {loc("booking_id", "ID")}: {b.reference_no || b.id}
                              {" · "}
                              {loc("total", "Total")}: {amountLabel}
                              {" · "}
                              {b.status_label || bookingStatusLabel(b.status)}
                            </p>
                            <p className="text-xs text-slate-600">
                              {[b.school_name, b.city_name, b.course_name].filter(Boolean).join(" · ") || "—"}
                            </p>
                            <p className="text-xs text-slate-600">
                              {loc("start_date", "Start date")}: {formatFollowupDate(b.start_date)}
                              {" · "}
                              {loc("end_date", "End date")}: {formatFollowupDate(b.end_date)}
                              {" · "}
                              {loc("weeks", "Weeks")}: {b.weeks ?? "—"}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={savingCoursePeriod || !!b.is_linked}
                            onClick={() => selectCourseBooking(b)}
                            className="rounded-full border border-[#1277BE] px-3 py-1.5 text-xs font-medium text-[#1277BE] hover:bg-sky-50 disabled:opacity-50"
                          >
                            {b.is_linked
                              ? loc("selected_booking", "Selected")
                              : selecting
                                ? loc("saving", "Saving…")
                                : loc("select_booking", "Select")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={saveManualCoursePeriod} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <h3 className={`text-sm font-medium text-slate-800 ${align}`}>
                {loc("manual_course_title", "Or enter manually")}
              </h3>
              <p className={`text-xs text-slate-500 ${align}`}>
                {loc(
                  "manual_course_hint",
                  "Use this when the school is not on the website. Saving unlinks any selected quote.",
                )}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">{loc("manual_school", "School name")}</span>
                  <input
                    value={manualCourseForm.school}
                    onChange={(e) =>
                      setManualCourseForm((prev) => ({ ...prev, school: e.target.value }))
                    }
                    className={fieldClass}
                    placeholder={loc("manual_school_placeholder", "School name")}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">{loc("manual_city", "City")}</span>
                  <input
                    value={manualCourseForm.city}
                    onChange={(e) =>
                      setManualCourseForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className={fieldClass}
                    placeholder={loc("manual_city_placeholder", "City")}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">{loc("manual_course", "Course")}</span>
                  <input
                    value={manualCourseForm.course}
                    onChange={(e) =>
                      setManualCourseForm((prev) => ({ ...prev, course: e.target.value }))
                    }
                    className={fieldClass}
                    placeholder={loc("manual_course_placeholder", "Course name")}
                  />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">{loc("start_date", "Start date")}</span>
                  <input
                    type="date"
                    value={manualCourseForm.start_date}
                    onChange={(e) =>
                      setManualCourseForm((prev) => ({ ...prev, start_date: e.target.value }))
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">{loc("weeks", "Weeks")}</span>
                  <input
                    type="number"
                    min="0"
                    max="520"
                    value={manualCourseForm.weeks}
                    onChange={(e) =>
                      setManualCourseForm((prev) => ({ ...prev, weeks: e.target.value }))
                    }
                    className={fieldClass}
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={savingCoursePeriod}
                  onClick={() => setShowCoursePeriodModal(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loc("cancel_edit", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={savingCoursePeriod}
                  className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
                >
                  {savingCoursePeriod && !selectingBookingKey
                    ? loc("saving", "Saving…")
                    : loc("save_manual_course", "Save manual")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {fieldSaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            role="dialog"
            aria-modal="true"
          >
            <h2 className={`text-lg font-medium text-slate-900 ${align}`}>
              {loc("field_confirm_title", "Are you sure you want to save?")}
            </h2>
            <p className={`mt-3 text-sm font-medium text-slate-800 ${align}`}>
              {fieldSaveConfirm.field === "student_type"
                ? loc("fund_type", "Fund type")
                : fieldSaveConfirm.field === "leads"
                  ? loc("leads", "Leads")
                  : loc("source", "Source")}
              <span className="font-normal text-slate-500">
                {" "}
                → {fieldSaveConfirm.optionLabel}
              </span>
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={savingField}
                onClick={() => setFieldSaveConfirm(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {loc("no", "No")}
              </button>
              <button
                type="button"
                disabled={savingField}
                onClick={confirmHeaderFieldSave}
                className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
              >
                {savingField ? loc("saving", "Saving…") : loc("yes", "Yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {noteSaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            role="dialog"
            aria-modal="true"
            data-skip-note-save-confirm=""
          >
            <h2 className={`text-lg font-medium text-slate-900 ${align}`}>
              {loc("note_save_confirm_title", "Do you want to save?")}
            </h2>
            <p className={`mt-3 text-sm text-slate-600 ${align}`}>
              {loc("note_save_confirm_body", "You changed")}{" "}
              <span className="font-medium text-slate-800">{noteSaveConfirm.label}</span>.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                data-skip-note-save-confirm=""
                disabled={savingNote}
                onClick={discardNoteSave}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {loc("no", "No")}
              </button>
              <button
                type="button"
                data-skip-note-save-confirm=""
                disabled={savingNote}
                onClick={confirmNoteSave}
                className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
              >
                {savingNote ? loc("saving", "Saving…") : loc("yes", "Yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {checklistConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            role="dialog"
            aria-modal="true"
          >
            {checklistConfirm.mode === "extend_no" ? (
              <>
                <h2 className={`text-lg font-medium text-slate-900 ${align}`}>
                  {loc("extend_no_title", "Not extending — choose status")}
                </h2>
                <p className={`mt-2 text-sm text-slate-600 ${align}`}>
                  {loc(
                    "extend_no_body",
                    "Select why this follow-up is ending.",
                  )}
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={savingChecklist}
                    onClick={() => confirmExtendNoStatus("finished_or_stopped")}
                    className="rounded-full bg-[#1277BE] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
                  >
                    {loc("finished_or_stopped", "Finished or stopped")}
                  </button>
                  <button
                    type="button"
                    disabled={savingChecklist}
                    onClick={() => confirmExtendNoStatus("lost_or_changed_agent")}
                    className="rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
                  >
                    {loc("lost_or_changed_agent", "Lost or changed agent")}
                  </button>
                  <button
                    type="button"
                    disabled={savingChecklist}
                    onClick={() => setChecklistConfirm(null)}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {loc("cancel", "Cancel")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className={`text-lg font-medium text-slate-900 ${align}`}>
                  {checklistConfirm.mode === "clear"
                    ? loc("checklist_confirm_remove_title", "Remove this value?")
                    : checklistConfirm.mode === "extend_yes"
                      ? loc("extend_yes_title", "Create extension?")
                      : checklistConfirm.mode === "send_reminder"
                        ? loc("checklist_confirm_reminder_title", "Send reminder email?")
                        : loc(
                            "checklist_confirm_set_title",
                            "Are you sure you want to set this?",
                          )}
                </h2>
                {checklistConfirm.mode === "clear" ? (
                  <p className={`mt-2 text-sm text-slate-600 ${align}`}>
                    {loc(
                      "checklist_confirm_remove_body",
                      "Are you sure you want to remove it?",
                    )}
                  </p>
                ) : null}
                {checklistConfirm.mode === "send_reminder" ? (
                  <>
                    <p className={`mt-2 text-sm text-slate-600 ${align}`}>
                      {loc(
                        "checklist_confirm_reminder_body",
                        "This sends the school confirmation email template. It does not mark Yes.",
                      )}
                    </p>
                    <p className={`mt-3 text-sm font-medium text-slate-800 ${align}`}>
                      {checklistConfirm.label}
                    </p>
                  </>
                ) : null}
                {checklistConfirm.mode === "extend_yes" ? (
                  <>
                    <p className={`mt-2 text-sm text-slate-600 ${align}`}>
                      {loc(
                        "extend_yes_body",
                        "This will open a new follow-up and mark the current one completed.",
                      )}
                    </p>
                    <p className={`mt-3 text-sm font-medium text-slate-800 ${align}`}>
                      {checklistConfirm.label}
                      <span className="font-normal text-slate-500">
                        {" "}
                        → {checklistConfirm.optionLabel}
                      </span>
                    </p>
                  </>
                ) : null}
                {checklistConfirm.mode === "clear" ? (
                  <p className={`mt-3 text-sm font-medium text-slate-800 ${align}`}>
                    {checklistConfirm.label}
                  </p>
                ) : null}
                {checklistConfirm.mode === "set" ? (
                  <p className={`mt-3 text-sm font-medium text-slate-800 ${align}`}>
                    {checklistConfirm.label}
                    <span className="font-normal text-slate-500">
                      {" "}
                      → {checklistConfirm.optionLabel}
                    </span>
                  </p>
                ) : null}
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={savingChecklist}
                    onClick={() => setChecklistConfirm(null)}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {loc("no", "No")}
                  </button>
                  <button
                    type="button"
                    disabled={savingChecklist}
                    onClick={confirmChecklistChange}
                    className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
                  >
                    {savingChecklist
                      ? loc("saving", "Saving…")
                      : checklistConfirm.mode === "send_reminder"
                        ? loc("send", "Send")
                        : loc("yes", "Yes")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {checklistMailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
            role="dialog"
            aria-modal="true"
          >
            <h2 className={`text-lg font-medium text-slate-900 ${align}`}>
              {checklistMailModal.label}
            </h2>
            <p className={`mt-2 text-sm text-slate-600 ${align}`}>
              {checklistMailModal.mailAction === "send_visa"
                ? loc(
                    "checklist_mail_visa_attach_hint",
                    "Attach at least one visa file, then send it to the team.",
                  )
                : checklistMailModal.mailAction === "send_to_school"
                  ? loc(
                      "checklist_mail_flight_attach_hint",
                      "Attach the flight details, then send them to the school via the team.",
                    )
                : checklistMailModal.mailAction === "request_from_team"
                  ? loc(
                      "checklist_mail_accommodation_hint",
                      "Optionally attach files, then request final accommodation details from the team.",
                    )
                : checklistMailModal.mailAction === "attach"
                  ? loc(
                      "checklist_mail_price_attach_hint",
                      "Choose items, attach at least one file, then send to the team.",
                    )
                : checklistMailModal.attachmentsRequired === false
                  ? loc(
                      "checklist_mail_optional_attach_hint",
                      "Optionally attach files, then send the reminder email.",
                    )
                  : loc(
                      "checklist_mail_attach_hint",
                      "Attach at least one file, then send the team email.",
                    )}
            </p>

            {checklistMailModal.mailAction === "attach" ? (
              <div className={`mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-700 ${align}`}>
                {[
                  { key: "quote", label: loc("item_quote", "Quote") },
                  { key: "id", label: loc("item_id", "ID") },
                  { key: "optional", label: loc("item_optional", "Optional") },
                ].map((item) => (
                  <label key={item.key} className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!checklistMailAttachItems[item.key]}
                      disabled={sendingChecklistMail}
                      onChange={(e) =>
                        setChecklistMailAttachItems((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#1277BE] focus:ring-[#1277BE]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            ) : null}

            <input
              ref={checklistMailInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={onChecklistMailFilesSelected}
            />

            {checklistMailModal.field === "sent_initial_pay_to_team" ? (
              <div className={`mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-700 ${align}`}>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checklistMailPaymentType === "initial"}
                    disabled={sendingChecklistMail}
                    onChange={() => setChecklistMailPaymentType("initial")}
                    className="h-4 w-4 rounded border-slate-300 text-[#1277BE] focus:ring-[#1277BE]"
                  />
                  <span>{form.student_type === "sponsored" ? loc("initial_fg", "Initial FG") : loc("initial_pay", "Initial Pay")}</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checklistMailPaymentType === "full"}
                    disabled={sendingChecklistMail}
                    onChange={() => setChecklistMailPaymentType("full")}
                    className="h-4 w-4 rounded border-slate-300 text-[#1277BE] focus:ring-[#1277BE]"
                  />
                  <span>{form.student_type === "sponsored" ? loc("full_fg", "Full FG") : loc("full_pay", "Full Pay")}</span>
                </label>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={sendingChecklistMail}
                onClick={() => checklistMailInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                {loc("attachments", "Attachments")}
              </button>
              {checklistMailFiles.length > 0 ? (
                <span className="text-xs text-slate-500">
                  {checklistMailFiles.length}{" "}
                  {loc("files_selected", "file(s)")}
                </span>
              ) : null}
            </div>

            {checklistMailFiles.length > 0 ? (
              <ul className="mt-3 max-h-40 space-y-1.5 overflow-y-auto">
                {checklistMailFiles.map((file, index) => (
                  <li
                    key={`${file.name}-${file.size}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  >
                    <span className="min-w-0 truncate" title={file.name}>
                      {file.name}
                    </span>
                    <button
                      type="button"
                      disabled={sendingChecklistMail}
                      onClick={() => removeChecklistMailFile(index)}
                      className="shrink-0 text-xs text-red-600 hover:underline disabled:opacity-60"
                    >
                      {loc("remove", "Remove")}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={sendingChecklistMail}
                onClick={closeChecklistMailModal}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {loc("cancel", "Cancel")}
              </button>
              {checklistMailModal.attachmentsRequired === false ||
              (checklistMailFiles.length > 0 &&
                (checklistMailModal.mailAction !== "attach" ||
                  Object.values(checklistMailAttachItems).some(Boolean))) ? (
                <button
                  type="button"
                  disabled={sendingChecklistMail}
                  onClick={sendChecklistMail}
                  className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f68a8] disabled:opacity-60"
                >
                  {sendingChecklistMail
                    ? loc("sending", "Sending…")
                    : loc("send", "Send")}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {showLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-xl" dir={direction}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl">{loc("link_title", "Link student account")}</h2>
              <button type="button" onClick={() => setShowLink(false)}>{loc("close", "Close")}</button>
            </div>
            <div className="mb-4 flex gap-2">
              <button type="button" onClick={() => setLinkMode("link")} className={`rounded-full px-3 py-1 text-sm ${linkMode === "link" ? "bg-[#1277BE] text-white" : "bg-slate-100"}`}>
                {loc("mode_link", "Link existing ID")}
              </button>
              <button type="button" onClick={() => setLinkMode("create")} className={`rounded-full px-3 py-1 text-sm ${linkMode === "create" ? "bg-[#1277BE] text-white" : "bg-slate-100"}`}>
                {loc("mode_create", "Create new")}
              </button>
            </div>
            <form onSubmit={handleLink} className="space-y-3">
              {linkMode === "link" ? (
                <input
                  required
                  value={linkForm.student_user_id}
                  onChange={(e) => setLinkForm((p) => ({ ...p, student_user_id: e.target.value }))}
                  placeholder={loc("student_id", "Student user ID")}
                  className={fieldClass}
                />
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={linkForm.name || form.name}
                      onChange={(e) => setLinkForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder={loc("name", "Name")}
                      className={fieldClass}
                    />
                    <CountryPhoneInput
                      country={linkPhoneCountry}
                      onCountryChange={setLinkPhoneCountry}
                      countryOpen={linkPhoneCountryOpen}
                      onCountryOpenChange={setLinkPhoneCountryOpen}
                      value={linkForm.phone || matchPhoneCountry(form.phone).local}
                      onChange={(e) => setLinkForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                      isRtl={isRtl}
                      variant="booking"
                    />
                    <BirthDatePicker value={linkForm.birth_date} onChange={(v) => setLinkForm((p) => ({ ...p, birth_date: v }))} />
                    <CountrySelect value={linkForm.country} onChange={(v) => setLinkForm((p) => ({ ...p, country: v }))} />
                    <div className="sm:col-span-2">
                      <StudentSourceSelect
                        value={linkForm.student_source_id || form.student_source_id}
                        onChange={(value) => setLinkForm((p) => ({ ...p, student_source_id: value }))}
                        placeholder={loc("source", "Student source")}
                      />
                    </div>
                  </div>
                </>
              )}
              <button type="submit" disabled={saving} className="w-full rounded-2xl bg-[#1277BE] px-4 py-3 text-sm font-medium text-white disabled:opacity-60">
                {saving ? loc("saving", "Saving…") : loc("confirm_link", "Confirm")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
