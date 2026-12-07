/**
 * Student sign-up on the website, step for step like the app:
 *   email:  name/email free? → code emailed (sendEmailCode) → code checked (verifyEmailCode,
 *           "register": used up) → Firebase Auth account → users + students + locks in ONE batch
 *   Google: Google sign-in → no users/{uid} yet → name + terms → the same batch
 * Same Cloud Functions, same documents, same Firestore rules as the app.
 */
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, type User } from "firebase/auth";
import { doc, getDoc, Timestamp, writeBatch } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { auth, db, functions } from "@/shared/firebase/client";
import { emailKey, studentProfile, usernameKey, type SignupProvider } from "../domain/signupRules";

/** locked_usernames / locked_emails: taken? (A failed check does not block sign-up, like the app.) */
async function isLocked(collection: "locked_usernames" | "locked_emails", key: string): Promise<boolean> {
  if (!key) return false;
  try {
    return (await getDoc(doc(db, collection, key))).exists();
  } catch {
    return false;
  }
}

export const isNameTaken = (name: string) => isLocked("locked_usernames", usernameKey(name));
export const isEmailTaken = (email: string) => isLocked("locked_emails", emailKey(email));

export type SendCodeResult = "sent" | "cooldown" | "failed";

export async function sendEmailCode(email: string): Promise<SendCodeResult> {
  try {
    await httpsCallable(functions, "sendEmailCode")({ email: emailKey(email) });
    return "sent";
  } catch (e: any) {
    return e?.code === "functions/resource-exhausted" ? "cooldown" : "failed";
  }
}

export type CodeCheck = "ok" | "wrong" | "expired" | "missing" | "locked";

export async function verifyEmailCode(email: string, code: string): Promise<CodeCheck> {
  try {
    const r = await httpsCallable(functions, "verifyEmailCode")({ email: emailKey(email), code, purpose: "register" });
    const result = (r.data as any)?.result;
    return ["ok", "wrong", "expired", "missing", "locked"].includes(result) ? result : "wrong";
  } catch {
    return "wrong";
  }
}

export type SignupError = "name-taken" | "email-taken" | "weak-password" | "network" | "failed";

/** users + students + the email and name locks, all or nothing (AccountLocks.reserve). */
async function writeStudent(user: User, name: string, email: string, provider: SignupProvider, language: string) {
  const now = Timestamp.now();
  const profile = studentProfile({
    uid: user.uid,
    name,
    email,
    provider,
    language,
    photoUrl: user.photoURL,
    createdAt: now,
  });
  const batch = writeBatch(db);
  batch.set(doc(db, "users", user.uid), profile);
  batch.set(doc(db, "students", user.uid), profile);
  if (email.trim()) batch.set(doc(db, "locked_emails", emailKey(email)), { uid: user.uid, createdAt: now });
  batch.set(doc(db, "locked_usernames", usernameKey(name)), { uid: user.uid, createdAt: now });
  await batch.commit();
}

/** The locks are reserved by someone else (the rules refuse overwriting them). */
const isPermissionDenied = (e: any) => e?.code === "permission-denied";

/**
 * Creates the account once the email code was accepted. If the documents cannot be written,
 * the half-made sign-in account is removed again so the email is not stuck (the app's
 * cleanupGhostAccount).
 */
export async function registerWithEmail(input: {
  name: string;
  email: string;
  password: string;
  language: string;
}): Promise<SignupError | null> {
  let user: User;
  try {
    user = (await createUserWithEmailAndPassword(auth, emailKey(input.email), input.password)).user;
  } catch (e: any) {
    if (e?.code === "auth/email-already-in-use") return "email-taken";
    if (e?.code === "auth/weak-password") return "weak-password";
    if (e?.code === "auth/network-request-failed") return "network";
    return "failed";
  }
  try {
    await writeStudent(user, input.name, input.email, "email", input.language);
    return null;
  } catch (e) {
    await removeUnfinishedAccount();
    if (isPermissionDenied(e)) return (await isNameTaken(input.name)) ? "name-taken" : "email-taken";
    return "failed";
  }
}

export type GoogleResult =
  | { kind: "existing" } // already has an account: signed in, nothing to create
  | { kind: "new"; name: string; email: string } // signed in, needs name + terms
  | { kind: "cancelled" }
  | { kind: "error" };

export async function signInWithGoogle(): Promise<GoogleResult> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user } = await signInWithPopup(auth, provider);
    return await googleState(user);
  } catch (e: any) {
    if (e?.code === "auth/popup-closed-by-user" || e?.code === "auth/cancelled-popup-request") return { kind: "cancelled" };
    return { kind: "error" };
  }
}

/** A signed-in user: has an account already, or still needs one (the app's NEEDS_ROLE). */
export async function googleState(user: User): Promise<GoogleResult> {
  const snap = await getDoc(doc(db, "users", user.uid));
  if (snap.exists() && snap.data()?.role) return { kind: "existing" };
  return { kind: "new", name: user.displayName || "", email: user.email || "" };
}

export async function finishGoogleSignup(input: { name: string; language: string }): Promise<SignupError | null> {
  const user = auth.currentUser;
  if (!user) return "failed";
  try {
    await writeStudent(user, input.name, user.email || "", "google", input.language);
    return null;
  } catch (e) {
    if (isPermissionDenied(e)) {
      if (await isNameTaken(input.name)) return "name-taken";
      if (user.email && (await isEmailTaken(user.email))) return "email-taken";
    }
    return "failed";
  }
}

/** Signed in but no account documents (sign-up abandoned or failed): delete it, then sign out. */
export async function removeUnfinishedAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (!snap.exists()) await user.delete().catch(() => undefined);
  } catch {
    // fall through to sign out
  }
  await auth.signOut().catch(() => undefined);
}
