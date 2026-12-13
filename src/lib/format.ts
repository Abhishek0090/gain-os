export function formatNumber(value: number, maxFractionDigits = 0) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: maxFractionDigits }).format(value);
}

export function formatCurrency(value: number, currency = "INR", maxFractionDigits = 0) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: maxFractionDigits,
    }).format(value);
  } catch {
    return `${currency} ${formatNumber(value, maxFractionDigits)}`;
  }
}

export function formatKg(value: number, digits = 1) {
  return `${value.toFixed(digits)} kg`;
}

export function formatSignedKg(value: number, digits = 1) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(digits)} kg`;
}

/** Formats a UTC-midnight DATE value without shifting it into the viewer's timezone. */
export function formatDate(date: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(date);
}

export function percent(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
}
