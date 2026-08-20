export const mobileAuthLabelClass = "mb-2 block text-[14px] font-medium text-[#102233]";

export const mobileAuthTabContainerClass = "mb-4 flex rounded-full bg-[#E8EEF4] p-1";

export function mobileAuthTabClass(active) {
  return `flex-1 rounded-full py-2.5 text-[13px] font-semibold transition ${
    active
      ? "bg-white text-[#102233] shadow-[0_2px_8px_rgba(16,34,51,0.08)]"
      : "bg-transparent text-[#64748B]"
  }`;
}

export const mobileAuthFooterClass = "text-center text-[14px] text-[#102233]";

export const mobileAuthInputClass =
  "w-full rounded-xl border border-[#E5EAF0] bg-white px-4 py-3.5 text-sm text-[#102233] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0070CD] focus:ring-2 focus:ring-[#0070CD]/15";

export const mobileAuthButtonClass =
  "flex h-[52px] w-full items-center justify-center rounded-2xl bg-[#0070CD] text-[16px] font-semibold text-white shadow-[0_4px_14px_rgba(0,112,205,0.22)] transition hover:bg-[#005fa8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70";

export const mobileAuthOutlineButtonClass =
  "flex h-[52px] w-full items-center justify-center rounded-2xl border border-[#E8EEF4] bg-white text-[16px] font-semibold text-[#102233] shadow-[0_2px_10px_rgba(16,34,51,0.06)] transition hover:bg-[#F8FAFC] active:scale-[0.99]";

export function MobileAuthErrorBox({ message }) {
  if (!message) return null;

  return (
    <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-center text-sm text-red-600">
      {message}
    </div>
  );
}
