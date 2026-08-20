export default function MobileAuthPageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-8 text-start">
      {children}
      <h1 className="mb-3 text-[30px] font-bold leading-[1.25] text-[#102233]">{title}</h1>
      {subtitle ? (
        <div className="max-w-[320px] text-[15px] leading-[1.65] text-[#64748B]">{subtitle}</div>
      ) : null}
    </div>
  );
}
