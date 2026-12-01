export interface AttemptLimits {
  addressMax: number;
  addressWindowMs: number;
  accountMax: number;
  accountWindowMs: number;
}

export const DEFAULT_ATTEMPT_LIMITS: AttemptLimits = {
  addressMax: 10,
  addressWindowMs: 15 * 60_000,
  accountMax: 20,
  accountWindowMs: 60 * 60_000,
};

export interface Attempt {
  succeed(): void;
  failed(): void;
}

const SWEEP_EVERY_MS = 60_000;

export class AttemptLimiter {
  private readonly byAddress = new Map<string, number[]>();
  private readonly byAccount = new Map<string, number[]>();
  private lastSweep = 0;

  private readonly limits: AttemptLimits;
  private readonly now: () => number;

  constructor(limits: AttemptLimits = DEFAULT_ATTEMPT_LIMITS, now: () => number = () => Date.now()) {
    this.limits = limits;
    this.now = now;
  }

  retryAfter(address: string, accountId?: string): number {
    const now = this.now();
    const waits = [
      this.waitMs(this.byAddress, address, this.limits.addressMax, this.limits.addressWindowMs, now),
      accountId === undefined
        ? 0
        : this.waitMs(this.byAccount, accountId, this.limits.accountMax, this.limits.accountWindowMs, now),
    ];
    const wait = Math.max(...waits);
    return wait > 0 ? Math.max(1, Math.ceil(wait / 1000)) : 0;
  }

  begin(address: string, accountId?: string): number | Attempt {
    const wait = this.retryAfter(address, accountId);
    if (wait > 0) return wait;
    const now = this.now();
    this.sweep(now);
    this.push(this.byAddress, address, now);
    if (accountId !== undefined) this.push(this.byAccount, accountId, now);
    return {
      succeed: () => {
        this.byAddress.delete(address);
        if (accountId !== undefined) this.unpush(this.byAccount, accountId, now);
      },
      failed: () => {},
    };
  }

  private unpush(map: Map<string, number[]>, key: string, time: number): void {
    const times = map.get(key);
    const at = times?.indexOf(time) ?? -1;
    if (times && at >= 0) times.splice(at, 1);
  }

  private push(map: Map<string, number[]>, key: string, now: number): void {
    const times = map.get(key);
    if (times) times.push(now);
    else map.set(key, [now]);
  }

  private waitMs(map: Map<string, number[]>, key: string, max: number, windowMs: number, now: number): number {
    const times = map.get(key)?.filter((t) => t > now - windowMs);
    if (!times) return 0;
    map.set(key, times);
    if (times.length < max) return 0;
    const blocking = times[times.length - max];
    return (blocking ?? now) + windowMs - now;
  }

  private sweep(now: number): void {
    if (now - this.lastSweep < SWEEP_EVERY_MS) return;
    this.lastSweep = now;
    for (const [map, windowMs] of [
      [this.byAddress, this.limits.addressWindowMs],
      [this.byAccount, this.limits.accountWindowMs],
    ] as const) {
      for (const [key, times] of map) {
        if (times.every((t) => t <= now - windowMs)) map.delete(key);
      }
    }
  }
}
