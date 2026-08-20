import { MobileAuthErrorBox, mobileAuthButtonClass } from "@/components/auth/mobile/mobile-auth-ui";

export default function MobileAuthBottomActions({
  error,
  loading,
  disabled,
  submitLabel,
  loadingLabel,
  children,
}) {
  return (
    <div className="mt-auto w-full space-y-3 pb-10">
      <MobileAuthErrorBox message={error} />
      <button type="submit" disabled={disabled || loading} className={mobileAuthButtonClass}>
        {loading ? loadingLabel : submitLabel}
      </button>
      {children}
    </div>
  );
}
