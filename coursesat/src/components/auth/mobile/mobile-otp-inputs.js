"use client";

import { useRef } from "react";

export default function MobileOtpInputs({ value, onChange, length = 6, isRtl }) {
  const inputsRef = useRef([]);

  const digits = Array.from({ length }, (_, index) => value[index] || "");

  const updateDigit = (index, nextValue) => {
    if (!/^\d?$/.test(nextValue)) return;

    const next = digits.slice();
    next[index] = nextValue;
    onChange(next.join(""));

    if (nextValue && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className={`grid grid-cols-6 gap-2 ${isRtl ? "direction-rtl" : ""}`} dir={isRtl ? "rtl" : "ltr"}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputsRef.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          className="h-12 w-full rounded-xl border border-[#E5EAF0] bg-white text-center text-lg font-semibold text-[#0070CD] outline-none transition focus:border-[#0070CD] focus:ring-2 focus:ring-[#0070CD]/15"
        />
      ))}
    </div>
  );
}
