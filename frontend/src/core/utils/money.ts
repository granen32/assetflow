// 금액을 Number로 변환하지 않고 1/100 단위 정수로 합산한다.
export function minor(value: string): bigint {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new Error("금액 형식이 올바르지 않습니다.");
  const amount = BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -amount : amount;
}
export function decimal(value: bigint): string {
  const absolute = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}
export function formatMoney(value: string, currency = "KRW"): string {
  const amount = minor(value), absolute = amount < 0n ? -amount : amount;
  const whole = new Intl.NumberFormat("ko-KR").format(absolute / 100n);
  return `${amount < 0n ? "-" : ""}${currency === "KRW" ? "₩" : `${currency} `}${whole}.${String(absolute % 100n).padStart(2, "0")}`;
}
export function sumMoney(values: string[]): string { return decimal(values.reduce((sum, value) => sum + minor(value), 0n)); }
export function validAmount(value: string, allowZero = false): boolean {
  return /^\d{1,17}(\.\d{1,2})?$/.test(value) && (allowZero ? minor(value) >= 0n : minor(value) > 0n);
}
