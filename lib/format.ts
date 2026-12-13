/** Money formatting shared by pages, OG image and emails. */
export function money(n: number): string {
  if (Math.abs(n) < 1e-12) return "$0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs < 0.01) return `${sign}<$0.01`;
  if (abs >= 10) return `${sign}$${Math.round(abs).toLocaleString("en-US")}`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function compact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
