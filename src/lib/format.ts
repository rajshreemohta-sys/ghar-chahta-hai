/** ₹18,000 / ₹2,00,000 — Indian digit grouping. */
export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
