"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import {
  FooterPriceDisplay,
  Price,
  SummaryRow,
  formatDisplayDate,
} from "@/components/mobile/institute-booking-ui";
import { fetchBookingDetail } from "@/lib/language-course-booking-api";
import { enrichBookingDiscountLines } from "@/lib/booking-discount-lines";
import { pickBookingImage } from "@/lib/student-media";
import { bookingReference } from "@/lib/student-booking-url";
import { formatAccommodationSummaryLabel } from "@/lib/institute-accommodation-label";

function parseBookingDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = String(dateStr).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function CopyButton({ value, label }) {
  const copy = useCallback(async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
    } catch {
      // ignore
    }
  }, [value]);

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0070CD] transition active:opacity-70"
      title={label}
    >
      <FontAwesomeIcon icon={faCopy} className="h-4 w-4" />
    </button>
  );
}

function SectionTitle({ children, isRtl }) {
  return (
    <h2 className={`mb-3 text-[16px] font-bold text-[#0070CD] ${isRtl ? "text-right" : "text-left"}`}>
      {children}
    </h2>
  );
}

function InfoCard({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-[#E8ECF1] bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(16,34,51,0.04)] ${className}`}>
      {children}
    </div>
  );
}

function accommodationSubtitle(acc, isArabic) {
  if (!acc) return null;
  const features = isArabic
    ? (acc.features_ar?.length ? acc.features_ar : acc.features)
    : acc.features;
  if (Array.isArray(features) && features.length) {
    return features.filter(Boolean).join(" - ");
  }
  const parts = isArabic
    ? [acc.bedroom_type_ar || acc.bedroom_type, acc.bathroom_type_ar || acc.bathroom_type, acc.meal_plan_ar || acc.meal_plan]
    : [acc.bedroom_type, acc.bathroom_type, acc.meal_plan];
  return parts.map((item) => String(item || "").trim()).filter(Boolean).join(" - ") || null;
}

function BankCard({ bank, isArabic, isRtl, loc }) {
  const name = isArabic ? bank.ar_name || bank.name : bank.name || bank.ar_name;
  const beneficiary = isArabic ? bank.ar_beneficiary || bank.beneficiary : bank.beneficiary || bank.ar_beneficiary;

  return (
    <div className="rounded-2xl border border-[#E8ECF1] bg-white p-4 shadow-[0_2px_10px_rgba(16,34,51,0.04)]">
      <div className={`mb-4 flex items-center gap-3 ${isRtl ? "flex-row-reverse" : ""}`}>
        {bank.logo_url ? (
          <Image
            src={bank.logo_url}
            alt={name || "Bank"}
            width={48}
            height={48}
            className="h-12 w-12 rounded-xl object-contain"
            unoptimized
          />
        ) : (
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#0070CD] text-xs font-bold text-white">
            {(bank.logo_text || name || "B").slice(0, 2).toUpperCase()}
          </div>
        )}
        <p className={`flex-1 text-[15px] font-semibold text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
          {name}
        </p>
      </div>

      <div className="space-y-3">
        {beneficiary ? (
          <div className={`flex items-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`} dir="ltr">
            <CopyButton value={beneficiary} label={loc("copy", "Copy")} />
            <div className={`min-w-0 flex-1 ${isRtl ? "text-right" : "text-left"}`} dir={isRtl ? "rtl" : "ltr"}>
              <p className="text-[11px] text-[#94A3B8]">{loc("beneficiary", "Beneficiary")}</p>
              <p className="text-[14px] font-medium text-[#102233]">{beneficiary}</p>
            </div>
          </div>
        ) : null}

        {bank.account_number ? (
          <div className={`flex items-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`} dir="ltr">
            <CopyButton value={bank.account_number} label={loc("copy", "Copy")} />
            <div className={`min-w-0 flex-1 ${isRtl ? "text-right" : "text-left"}`} dir={isRtl ? "rtl" : "ltr"}>
              <p className="text-[11px] text-[#94A3B8]">{loc("account", "Account")}</p>
              <p className="text-[14px] font-medium text-[#102233]" dir="ltr">
                {bank.account_number}
              </p>
            </div>
          </div>
        ) : null}

        {bank.iban ? (
          <div className={`flex items-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`} dir="ltr">
            <CopyButton value={bank.iban} label={loc("copy", "Copy")} />
            <div className={`min-w-0 flex-1 ${isRtl ? "text-right" : "text-left"}`} dir={isRtl ? "rtl" : "ltr"}>
              <p className="text-[11px] text-[#94A3B8]">IBAN</p>
              <p className="break-all text-[14px] font-medium text-[#102233]" dir="ltr">
                {bank.iban}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function MobileStudentBookingDetails({ reference }) {
  const { direction, language, t } = useLocale();
  const { activeCurrency } = useCurrency();
  const isArabic = language === "ar";
  const isRtl = direction === "rtl";
  const textAlign = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.student.confirmation.${key}`, fallback);
  const bookingsLoc = (key, fallback = "") => t(`pages.student.bookings.${key}`, fallback);

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const detail = await fetchBookingDetail(reference);
        if (!ignore) setBooking(detail);
      } catch (err) {
        if (!ignore) {
          setError(err?.message || t("pages.student.bookings.load_error", "Failed to load booking."));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    if (reference) load();
    return () => {
      ignore = true;
    };
  }, [reference, t]);

  const currency = booking?.currency || "SAR";
  const bookingId = bookingReference(booking) || reference;
  const schoolName = isArabic
    ? booking?.school_ar_name || booking?.school_name
    : booking?.school_name || booking?.school_ar_name;
  const location = isArabic
    ? [booking?.country_ar_name, booking?.city_ar_name].filter(Boolean).join(" ، ")
    : [booking?.country_name, booking?.city_name].filter(Boolean).join(", ");
  const imageSrc = pickBookingImage(booking);

  const feeLines = useMemo(
    () => (Array.isArray(booking?.fee_lines) ? booking.fee_lines : []),
    [booking],
  );
  const discountLines = useMemo(
    () => enrichBookingDiscountLines(booking),
    [booking],
  );
  const itemDiscounts = discountLines.filter((line) => !line.is_summary);
  const summaryDiscount = discountLines.find((line) => line.is_summary);
  const total = booking?.final_price ?? booking?.total ?? 0;
  const subtotal = booking?.subtotal ?? booking?.original_price ?? total;
  const hasDiscount = itemDiscounts.length > 0 || summaryDiscount || (booking?.total_discount > 0);

  const courseTitle = isArabic
    ? booking?.course_ar_name || booking?.course_name
    : booking?.course_name || booking?.course_ar_name;
  const formattedStartDate = formatDisplayDate(parseBookingDate(booking?.start_date), isArabic);
  const weeks = booking?.weeks ?? 0;
  const acc = booking?.accommodation;
  const accTitle = acc ? formatAccommodationSummaryLabel(acc, isArabic) : null;
  const accSubtitle = accommodationSubtitle(acc, isArabic);
  const pickupService = booking?.services?.find((s) => s.key === "pickup");
  const otherServices = booking?.services?.filter((s) => s.key !== "pickup") || [];
  const banks = Array.isArray(booking?.payment_banks) ? booking.payment_banks : [];

  if (loading) {
    return <div className="py-12 text-center text-slate-500">...</div>;
  }

  if (error || !booking) {
    return (
      <div className="rounded-2xl bg-white px-6 py-10 text-center shadow-[0_2px_12px_rgba(16,34,51,0.06)]">
        <p className="text-sm text-[#EF4444]">{error || bookingsLoc("not_found", "Booking not found.")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4" dir={direction}>
      <InfoCard>
        <div className="flex items-center justify-between" dir="ltr">
          {isRtl ? (
            <>
              <CopyButton value={bookingId} label={loc("copy_booking", "Copy booking number")} />
              <p className={`flex-1 text-[14px] font-medium text-[#102233] ${textAlign}`}>
                {loc("booking_no", "Booking #")}
                <span className="mx-1" dir="ltr">
                  {bookingId}
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="flex-1 text-[14px] font-medium text-[#102233]">
                {loc("booking_no", "Booking #")}
                <span className="mx-1">{bookingId}</span>
              </p>
              <CopyButton value={bookingId} label={loc("copy_booking", "Copy booking number")} />
            </>
          )}
        </div>
      </InfoCard>

      <InfoCard>
        <p className={`text-[14px] text-[#102233] ${textAlign}`}>
          <span className="text-[#94A3B8]">{loc("start_date_label", "Start Date")} : </span>
          <span className="font-medium" dir="ltr">
            {formattedStartDate}
          </span>
        </p>
      </InfoCard>

      <InfoCard className="p-0">
        <div className="flex items-start gap-3 p-4" dir="ltr">
          {isRtl ? (
            <>
              <div className={`min-w-0 flex-1 ${textAlign}`}>
                <h3 className="text-[15px] font-semibold leading-snug text-[#102233]">{schoolName || "-"}</h3>
                <p className="mt-1 text-[12px] text-[#94A3B8]">{location || "-"}</p>
              </div>
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <img loading="lazy" decoding="async"
                  src={imageSrc}
                  alt={schoolName || "School"}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/hero.png";
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <img loading="lazy" decoding="async"
                  src={imageSrc}
                  alt={schoolName || "School"}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/hero.png";
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold leading-snug text-[#102233]">{schoolName || "-"}</h3>
                <p className="mt-1 text-[12px] text-[#94A3B8]">{location || "-"}</p>
              </div>
            </>
          )}
        </div>
      </InfoCard>

      <div>
        <SectionTitle isRtl={isRtl}>{loc("price_summary", "Price Summary")}</SectionTitle>
        <InfoCard className="p-5">
          <div className="space-y-3 text-[14px] text-[#102233]">
            {feeLines.map((line) => {
              const label = isArabic ? line.ar_label || line.label : line.label || line.ar_label;
              const detail = isArabic ? line.ar_detail || line.detail : line.detail || line.ar_detail;
              const rowLabel = detail ? (
                <>
                  {label}
                  <span className="mt-0.5 block text-xs font-normal text-[#94A3B8]">{detail}</span>
                </>
              ) : (
                label
              );
              return (
                <SummaryRow key={line.key || label} isRtl={isRtl} label={rowLabel}>
                  <Price activeCurrency={activeCurrency} value={Math.abs(line.amount)} currency={currency} size="sm" />
                </SummaryRow>
              );
            })}

            {itemDiscounts.map((line) => {
              const label = isArabic ? line.ar_label || line.label : line.label || line.ar_label;
              return (
                <SummaryRow key={line.key || label} isRtl={isRtl} className="text-[#10B981]" label={label}>
                  <span className="inline-flex items-center gap-0.5 text-[#10B981]">
                    <Price activeCurrency={activeCurrency} value={Math.abs(line.amount)} currency={currency} size="sm" accent="green" />
                    <span className="text-[14px] font-medium">-</span>
                  </span>
                </SummaryRow>
              );
            })}

            {summaryDiscount ? (
              <SummaryRow
                isRtl={isRtl}
                className="text-[#EF4444]"
                label={isArabic ? summaryDiscount.ar_label || summaryDiscount.label : summaryDiscount.label}
              >
                <Price
                  activeCurrency={activeCurrency}
                  value={Math.abs(summaryDiscount.amount)}
                  currency={currency}
                  size="sm"
                  className="text-[#EF4444]"
                />
              </SummaryRow>
            ) : null}
          </div>

          <div className="mt-4 border-t border-[#EEF2F6] pt-4">
            <div className="flex items-start justify-between gap-4" dir="ltr">
              {isRtl ? (
                <>
                  <div className="flex shrink-0 flex-col items-end">
                    <div className="flex items-center justify-end gap-2" dir="ltr">
                      {hasDiscount && subtotal > total ? (
                        <FooterPriceDisplay variant="compare" value={subtotal} currency={currency} activeCurrency={activeCurrency} />
                      ) : null}
                      <Price activeCurrency={activeCurrency} value={total} currency={currency} size="lg" className="!text-[#0070CD]" />
                    </div>
                  </div>
                  <div className="max-w-[55%] text-right text-sm font-semibold leading-snug text-[#102233]">
                    {loc("grand_total", "Total ( Price includes all fees )")}
                  </div>
                </>
              ) : (
                <>
                  <div className="max-w-[55%] text-left text-sm font-semibold leading-snug text-[#102233]">
                    {loc("grand_total", "Total ( Price includes all fees )")}
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <div className="flex items-center justify-end gap-2" dir="ltr">
                      {hasDiscount && subtotal > total ? (
                        <FooterPriceDisplay variant="compare" value={subtotal} currency={currency} activeCurrency={activeCurrency} />
                      ) : null}
                      <Price activeCurrency={activeCurrency} value={total} currency={currency} size="lg" className="!text-[#0070CD]" />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </InfoCard>
      </div>

      <div>
        <SectionTitle isRtl={isRtl}>{loc("course_details", "Course Details")}</SectionTitle>
        <InfoCard>
          <p className={`text-sm font-medium text-[#102233] ${textAlign}`}>{courseTitle || "-"}</p>
          <p className={`mt-2 text-xs text-[#94A3B8] ${textAlign}`}>
            {loc("duration", "Duration")}: {weeks} {loc("weeks", "weeks")}
          </p>
          <p className={`mt-1 text-xs text-[#94A3B8] ${textAlign}`}>
            {loc("course_start", "Course start")}: {formattedStartDate}
          </p>
        </InfoCard>
      </div>

      {accTitle ? (
        <div>
          <SectionTitle isRtl={isRtl}>{loc("acc_details", "Accommodation Details")}</SectionTitle>
          <InfoCard>
            <p className={`text-sm font-medium text-[#102233] ${textAlign}`}>{accTitle}</p>
            {accSubtitle ? <p className={`mt-2 text-xs text-[#94A3B8] ${textAlign}`}>{accSubtitle}</p> : null}
          </InfoCard>
        </div>
      ) : null}

      <div>
        <SectionTitle isRtl={isRtl}>{loc("add_services", "Additional Services")}</SectionTitle>
        <InfoCard>
          <p className={`text-sm font-medium text-[#102233] ${textAlign}`}>
            {pickupService
              ? (isArabic ? pickupService.ar_name || pickupService.name : pickupService.name)
              : (isArabic ? "الاستقبال من المطار" : "Airport Pickup")}
          </p>
          <p className={`mt-2 text-xs text-[#94A3B8] ${textAlign}`}>
            {pickupService?.detail || pickupService?.ar_detail
              ? (isArabic ? pickupService.ar_detail || pickupService.detail : pickupService.detail)
              : (isArabic ? "بدون استقبال" : "No pickup")}
          </p>
          {otherServices.map((service) => (
            <div key={service.key} className="mt-3 border-t border-[#EEF2F6] pt-3">
              <p className={`text-sm font-medium text-[#102233] ${textAlign}`}>
                {isArabic ? service.ar_name || service.name : service.name}
              </p>
            </div>
          ))}
        </InfoCard>
      </div>

      {banks.length > 0 ? (
        <div>
          <SectionTitle isRtl={isRtl}>{loc("payment_methods", "Payment Methods")}</SectionTitle>
          <p className={`mb-3 text-[13px] leading-6 text-[#64748B] ${textAlign}`}>
            {loc("payment_hint", "You can pay via bank transfer to any of the following banks")}
          </p>
          <div className="space-y-3">
            {banks.map((bank) => (
              <BankCard
                key={`${bank.name}-${bank.account_number}`}
                bank={bank}
                isArabic={isArabic}
                isRtl={isRtl}
                loc={loc}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
