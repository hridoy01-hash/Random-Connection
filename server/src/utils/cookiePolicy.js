import { env } from "../config/env.js";

export function cookiePolicy(localSameSite) {
  const secure = process.env.NODE_ENV === "production" || env.CLIENT_URL.startsWith("https://");
  return {
    secure,
    sameSite: secure ? "none" : localSameSite
  };
}
