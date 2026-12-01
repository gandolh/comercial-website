export const PLATFORM_FEE_RATE = 0.025;

export function splitOrderAmount(
  amountRon: number,
  rate: number = PLATFORM_FEE_RATE,
): { feeRon: number; netRon: number } {
  const amountBani = Math.round(amountRon * 100);
  const feeBani = Math.round(amountBani * rate + 1e-9);
  return { feeRon: feeBani / 100, netRon: (amountBani - feeBani) / 100 };
}
