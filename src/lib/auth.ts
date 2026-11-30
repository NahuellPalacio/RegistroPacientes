import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { baseAuthOptions } from "./auth-options";
import { db } from "./db";

export const auth = betterAuth({
  ...baseAuthOptions(db),
  // nextCookies permite que las Server Actions (login/logout) escriban la cookie de sesión.
  // Tiene que ser el último plugin.
  plugins: [nextCookies()],
});
