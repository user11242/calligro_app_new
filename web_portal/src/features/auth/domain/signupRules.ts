/**
 * Student sign-up on the website: the SAME rules and the SAME account documents as the app,
 * so an account made here is identical to one made on a phone.
 *
 * Copied from the app (keep them in step):
 *   lib/features/auth/domain/auth_form_rules.dart   → nameProblem / emailProblem / passwordProblem
 *   lib/features/auth/domain/account_keys.dart      → usernameKey / emailKey
 *   lib/features/auth/data/models/user_model.dart   → studentProfile (UserModel.toMap)
 *   email_auth_service.dart / google_auth_service.dart → what each sign-up path puts in it
 */

export type NameProblem = "empty" | "length" | "characters";
export type EmailProblem = "empty" | "format";
export type PasswordProblem = "empty" | "tooShort" | "complexity";

export const MIN_NAME_LENGTH = 3;
export const MAX_NAME_LENGTH = 50;
export const MIN_PASSWORD_LENGTH = 6;
export const EMAIL_CODE_LENGTH = 6;

/** 3-50 characters; letters (any language), digits and spaces; at least one letter. */
export function nameProblem(value: string): NameProblem | null {
  const v = value.trim();
  if (!v) return "empty";
  if (v.length < MIN_NAME_LENGTH || v.length > MAX_NAME_LENGTH) return "length";
  if (!/^(?=.*\p{L})[\p{L}\p{N}\s]+$/u.test(v)) return "characters";
  return null;
}

export function emailProblem(value: string): EmailProblem | null {
  const v = value.trim();
  if (!v) return "empty";
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(v)) return "format";
  return null;
}

/** The three parts of the password rule, for the live checklist. */
export function passwordChecks(value: string) {
  return {
    length: value.length >= MIN_PASSWORD_LENGTH,
    capital: /\p{Lu}/u.test(value),
    digit: /\d/.test(value),
    symbol: /[^\p{L}\p{N}\s]/u.test(value),
  };
}

/** At least 6 characters with one capital letter, one digit and one symbol (any symbol). */
export function passwordProblem(value: string): PasswordProblem | null {
  if (!value) return "empty";
  const c = passwordChecks(value);
  if (!c.length) return "tooShort";
  return c.capital && c.digit && c.symbol ? null : "complexity";
}

/** Ids in locked_usernames / locked_emails (AccountKeys). */
export const usernameKey = (name: string) => name.trim().toLowerCase();
export const emailKey = (email: string) => email.trim().toLowerCase();

const FOREIGN_DIGITS = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";

/** A typed code with Arabic/Persian digits → 0-9, everything else dropped. */
export function normalizeCode(value: string): string {
  let out = "";
  for (const ch of value) {
    const i = FOREIGN_DIGITS.indexOf(ch);
    if (i !== -1) out += String(i % 10);
    else if (/[0-9]/.test(ch)) out += ch;
  }
  return out.slice(0, EMAIL_CODE_LENGTH);
}

export type SignupProvider = "email" | "google";

/**
 * The users/{uid} and students/{uid} document of a new student (UserModel.toMap with the
 * values the app's email and Google sign-up give it). `createdAt` is the caller's timestamp.
 */
export function studentProfile<T>(input: {
  uid: string;
  name: string;
  email: string;
  provider: SignupProvider;
  language: string;
  photoUrl?: string | null;
  createdAt: T;
}) {
  const name = input.name.trim();
  return {
    uid: input.uid,
    email: emailKey(input.email),
    authProvider: input.provider,
    phone: "",
    name,
    name_lower: name.toLowerCase(),
    role: "student",
    status: "approved",
    bio: "",
    // Email sign-up has no photo; Google sign-up keeps the Google photo.
    photoUrl: input.provider === "google" ? input.photoUrl || "" : "",
    // The app stores "" for email sign-up and null for Google sign-up.
    portfolio: input.provider === "google" ? null : "",
    language: input.language,
    spokenLanguages: [] as string[],
    acceptedTerms: true,
    createdAt: input.createdAt,
    followersCount: 0,
    followingCount: 0,
    postCount: 0,
    totalStars: 0,
    reviewCount: 0,
  };
}

/**
 * Where to go after signing in: only a path on this site ("/courses/x/checkout"),
 * never another site ("//evil.com", "https://…"), else [fallback].
 */
export function safeRedirect(value: string | null | undefined, fallback = "/courses"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

/** The course a sign-up started from ("/courses/abc/checkout" → "abc"), to show it beside the form. */
export function courseIdIn(redirect: string | null | undefined): string | null {
  const m = /^\/courses\/([A-Za-z0-9_-]+)(\/|$|\?)/.exec(redirect || "");
  return m ? m[1] : null;
}
