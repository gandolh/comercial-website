import { hash } from "argon2";

/** A hash carries its own cost, so the server checks this one cheaply. For tests only. */
export function cheapHash(password: string): Promise<string> {
  return hash(password, { memoryCost: 1024, timeCost: 2, parallelism: 1 });
}
