import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) return false;
  try {
    const [salt, keyHex] = hash.split(":");
    if (!salt || !keyHex) return false;
    const key = Buffer.from(keyHex, "hex");
    const derivedKey = (await scryptAsync(password, salt, key.length)) as Buffer;
    return timingSafeEqual(derivedKey, key);
  } catch (error) {
    console.error("Password verification error:", error);
    return false;
  }
}
