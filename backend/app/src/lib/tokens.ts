import { createHmac } from "node:crypto";
import { hash, verify } from "argon2";

function base64urlEncode(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function base64urlDecode(str: string): Buffer {
  let padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = padded.length % 4;
  if (remainder) {
    padded += "=".repeat(4 - remainder);
  }
  return Buffer.from(padded, "base64");
}

interface JWTPayload {
  sub: string;
  exp: number;
  iat?: number;
}

export function signToken(userId: string, secret: string, expirySeconds: number): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: JWTPayload = {
    sub: userId,
    exp: now + expirySeconds,
    iat: now,
  };

  const header = { alg: "HS256", typ: "JWT" };
  const headerEncoded = base64urlEncode(Buffer.from(JSON.stringify(header)));
  const payloadEncoded = base64urlEncode(Buffer.from(JSON.stringify(payload)));

  const message = `${headerEncoded}.${payloadEncoded}`;
  const signature = createHmac("sha256", secret).update(message).digest();
  const signatureEncoded = base64urlEncode(signature);

  return `${message}.${signatureEncoded}`;
}

export function verifyToken(token: string, secret: string): string {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid token format");
  }

  const headerEncoded = parts[0];
  const payloadEncoded = parts[1];
  const signatureEncoded = parts[2];

  if (!headerEncoded || !payloadEncoded || !signatureEncoded) {
    throw new Error("Invalid token format");
  }

  const message = `${headerEncoded}.${payloadEncoded}`;
  const expectedSignature = createHmac("sha256", secret).update(message).digest();
  const expectedSignatureEncoded = base64urlEncode(expectedSignature);

  if (signatureEncoded !== expectedSignatureEncoded) {
    throw new Error("Invalid token signature");
  }

  let payload: JWTPayload;
  try {
    const decoded = base64urlDecode(payloadEncoded);
    const parsed = JSON.parse(decoded.toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid payload object");
    }
    payload = parsed as JWTPayload;
  } catch (err) {
    throw new Error("Failed to decode token payload", { cause: err });
  }

  const now = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= now) {
    throw new Error("Token expired");
  }

  if (!payload.sub || typeof payload.sub !== "string") {
    throw new Error("Invalid token: missing or invalid 'sub' claim");
  }

  return payload.sub;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword);
}

export async function verifyPassword(hashValue: string, plainPassword: string): Promise<boolean> {
  try {
    return await verify(hashValue, plainPassword);
  } catch {
    return false;
  }
}
