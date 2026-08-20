const ARABIC_CHAR = /[\u0600-\u06FF]/;

/** @type {Record<string, string>} */
export const INVOICE_FEE_LABELS_AR = {
  registration: "رسوم التسجيل",
  material_books: "رسوم المواد والكتب",
  mandatory: "رسوم إضافية إلزامية",
  pickup: "الاستقبال من المطار",
  insurance: "التأمين",
  accommodation: "إقامة مع عائلة",
  course: "دورة لغة إنجليزية عامة",
  "Registration Fee": "رسوم التسجيل",
  "Material / Books Fee": "رسوم المواد والكتب",
  "Material/Books Fee": "رسوم المواد والكتب",
  "Mandatory Fee": "رسوم إضافية إلزامية",
  "Airport Pickup": "الاستقبال من المطار",
  "Homestay Accommodation": "إقامة مع عائلة",
  "General English Course": "دورة لغة إنجليزية عامة",
  "English Course Discount": "خصم الدورة",
  "Referral Discount": "خصم الإحالة",
  "Total Discount": "إجمالي الخصم",
  "Pioneers Discount": "خصم Pioneers",
  Discount: "خصم",
  "Free E-visa": "تأشيرة إلكترونية مجانية",
  "SIM Card": "شريحة SIM",
  "Bus / Airport Transfer": "نقل الحافلة / المطار",
  "Bus Transfer": "نقل بالحافلة",
  "E-visa": "التأشيرة الإلكترونية",
  "Add-on": "إضافة",
  Supplement: "رسوم إضافية",
};

function hasArabic(text) {
  return ARABIC_CHAR.test(String(text || ""));
}

/** @param {Record<string, unknown>|null|undefined} line */
export function invoiceLineLabel(line, isArabic) {
  if (!line) return "";

  if (!isArabic) {
    return String(line.label || line.ar_label || "");
  }

  const arLabel = String(line.ar_label || "").trim();
  if (arLabel && hasArabic(arLabel)) {
    return arLabel;
  }

  const key = String(line.key || "").trim();
  if (key && INVOICE_FEE_LABELS_AR[key]) {
    return INVOICE_FEE_LABELS_AR[key];
  }

  const label = String(line.label || "").trim();
  if (label && INVOICE_FEE_LABELS_AR[label]) {
    return INVOICE_FEE_LABELS_AR[label];
  }

  if (arLabel) return arLabel;
  return label;
}

/** @param {Record<string, unknown>|null|undefined} line */
export function invoiceLineDetail(line, isArabic) {
  if (!line) return "";

  const arDetail = String(line.ar_detail || "").trim();
  const detail = String(line.detail || "").trim();

  if (isArabic) {
    if (arDetail) return arDetail;
    const weeksMatch = detail.match(/^(\d+)\s+weeks?$/i);
    if (weeksMatch) {
      const weeks = Number(weeksMatch[1]);
      return weeks === 1 ? "أسبوع واحد" : `${weeks} أسابيع`;
    }
    const hoursMatch = detail.match(/(\d+)\s*lessons\/week\s*-\s*(\d+(?:\.\d+)?)\s*hours\/week/i);
    if (hoursMatch) {
      return `${hoursMatch[1]} درس/أسبوع - ${hoursMatch[2]} ساعة/أسبوع`;
    }
    if (!detail && line.key === "course") {
      return "20 درس/أسبوع - 15 ساعة/أسبوع";
    }
    return detail;
  }

  return detail || arDetail;
}
