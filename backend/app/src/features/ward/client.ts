import { createWardClient } from "../../../vendor/ward/ward-auth.js";
import type { WardClient, WardClientOptions } from "../../../vendor/ward/ward-auth.js";

export async function wardClientFrom(options: WardClientOptions | undefined): Promise<WardClient | undefined> {
  return options ? createWardClient(options) : undefined;
}
