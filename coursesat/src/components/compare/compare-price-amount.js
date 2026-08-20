"use client";

import { CurrencyAmount } from "@/components/shared/currency-amount";
import { useCurrency } from "@/components/providers/currency-provider";
import { getComparePerWeekPrice, getCompareTotalAmount } from "@/lib/student-compare";

export function ComparePriceAmount({
  amount,
  currency: currencyProp,
  activeCurrency: activeCurrencyProp,
  className = "inline-flex items-center gap-1",
  iconClassName = "h-4 w-4",
  variant = "dark",
}) {
  const { currency: contextCurrency, activeCurrency: contextActiveCurrency } = useCurrency();

  return (
    <CurrencyAmount
      currency={currencyProp ?? contextCurrency}
      amount={amount}
      activeCurrency={activeCurrencyProp ?? contextActiveCurrency}
      className={className}
      iconClassName={iconClassName}
      variant={variant}
    />
  );
}

export function CompareRowValue({ row, item, currency, activeCurrency }) {
  if (row.isPrice) {
    return (
      <ComparePriceAmount
        amount={row.getAmount(item)}
        currency={currency}
        activeCurrency={activeCurrency}
        className={
          row.isTotal
            ? "inline-flex items-center gap-1 font-bold text-[#0070CD]"
            : "inline-flex items-center gap-1"
        }
        iconClassName={row.isTotal ? "h-4 w-4" : "h-3.5 w-3.5"}
      />
    );
  }

  return <span className="line-clamp-4">{row.value(item)}</span>;
}

export function CompareItemPriceAmount({
  item,
  kind = "total",
  currency,
  activeCurrency,
  className,
  iconClassName,
  variant = "dark",
}) {
  const amount =
    kind === "per_week" ? getComparePerWeekPrice(item, currency) : getCompareTotalAmount(item, currency);

  return (
    <ComparePriceAmount
      amount={amount}
      currency={currency}
      activeCurrency={activeCurrency}
      className={className}
      iconClassName={iconClassName}
      variant={variant}
    />
  );
}
