"use client";

import { ComparePrice, Price, PriceHintRow, SelectionCheckIcon, formatWeeksHintText, selectionCardBorderClass } from "@/components/mobile/institute-booking-ui";
import { getPriceFromMap } from "@/lib/institute-pricing";
import { getWeeksUntilTierFree } from "@/lib/pioneers-discount";

function getAddonListPrice(service, currency) {
  return getPriceFromMap(service.price_prices, currency) ?? Number(service.price ?? 0);
}

function AddonMetaRow({ isIncluded, listPrice, currency, activeCurrency, weeksUntilFree, l, isArabic }) {
  if (isIncluded) {
    return (
      <PriceHintRow isArabic={isArabic} hint={null}>
        <ComparePrice
          value={listPrice}
          currency={currency}
          activeCurrency={activeCurrency}
          size="sm"
        />
        <span className="text-[13px] font-semibold text-emerald-600">
          {l("freeWithDiscount") || "Free with discount"}
        </span>
      </PriceHintRow>
    );
  }

  const hintText = weeksUntilFree != null && weeksUntilFree > 0
    ? formatWeeksHintText(l("weeksUntilFree"), weeksUntilFree, isArabic)
    : null;
  const hint = hintText ? (
    <span className="text-[12px] font-medium leading-snug text-[#64748B]" dir={isArabic ? "rtl" : "ltr"}>
      {hintText}
    </span>
  ) : null;

  return (
    <PriceHintRow isArabic={isArabic} hint={hint}>
      <span className="shrink-0 font-bold text-[#102233]">
        <Price
          value={listPrice}
          currency={currency}
          activeCurrency={activeCurrency}
          size="sm"
        />
      </span>
    </PriceHintRow>
  );
}

export default function OptionalAddonCards({
  services = [],
  selectedCodes = [],
  addonLines = [],
  onToggle,
  loc,
  l,
  currency,
  activeCurrency,
  isArabic = false,
  variant = "mobile",
  weeks = 1,
  pioneersDiscounts = [],
  selectIconPosition = "right-4",
}) {
  if (!services.length) return null;

  const lineByCode = new Map((addonLines || []).map((line) => [line.code, line]));
  const isDesktop = variant === "desktop";

  return (
    <div className="space-y-4">
      {services.map((service) => {
        const code = String(service.code || "").toLowerCase();
        const line = lineByCode.get(code);
        const listPrice = getAddonListPrice(service, currency);
        const isIncluded = Boolean(line?.includedByTier);
        const isSelected = isIncluded || selectedCodes.includes(code);
        const weeksUntilFree = isIncluded
          ? null
          : getWeeksUntilTierFree(weeks, { linkedAddonCode: code, pioneersDiscounts });

        const handleToggle = () => {
          if (isIncluded) return;
          onToggle(code);
        };

        if (isDesktop) {
          return (
            <label
              key={code}
              className={`relative block cursor-pointer rounded-[15px] border-2 overflow-hidden bg-white transition-all ${selectionCardBorderClass(isSelected, "desktop")} ${isIncluded ? "cursor-default" : ""}`}
            >
              <div className={`absolute top-3 ${selectIconPosition}`}>
                <SelectionCheckIcon selected={isSelected} />
              </div>
              <div className="p-6">
                <div className={isArabic ? "text-right" : "text-left"}>
                  <div className="text-[16px] font-bold leading-snug text-[#102233]">
                    {loc(service.name, service.ar_name)}
                  </div>
                  <div className="mt-1">
                    <AddonMetaRow
                      isIncluded={isIncluded}
                      listPrice={listPrice}
                      currency={currency}
                      activeCurrency={activeCurrency}
                      weeksUntilFree={weeksUntilFree}
                      l={l}
                      isArabic={isArabic}
                    />
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                className="hidden"
                checked={isSelected}
                disabled={isIncluded}
                onChange={handleToggle}
              />
            </label>
          );
        }

        return (
          <label
            key={code}
            className={`block cursor-pointer rounded-2xl border-2 bg-white p-4 shadow-sm transition ${selectionCardBorderClass(isSelected, "mobile")} ${isIncluded ? "cursor-default" : ""}`}
          >
            <div className={`flex items-start gap-3 ${isArabic ? "flex-row-reverse" : ""}`}>
              <SelectionCheckIcon selected={isSelected} size="lg" className="mt-0.5" />
              <div className={`min-w-0 flex-1 ${isArabic ? "text-right" : "text-left"}`}>
                <div className="text-[16px] font-bold leading-snug text-[#102233]">
                  {loc(service.name, service.ar_name)}
                </div>
                <div className="mt-0.5">
                  <AddonMetaRow
                    isIncluded={isIncluded}
                    listPrice={listPrice}
                    currency={currency}
                    activeCurrency={activeCurrency}
                    weeksUntilFree={weeksUntilFree}
                    l={l}
                    isArabic={isArabic}
                  />
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              className="hidden"
              checked={isSelected}
              disabled={isIncluded}
              onChange={handleToggle}
            />
          </label>
        );
      })}
    </div>
  );
}
