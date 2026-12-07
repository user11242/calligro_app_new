"use client";
/**
 * Student sign-up (email or Google). Same checks, same Cloud Functions and the same account
 * documents as the app (features/auth). Teachers apply from the app.
 * From a course's Buy button (?redirect=/courses/<id>/checkout) the course is shown beside the
 * form and the new student lands straight on its payment.
 */
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Award, Check, Eye, EyeOff, Loader2, Lock, Mail, MonitorSmartphone, PlayCircle, Video, X } from "lucide-react";
import Navbar from "@/shared/ui/Navbar";
import { auth, db } from "@/shared/firebase/client";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { formatImageUrl } from "@/shared/utils/utils";
import { getCourse, type CourseDoc } from "@/features/courses/data/courses";
import { calculateWebPrice, formatPrice } from "@/features/payments/domain/pricing";
import {
  EMAIL_CODE_LENGTH,
  courseIdIn,
  emailProblem,
  nameProblem,
  normalizeCode,
  passwordChecks,
  passwordProblem,
  safeRedirect,
} from "@/features/auth/domain/signupRules";
import {
  finishGoogleSignup,
  googleState,
  isEmailTaken,
  isNameTaken,
  registerWithEmail,
  removeUnfinishedAccount,
  sendEmailCode,
  signInWithGoogle,
  verifyEmailCode,
  type SignupError,
} from "@/features/auth/application/studentSignup";

type Step = "loading" | "details" | "code" | "google" | "creating" | "done";
type Check = { state: "idle" | "checking" | "ok" | "error"; message?: string };

const RESEND_SECONDS = 60;

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <RegisterFlow />
    </Suspense>
  );
}

function RegisterFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const { t, locale } = useTranslation();
  const redirectParam = params.get("redirect");
  const next = safeRedirect(redirectParam);
  const courseId = courseIdIn(redirectParam);
  const loginHref = redirectParam ? `/login?redirect=${encodeURIComponent(next)}` : "/login";

  const [step, setStep] = useState<Step>("loading");
  const [course, setCourse] = useState<CourseDoc | null>(null);
  const [error, setError] = useState("");
  // Google problems show under the Google button, form problems above the form's button.
  const [googleError, setGoogleError] = useState("");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [nameCheck, setNameCheck] = useState<Check>({ state: "idle" });
  const [emailCheck, setEmailCheck] = useState<Check>({ state: "idle" });
  const [showErrors, setShowErrors] = useState(false);

  const [code, setCode] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [googleEmail, setGoogleEmail] = useState("");

  const fill = (key: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t(key));

  const errorText = (e: SignupError) =>
    ({
      "name-taken": t("register.err_name_taken"),
      "email-taken": t("register.err_email_taken"),
      "weak-password": t("register.err_password"),
      network: t("register.err_network"),
      failed: t("register.err_failed"),
    })[e];

  // Already signed in? With an account: go on. Google sign-in without an account yet
  // (here or from the login page): finish it. Anything else half-made: start clean.
  useEffect(() => {
    const stop = onAuthStateChanged(auth, async (user) => {
      stop();
      if (!user) return setStep("details");
      try {
        const state = await googleState(user);
        if (state.kind === "existing") return router.replace(next);
        if (state.kind === "new" && user.providerData.some((p) => p.providerId === "google.com")) {
          setName(state.name);
          setGoogleEmail(state.email);
          return setStep("google");
        }
      } catch {
        // fall through
      }
      await removeUnfinishedAccount();
      setStep("details");
    });
    return stop;
  }, [next, router]);

  useEffect(() => {
    if (!courseId) return;
    getCourse(db, courseId).then(setCourse).catch(() => setCourse(null));
  }, [courseId]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // ── Live checks (like the app: rule first, then "is it free?") ──
  const nameTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const checkName = useCallback(
    (value: string) => {
      clearTimeout(nameTimer.current);
      const problem = nameProblem(value);
      if (problem) {
        const key = { empty: "register.err_name_empty", length: "register.err_name_length", characters: "register.err_name_chars" }[problem];
        return setNameCheck({ state: "error", message: t(key) });
      }
      setNameCheck({ state: "checking" });
      nameTimer.current = setTimeout(async () => {
        const taken = await isNameTaken(value);
        setNameCheck(taken ? { state: "error", message: t("register.err_name_taken") } : { state: "ok" });
      }, 600);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const emailTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const checkEmail = useCallback(
    (value: string) => {
      clearTimeout(emailTimer.current);
      const problem = emailProblem(value);
      if (problem) {
        return setEmailCheck({ state: "error", message: t(problem === "empty" ? "register.err_email_empty" : "register.err_email_format") });
      }
      setEmailCheck({ state: "checking" });
      emailTimer.current = setTimeout(async () => {
        const taken = await isEmailTaken(value);
        setEmailCheck(taken ? { state: "error", message: t("register.err_email_taken") } : { state: "ok" });
      }, 600);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  // A Google name filled in for the user is checked straight away.
  useEffect(() => {
    if (step === "google" && name) checkName(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const onTerms = (v: boolean) => {
    setTerms(v);
    if (v && error === t("register.err_terms")) setError("");
  };

  const pwChecks = passwordChecks(password);
  const passwordError = passwordProblem(password) ? t("register.err_password") : "";
  const confirmError = confirm !== password ? t("register.err_confirm") : "";

  const finish = () => {
    setStep("done");
    if (courseId) setTimeout(() => router.push(next), 1500);
  };

  // ── Step 1 → code ──
  const submitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    setError("");
    if (nameCheck.state === "idle") checkName(name);
    if (emailCheck.state === "idle") checkEmail(email);
    if (nameCheck.state === "checking" || emailCheck.state === "checking") return setError(t("register.err_checking"));
    if (nameCheck.state !== "ok" || emailCheck.state !== "ok" || passwordError || confirmError) return;
    if (!terms) return setError(t("register.err_terms"));

    setBusy(true);
    // Checked again just before sending (the app's preRegistrationCheck).
    if (await isNameTaken(name)) {
      setBusy(false);
      return setNameCheck({ state: "error", message: t("register.err_name_taken") });
    }
    if (await isEmailTaken(email)) {
      setBusy(false);
      return setEmailCheck({ state: "error", message: t("register.err_email_taken") });
    }
    const sent = await sendEmailCode(email);
    setBusy(false);
    if (sent === "failed") return setError(t("register.err_send"));
    // "cooldown": a code was sent less than a minute ago and is still valid.
    setCode("");
    setResendIn(RESEND_SECONDS);
    setStep("code");
  };

  const resend = async () => {
    setError("");
    const sent = await sendEmailCode(email);
    if (sent === "failed") return setError(t("register.err_send"));
    if (sent === "cooldown") setError(t("register.err_cooldown"));
    setResendIn(RESEND_SECONDS);
  };

  // ── Code → account ──
  const submitCode = async (value = code) => {
    if (value.length !== EMAIL_CODE_LENGTH || busy) return;
    setBusy(true);
    setError("");
    const check = await verifyEmailCode(email, value);
    if (check !== "ok") {
      setBusy(false);
      setCode("");
      const key = { wrong: "register.err_code_wrong", expired: "register.err_code_expired", locked: "register.err_code_locked", missing: "register.err_code_missing" }[check];
      return setError(t(key));
    }
    setStep("creating");
    const failure = await registerWithEmail({ name, email, password: password.trim(), language: locale });
    setBusy(false);
    if (failure) {
      setStep("details");
      setShowErrors(true);
      if (failure === "name-taken") setNameCheck({ state: "error", message: errorText(failure) });
      else if (failure === "email-taken") setEmailCheck({ state: "error", message: errorText(failure) });
      else setError(errorText(failure));
      return;
    }
    finish();
  };

  // ── Google ──
  const continueWithGoogle = async () => {
    setError("");
    setGoogleError("");
    setBusy(true);
    const result = await signInWithGoogle();
    setBusy(false);
    if (result.kind === "existing") return router.replace(next);
    if (result.kind === "new") {
      setName(result.name);
      setGoogleEmail(result.email);
      setTerms(false);
      setShowErrors(false);
      return setStep("google");
    }
    if (result.kind === "error") setGoogleError(t("register.err_google"));
  };

  const submitGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    setError("");
    if (nameCheck.state === "idle") checkName(name);
    if (nameCheck.state === "checking") return setError(t("register.err_checking"));
    if (nameCheck.state !== "ok") return;
    if (!terms) return setError(t("register.err_terms"));
    setStep("creating");
    const failure = await finishGoogleSignup({ name, language: locale });
    if (failure) {
      setStep("google");
      if (failure === "name-taken") setNameCheck({ state: "error", message: errorText(failure) });
      else setError(errorText(failure));
      return;
    }
    finish();
  };

  const useAnotherAccount = async () => {
    await removeUnfinishedAccount();
    setName("");
    setNameCheck({ state: "idle" });
    setTerms(false);
    setShowErrors(false);
    setError("");
    setStep("details");
  };

  const price = course ? calculateWebPrice(Number(course.price || 0)) : 0;
  const courseTitle = course ? course.courseName || course.courseTitle : "";

  return (
    <div className="min-h-screen bg-secondary font-outfit selection:bg-primary/30 selection:text-primary flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col md:flex-row mt-[72px] md:mt-[80px]">
        {/* ─── Form ─── */}
        <div className="w-full md:w-1/2 flex justify-center px-4 py-10 md:p-12 lg:px-20 lg:py-16 relative z-10">
          <div className="w-full max-w-md">
            {/* The course being bought (phones; the side panel shows it on wide screens) */}
            {course && step !== "done" && (
              <div className="md:hidden mb-8 flex items-center gap-4 p-3 rounded-[20px] bg-white/[0.03] border border-primary/20">
                {course.courseBanner && (
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                    <Image src={formatImageUrl(course.courseBanner)!} alt="" fill className="object-cover" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-primary font-bold">{t("register.joining")}</p>
                  <p className="text-white font-black text-sm truncate">{courseTitle}</p>
                  {price > 0 && <p className="text-white/60 text-xs font-bold mt-0.5">${formatPrice(price)}</p>}
                </div>
              </div>
            )}

            {step === "loading" && (
              <div className="flex justify-center py-32">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            )}

            {step === "details" && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <AuthTabs active="register" loginHref={loginHref} t={t} />
                <h1 className="text-3xl lg:text-5xl font-black text-white mb-3 tracking-tight leading-tight">{t("register.title")}</h1>
                <p className="text-white/50 text-sm md:text-base font-medium mb-8 leading-relaxed">
                  {t(course ? "register.subtitle_course" : "register.subtitle")}
                </p>

                <GoogleButton onClick={continueWithGoogle} label={t("register.google")} disabled={busy} />
                <div className="mt-4"><ErrorBox message={googleError} /></div>

                <div className="relative my-8">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
                  <div className="relative flex justify-center text-xs font-bold text-white/50">
                    <span className="bg-secondary px-4">{t("register.or_email")}</span>
                  </div>
                </div>

                <form onSubmit={submitDetails} className="space-y-5" noValidate>
                  <p className="text-[11px] font-black text-primary/80 tracking-wide">{fill("register.step", { n: 1 })}</p>
                  <Field
                    label={t("register.name")}
                    hint={t("register.name_hint")}
                    value={name}
                    autoComplete="name"
                    onChange={(v) => { setName(v); checkName(v); }}
                    check={nameCheck}
                    showError={showErrors || nameCheck.state === "error"}
                  />
                  <Field
                    label={t("register.email")}
                    type="email"
                    dir="ltr"
                    value={email}
                    autoComplete="email"
                    placeholder="name@example.com"
                    onChange={(v) => { setEmail(v); checkEmail(v); }}
                    check={emailCheck}
                    showError={showErrors || emailCheck.state === "error"}
                    errorAction={emailCheck.message === t("register.err_email_taken") ? { href: loginHref, label: t("register.tab_login") } : undefined}
                  />
                  <div>
                    <Field
                      label={t("register.password")}
                      type={showPassword ? "text" : "password"}
                      dir="ltr"
                      value={password}
                      autoComplete="new-password"
                      onChange={setPassword}
                      check={showErrors && passwordError ? { state: "error", message: passwordError } : { state: passwordProblem(password) ? "idle" : "ok" }}
                      showError={showErrors}
                      trailing={
                        <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-white/40 hover:text-white p-1" aria-label={t(showPassword ? "register.hide" : "register.show")}>
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 px-1">
                      {(["length", "capital", "digit", "symbol"] as const).map((k) => (
                        <div key={k} className={`flex items-center gap-2 text-xs font-medium transition-colors ${pwChecks[k] ? "text-green-400" : "text-white/40"}`}>
                          <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${pwChecks[k] ? "bg-green-400/15" : "bg-white/5"}`}>
                            {pwChecks[k] && <Check className="w-3 h-3" />}
                          </span>
                          {t(`register.rule_${k}`)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <Field
                    label={t("register.confirm")}
                    type={showPassword ? "text" : "password"}
                    dir="ltr"
                    value={confirm}
                    autoComplete="new-password"
                    onChange={setConfirm}
                    check={confirm && confirmError ? { state: "error", message: confirmError } : { state: confirm ? "ok" : "idle" }}
                    showError={showErrors || (!!confirm && confirm.length >= password.length)}
                  />
                  <TermsBox checked={terms} onChange={onTerms} t={t} invalid={showErrors && !terms} />
                  <ErrorBox message={error} />
                  <SubmitButton busy={busy} label={t("register.continue")} />
                </form>

                <p className="mt-8 text-center text-xs text-white/40 font-medium">{t("register.teacher_note")}</p>
              </motion.div>
            )}

            {step === "code" && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <button onClick={() => { setStep("details"); setError(""); }} className="mb-8 inline-flex items-center gap-2 text-white/50 hover:text-primary text-sm font-bold">
                  <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t("register.back")}
                </button>
                <p className="text-[11px] font-black text-primary/80 tracking-wide mb-3">{fill("register.step", { n: 2 })}</p>
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                  <Mail className="w-7 h-7" />
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-white mb-3 tracking-tight">{t("register.code_title")}</h1>
                <p className="text-white/50 text-sm font-medium leading-relaxed">{t("register.code_sent")}</p>
                <p className="text-white font-bold text-sm mt-1 mb-8 flex items-center gap-3 flex-wrap">
                  <span dir="ltr">{email.trim().toLowerCase()}</span>
                  <button onClick={() => { setStep("details"); setError(""); }} className="text-primary text-xs font-black hover:underline">
                    {t("register.change_email")}
                  </button>
                </p>

                <ErrorBox message={error} />

                <CodeInput
                  value={code}
                  disabled={busy}
                  onChange={(v) => {
                    setCode(v);
                    if (v.length === EMAIL_CODE_LENGTH) submitCode(v);
                  }}
                />
                <p className="text-white/40 text-xs font-medium mt-4">{t("register.code_spam")}</p>

                <button
                  onClick={() => submitCode()}
                  disabled={busy || code.length !== EMAIL_CODE_LENGTH}
                  className="mt-8 w-full h-[58px] bg-primary text-black font-black text-base rounded-[20px] transition-all flex items-center justify-center gap-2 hover:bg-[#F2CE57] active:scale-[0.98] disabled:opacity-40 shadow-[0_15px_30px_-10px_rgba(212,175,55,0.5)]"
                >
                  {busy ? <Loader2 className="w-6 h-6 animate-spin" /> : t("register.verify")}
                </button>
                <button
                  onClick={resend}
                  disabled={resendIn > 0}
                  className="mt-4 w-full text-sm font-bold text-primary disabled:text-white/30 hover:underline disabled:no-underline"
                >
                  {resendIn > 0 ? fill("register.resend_in", { s: resendIn }) : t("register.resend")}
                </button>
              </motion.div>
            )}

            {step === "google" && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-3xl lg:text-4xl font-black text-white mb-3 tracking-tight">{t("register.google_title")}</h1>
                <p className="text-white/50 text-sm font-medium mb-6 leading-relaxed">{t("register.google_subtitle")}</p>
                <div className="flex items-center gap-3 p-3 mb-6 rounded-2xl bg-white/[0.03] border border-white/10">
                  <GoogleMark />
                  <span className="text-white/80 text-sm font-bold truncate" dir="ltr">{googleEmail}</span>
                </div>
                <form onSubmit={submitGoogle} className="space-y-5" noValidate>
                  <Field
                    label={t("register.name")}
                    hint={t("register.name_hint")}
                    value={name}
                    autoComplete="name"
                    onChange={(v) => { setName(v); checkName(v); }}
                    check={nameCheck}
                    showError
                  />
                  <TermsBox checked={terms} onChange={onTerms} t={t} invalid={showErrors && !terms} />
                  <ErrorBox message={error} />
                  <SubmitButton busy={false} label={t("register.create")} />
                </form>
                <button onClick={useAnotherAccount} className="mt-6 w-full text-sm font-bold text-white/50 hover:text-white">
                  {t("register.google_other")}
                </button>
              </motion.div>
            )}

            {step === "creating" && (
              <div className="flex flex-col items-center justify-center py-32 gap-5">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <p className="text-white/70 font-bold">{t("register.creating")}</p>
              </div>
            )}

            {step === "done" && (
              <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-16">
                <div className="w-20 h-20 mx-auto rounded-full bg-green-400/15 text-green-400 flex items-center justify-center mb-8">
                  <Check className="w-10 h-10" strokeWidth={3} />
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-white mb-4">{t("register.done_title")}</h1>
                {courseId ? (
                  <>
                    <p className="text-white/60 font-medium mb-10 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> {t("register.done_to_payment")}
                    </p>
                    <Link href={next} className="inline-flex items-center justify-center w-full h-[58px] bg-primary text-black font-black rounded-[20px]">
                      {t("register.done_pay")}
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-white/60 font-medium mb-10 leading-relaxed">{t("register.done_body")}</p>
                    <Link href={next} className="inline-flex items-center justify-center w-full h-[58px] bg-primary text-black font-black rounded-[20px] mb-6">
                      {t("register.browse")}
                    </Link>
                    <StoreLinks />
                  </>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* ─── Side panel: the course being bought, or why join ─── */}
        <div className="hidden md:flex md:w-1/2 relative self-stretch overflow-hidden">
          <Image src="/assets/images/modern_calligro_login.png" alt="" fill className="object-cover opacity-40" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-secondary via-secondary/70 to-secondary/30" />
          <div className="relative z-10 flex flex-col justify-center w-full p-12 lg:p-20">
            {course ? (
              <div className="max-w-md rounded-[32px] overflow-hidden bg-[#0d0d0d]/90 border border-primary/20 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur">
                {course.courseBanner && (
                  <div className="relative w-full aspect-video">
                    <Image src={formatImageUrl(course.courseBanner)!} alt="" fill className="object-cover" />
                  </div>
                )}
                <div className="p-8">
                  <p className="text-xs text-primary font-black mb-2">{t("register.joining")}</p>
                  <h2 className="text-2xl font-black text-white leading-snug mb-2">{courseTitle}</h2>
                  {course.teacherName && <p className="text-white/50 text-sm font-medium mb-6">{t("register.by")} {course.teacherName}</p>}
                  <div className="flex items-end justify-between pt-5 border-t border-white/10">
                    {price > 0 && <span className="text-3xl font-black text-white">${formatPrice(price)}</span>}
                    <span className="flex items-center gap-2 text-xs font-bold text-white/50"><Lock className="w-3.5 h-3.5" /> {t("register.next_payment")}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-md space-y-6">
                {[
                  { icon: Video, key: "register.perk_live" },
                  { icon: PlayCircle, key: "register.perk_recordings" },
                  { icon: Award, key: "register.perk_certificate" },
                  { icon: MonitorSmartphone, key: "register.perk_app" },
                ].map(({ icon: Icon, key }) => (
                  <div key={key} className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0"><Icon className="w-6 h-6" /></div>
                    <p className="text-white text-lg font-bold">{t(key)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────── pieces ─────────────────────────────

type T = (key: string) => string;

function AuthTabs({ active, loginHref, t }: { active: "register" | "login"; loginHref: string; t: T }) {
  const base = "flex-1 h-11 rounded-full text-sm font-black flex items-center justify-center transition-all";
  return (
    <div className="flex p-1 mb-8 rounded-full bg-white/[0.04] border border-white/10">
      <span className={`${base} ${active === "register" ? "bg-primary text-black" : "text-white/50"}`}>{t("register.tab_new")}</span>
      <Link href={loginHref} className={`${base} text-white/50 hover:text-white`}>{t("register.tab_login")}</Link>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <div role="alert" className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-2xl p-4 mb-6 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{message}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field(props: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  check: Check;
  showError: boolean;
  type?: string;
  dir?: "ltr" | "rtl";
  placeholder?: string;
  autoComplete?: string;
  trailing?: React.ReactNode;
  errorAction?: { href: string; label: string };
}) {
  const { check } = props;
  const invalid = props.showError && check.state === "error";
  return (
    <label className="block">
      <span className="block text-xs font-bold text-white/70 mb-2 px-1">{props.label}</span>
      <div className={`flex items-center gap-2 bg-white/[0.03] border rounded-[18px] px-5 transition-all focus-within:bg-white/[0.05] ${invalid ? "border-red-500/50" : check.state === "ok" ? "border-green-400/30 focus-within:border-primary" : "border-white/10 focus-within:border-primary"}`}>
        <input
          type={props.type || "text"}
          dir={props.dir}
          value={props.value}
          placeholder={props.placeholder}
          autoComplete={props.autoComplete}
          aria-label={props.label}
          aria-invalid={invalid}
          onChange={(e) => props.onChange(e.target.value)}
          className="flex-1 min-w-0 bg-transparent py-4 text-white text-base outline-none placeholder:text-white/20 font-medium"
        />
        {props.trailing}
        {check.state === "checking" && <Loader2 className="w-4 h-4 text-white/40 animate-spin shrink-0" />}
        {check.state === "ok" && <span className="w-5 h-5 rounded-full bg-green-400 text-black flex items-center justify-center shrink-0"><Check className="w-3 h-3" strokeWidth={3} /></span>}
        {invalid && <X className="w-4 h-4 text-red-400 shrink-0" />}
      </div>
      {invalid && check.message ? (
        <span className="block text-xs text-red-400 font-semibold mt-2 px-1">
          {check.message}{" "}
          {props.errorAction && <Link href={props.errorAction.href} className="text-primary underline">{props.errorAction.label}</Link>}
        </span>
      ) : (
        props.hint && <span className="block text-[11px] text-white/35 font-medium mt-2 px-1">{props.hint}</span>
      )}
    </label>
  );
}

function TermsBox({ checked, onChange, t, invalid }: { checked: boolean; onChange: (v: boolean) => void; t: T; invalid: boolean }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none pt-1">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
      <span className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${checked ? "bg-primary border-primary" : invalid ? "border-red-400" : "border-white/25"}`}>
        {checked && <Check className="w-3.5 h-3.5 text-black" strokeWidth={3} />}
      </span>
      <span className="text-sm text-white/60 font-medium leading-relaxed">
        {t("register.terms_prefix")}{" "}
        <Link href="/terms" target="_blank" className="text-primary hover:underline">{t("register.terms")}</Link>{" "}
        {t("register.and")}{" "}
        <Link href="/privacy" target="_blank" className="text-primary hover:underline">{t("register.privacy")}</Link>
      </span>
    </label>
  );
}

function SubmitButton({ busy, label }: { busy: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full h-[58px] bg-primary text-black font-black text-base rounded-[20px] transition-all flex items-center justify-center gap-2 hover:bg-[#F2CE57] active:scale-[0.98] disabled:opacity-50 shadow-[0_15px_30px_-10px_rgba(212,175,55,0.5)]"
    >
      {busy ? <Loader2 className="w-6 h-6 animate-spin" /> : label}
    </button>
  );
}

function GoogleMark() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function GoogleButton({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full h-[58px] flex items-center justify-center gap-3 bg-white text-black rounded-[20px] text-base font-black hover:bg-white/90 transition-all active:scale-[0.98] shadow-xl disabled:opacity-60"
    >
      <GoogleMark />
      {label}
    </button>
  );
}

/** Six boxes; typing, pasting and Arabic digits all work. */
function CodeInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    refs.current[Math.min(value.length, EMAIL_CODE_LENGTH - 1)]?.focus();
  }, [value.length]);

  const setAt = (index: number, typed: string) => {
    const digits = normalizeCode(typed);
    if (!digits) return;
    const nextValue = normalizeCode(value.slice(0, index) + digits);
    onChange(nextValue);
  };

  return (
    <div dir="ltr" className="flex justify-between gap-2" onPaste={(e) => { e.preventDefault(); onChange(normalizeCode(e.clipboardData.getData("text"))); }}>
      {Array.from({ length: EMAIL_CODE_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`${i + 1}`}
          disabled={disabled}
          value={value[i] || ""}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              onChange(value.slice(0, Math.max(0, value[i] ? i : i - 1)));
            }
          }}
          onFocus={(e) => { if (i > value.length) refs.current[value.length]?.focus(); else e.target.select(); }}
          className="w-full aspect-square max-w-[60px] text-center text-2xl font-black text-white bg-white/[0.04] border border-white/10 rounded-2xl outline-none focus:border-primary focus:bg-white/[0.07] transition-all disabled:opacity-50"
        />
      ))}
    </div>
  );
}

function StoreLinks() {
  const cls = "flex-1 h-12 rounded-2xl border border-white/15 text-white text-sm font-bold flex items-center justify-center hover:border-primary hover:text-primary transition-colors";
  return (
    <div className="flex gap-3">
      <a href="https://apps.apple.com/app/calligro-learn-calligraphy/id6761537808" target="_blank" rel="noopener noreferrer" className={cls}>App Store</a>
      <a href="https://play.google.com/store/apps/details?id=com.yazan.calligro_app" target="_blank" rel="noopener noreferrer" className={cls}>Google Play</a>
    </div>
  );
}
