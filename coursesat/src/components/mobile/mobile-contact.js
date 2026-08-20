"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUpRightFromSquare,
  faEnvelope,
  faPhone,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import {
  MobileAuthErrorBox,
} from "@/components/auth/mobile/mobile-auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { SITE_CONTACT_EMAIL } from "@/lib/site-metadata";

const contactLabelClass = "mb-1 block text-[13px] font-semibold text-[#102233]";
const contactInputClass =
  "w-full rounded-xl border border-[#E5EAF0] bg-white px-3.5 py-2.5 text-[13px] text-[#102233] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0070CD] focus:ring-2 focus:ring-[#0070CD]/15";
const contactButtonClass =
  "flex h-11 w-full items-center justify-center rounded-2xl bg-[#0070CD] text-[15px] font-semibold text-white shadow-[0_4px_14px_rgba(0,112,205,0.22)] transition hover:bg-[#005fa8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70";

function sanitizeWhatsAppInput(value) {
  const cleaned = String(value ?? "").replace(/[^\d+]/g, "");
  const digits = cleaned.replace(/\+/g, "");
  if (cleaned.startsWith("+")) {
    return `+${digits}`;
  }
  return digits;
}

const iconByName = (name) => {
  switch ((name || "").toLowerCase()) {
    case "phone":
      return faPhone;
    case "whatsapp":
      return faWhatsapp;
    case "email":
    default:
      return faEnvelope;
  }
};

function ContactCard({ card, direction, isRtl }) {
  const valueClass = (card.value || "").includes("@")
    ? "break-all text-[14px]"
    : "text-[15px] tracking-wide";

  return (
    <a
      href={card.href || "#"}
      target={(card.href || "").startsWith("http") ? "_blank" : undefined}
      rel={(card.href || "").startsWith("http") ? "noopener noreferrer" : undefined}
      dir={direction}
      className="flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-3 shadow-[0_2px_12px_rgba(16,34,51,0.08)] transition active:scale-[0.99]"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF3FB] text-[#0070CD]">
        <FontAwesomeIcon icon={iconByName(card.icon)} className="text-lg" />
      </div>

      <div className="min-w-0 flex-1 text-start">
        <p className="text-[13px] leading-snug text-[#64748B]">{card.label}</p>
        <p
          dir="ltr"
          className={`mt-0.5 w-full font-bold text-[#102233] ${valueClass} ${
            isRtl ? "text-right" : "text-left"
          }`}
        >
          {card.value}
        </p>
      </div>

      <FontAwesomeIcon
        icon={faArrowUpRightFromSquare}
        className="shrink-0 text-[15px] text-[#94A3B8]"
      />
    </a>
  );
}

export default function MobileContact() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";

  const loc = (key) => t(`pages.contact_us.${key}`);
  const formLoc = (key) => t(`pages.contact_us.form.${key}`);

  const cards = [
    {
      icon: "phone",
      label: t("pages.contact_us.cards.customer_service"),
      value: "+966 53 387 5992",
      href: "tel:+966533875992",
    },
    {
      icon: "whatsapp",
      label: t("pages.contact_us.cards.whatsapp"),
      value: "+966 55 002 7268",
      href: "https://wa.me/966550027268",
    },
    {
      icon: "email",
      label: t("pages.contact_us.cards.email"),
      value: SITE_CONTACT_EMAIL,
      href: `mailto:${SITE_CONTACT_EMAIL}`,
    },
  ];

  const [form, setForm] = useState({
    fullName: "",
    whatsapp: "",
    email: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  const onSubmit = async (event) => {
    event.preventDefault();
    const firstName = form.fullName.trim();
    const whatsapp = form.whatsapp.trim();
    if (!firstName || !whatsapp || !form.email) return;

    setSubmitting(true);
    setStatus({ type: "", text: "" });

    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setForm({ fullName: "", whatsapp: "", email: "", message: "" });
      setStatus({ type: "success", text: formLoc("success_text") });
    } catch {
      setStatus({ type: "error", text: formLoc("fail_text") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileAuthShell backHref="/" title={loc("title")} mainClassName="pb-2">
      <div className="pb-3" dir={direction}>
        <div className="mb-4 space-y-2">
          {cards.map((card) => (
            <ContactCard key={card.label} card={card} direction={direction} isRtl={isRtl} />
          ))}
        </div>

        <form onSubmit={onSubmit}>
          <p className="mb-3 text-center text-[13px] font-bold leading-snug text-[#102233]">
            {formLoc("title")}
          </p>

          <div className="space-y-3">
            <label className="block">
              <span className={contactLabelClass}>
                {formLoc("full_name_label")}
                <span className="text-red-500"> *</span>
              </span>
              <input
                type="text"
                value={form.fullName}
                onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
                className={`${contactInputClass} ${isRtl ? "text-right" : "text-left"}`}
                placeholder={formLoc("full_name_placeholder")}
                dir={direction}
                required
              />
            </label>

            <label className="block">
              <span className={contactLabelClass}>
                {formLoc("whatsapp_label")}
                <span className="text-red-500"> *</span>
              </span>
              <input
                type="tel"
                value={form.whatsapp}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsapp: sanitizeWhatsAppInput(event.target.value),
                  }))
                }
                className={`${contactInputClass} ${isRtl ? "text-right" : "text-left"}`}
                placeholder={formLoc("whatsapp_placeholder")}
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                pattern="\+?[0-9]+"
                required
              />
            </label>

            <label className="block">
              <span className={contactLabelClass}>
                {formLoc("email_label")}
                <span className="text-red-500"> *</span>
              </span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                className={`${contactInputClass} ${isRtl ? "text-right" : "text-left"}`}
                placeholder={formLoc("email_placeholder")}
                dir={isRtl ? "rtl" : "ltr"}
                required
              />
            </label>

            <label className="block">
              <span className={contactLabelClass}>
                {formLoc("message_label")}{" "}
                <span className="font-normal text-[#64748B]">{formLoc("message_optional")}</span>
              </span>
              <textarea
                rows={3}
                value={form.message}
                onChange={(event) => setForm((prev) => ({ ...prev, message: event.target.value }))}
                className={`${contactInputClass} min-h-[72px] resize-none ${isRtl ? "text-right" : "text-left"}`}
                placeholder={formLoc("message_placeholder")}
                dir={direction}
              />
            </label>
          </div>

          <div className="mt-4 space-y-2 pb-2">
            {status.type === "error" ? <MobileAuthErrorBox message={status.text} /> : null}
            {status.type === "success" ? (
              <div className="rounded-xl border border-green-100 bg-green-50 px-3 py-2 text-center text-xs text-green-700">
                {status.text}
              </div>
            ) : null}

            <button type="submit" disabled={submitting} className={contactButtonClass}>
              {submitting ? formLoc("sending_text") : formLoc("submit_text")}
            </button>
          </div>
        </form>
      </div>
    </MobileAuthShell>
  );
}
