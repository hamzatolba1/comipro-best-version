import { z } from "zod";

export const adminPasswordResetSchema = z
  .object({
    id: z.uuid(),
    password: z.string().min(12).max(128),
    confirmation: z.string().min(12).max(128),
    method: z.enum(["manual", "generated"]),
  })
  .strict()
  .refine((value) => /[A-Z]/.test(value.password) && /[a-z]/.test(value.password) && /\d/.test(value.password) && /[^A-Za-z0-9]/.test(value.password), {
    path: ["password"],
  })
  .refine((value) => value.password === value.confirmation, {
    path: ["confirmation"],
  });

const passwordAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_";
const passwordGroups = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%*-_",
];

function secureIndex(max: number) {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const value = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(value); while (value[0] >= limit);
  return value[0] % max;
}

export function generateTemporaryPassword(length = 24) {
  if (!Number.isInteger(length) || length < 12 || length > 128) {
    throw new RangeError("Password length must be between 12 and 128 characters.");
  }
  const characters = passwordGroups.map((group) => group[secureIndex(group.length)]);
  while (characters.length < length) {
    characters.push(passwordAlphabet[secureIndex(passwordAlphabet.length)]);
  }
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = secureIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }
  return characters.join("");
}
