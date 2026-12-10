"use client";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { auth, db } from "@/shared/firebase/client";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { MoveRight, Globe, LogOut, User as UserIcon, Menu, X, Search, BookOpen, Users, Info, BadgeCheck, ChevronRight } from "lucide-react";
import { useLocale } from "@/shared/i18n/LocaleContext";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { motion, AnimatePresence } from "framer-motion";

const LANGS = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

export default function Navbar() {
  const { locale, setLocale, isRTL } = useLocale();
  const { t } = useTranslation();
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState<string>("");
  const [userPhoto, setUserPhoto] = useState<string>("");
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const navLinks = [
    { href: "/courses", label: t("nav.courses"), icon: BookOpen },
    { href: "/teachers", label: t("nav.teachers"), icon: Users },
    { href: "/about", label: t("nav.about"), icon: Info },
    { href: "/verify", label: t("portal.verify_link"), icon: BadgeCheck },
  ];

  // The mobile menu closes on navigation and on Escape, and the page behind it does not scroll.
  useEffect(() => setIsOpen(false), [pathname]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserName(data.name || data.displayName || user.displayName || "User");
          setUserPhoto(data.photoUrl || data.photoURL || user.photoURL || "");
        } else {
          setUserName(user.displayName || "User");
          setUserPhoto(user.photoURL || "");
        }
      } else {
        setUserName("");
        setUserPhoto("");
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    window.location.href = "/";
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/courses?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsOpen(false);
    }
  };

  return (
    <>
      <motion.nav 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-4 left-0 right-0 z-[60] flex justify-center pointer-events-none px-4 transition-all duration-500`}
      >
        <motion.div 
          layout
          className={`pointer-events-auto flex items-center justify-between gap-6 px-6 py-3 rounded-full transition-all duration-500 ${
            scrolled 
              ? "bg-[#1F1F1F]/80 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] w-full max-w-5xl" 
              : "bg-transparent w-full max-w-7xl"
          }`}
          dir={isRTL ? "rtl" : "ltr"}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group" dir="ltr">
            <Image 
              src="/assets/images/Logo.png"
              alt="Calligro Logo"
              width={32}
              height={32}
              className="w-8 h-8 object-contain drop-shadow-md"
            />
            <span className={`text-xl font-black text-white font-outfit tracking-tighter transition-all ${scrolled ? "hidden sm:block" : "block"}`}>
              CALLIGRO
            </span>
          </Link>
          
          {/* Desktop Center: Links + Full-Size Search */}
          <div className="hidden lg:flex items-center flex-1 justify-between px-8 gap-8">
            <div className="flex items-center gap-6 text-sm font-bold text-white/70 shrink-0">
              <Link href="/courses" className="hover:text-white transition-colors relative group">
                {t("nav.courses")}
                <span className="absolute -bottom-2 left-0 w-full h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-full" />
              </Link>
              <Link href="/teachers" className="hover:text-white transition-colors relative group">
                {t("nav.teachers")}
                <span className="absolute -bottom-2 left-0 w-full h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-full" />
              </Link>
              <Link href="/about" className="hover:text-white transition-colors relative group">
                {t("nav.about")}
                <span className="absolute -bottom-2 left-0 w-full h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-full" />
              </Link>
            </div>

            {/* Premium Full-Size Search Bar */}
            <form onSubmit={handleSearch} className="relative w-full max-w-md group" dir={isRTL ? "rtl" : "ltr"}>
              <div className={`absolute inset-y-0 ${isRTL ? 'right-4' : 'left-4'} flex items-center pointer-events-none transition-colors group-focus-within:text-primary text-white/40`}>
                <Search className="w-4 h-4" />
              </div>
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("nav.search") || "What do you want to learn today?"}
                className={`w-full bg-black/20 border border-white/10 rounded-full py-2.5 ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} text-white placeholder:text-white/40 focus:outline-none focus:border-primary/50 focus:bg-black/60 focus:ring-[3px] focus:ring-primary/10 transition-all duration-300 font-medium text-sm shadow-[inset_0_2px_10px_rgba(0,0,0,0.2)] hover:bg-white/5 hover:border-white/20`}
              />
              <div className={`absolute inset-y-0 ${isRTL ? 'left-1.5' : 'right-1.5'} flex items-center`}>
                <button type="submit" className="bg-primary/90 hover:bg-primary text-black text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full transition-all opacity-0 group-focus-within:opacity-100 scale-90 group-focus-within:scale-100 shadow-[0_0_15px_rgba(235,185,55,0.4)] whitespace-nowrap overflow-hidden">
                  {locale === 'ar' ? "بحث" : locale === 'tr' ? "Ara" : "Search"}
                </button>
              </div>
            </form>
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">

            {/* Language Switcher */}
            <div className={`relative flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer h-[34px]`}>
              <Globe className="w-4 h-4 text-white/70 pointer-events-none" />
              <span className="text-[11px] font-black uppercase tracking-widest text-white pointer-events-none">
                {locale.toUpperCase()}
              </span>
              <select 
                value={locale} 
                onChange={(e) => setLocale(e.target.value as any)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer appearance-none"
              >
                <option value="en" className="text-black">EN</option>
                <option value="ar" className="text-black">AR</option>
                <option value="tr" className="text-black">TR</option>
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-4">
                <Link href="/profile">
                  <div className="flex items-center gap-3 bg-white/5 pr-4 pl-1 py-1 rounded-full border border-white/10 hover:bg-white/10 transition-colors cursor-pointer" dir={isRTL ? "ltr" : "ltr"}>
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-white overflow-hidden border border-primary/40">
                      {userPhoto ? (
                        <Image 
                          src={userPhoto} 
                          alt="User" 
                          width={32}
                          height={32}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserIcon className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-white font-outfit uppercase tracking-wider max-w-[100px] truncate">
                      {userName}
                    </span>
                  </div>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                  title={t("nav.logout")}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="px-4 py-2.5 rounded-full text-xs font-bold text-white/80 hover:text-white transition-colors">
                  {t("nav.student_login")}
                </Link>
                <Link
                  href="/register"
                  className="px-6 py-2.5 rounded-full bg-primary text-black text-xs font-black flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(235,185,55,0.3)]"
                >
                  {t("login.create_account")}
                  <MoveRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Toggle */}
          <button 
            onClick={() => setIsOpen(!isOpen)}
            aria-label={t("nav.menu")}
            aria-expanded={isOpen}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-full bg-white/10 border border-white/20 text-white"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </motion.div>
      </motion.nav>

      {/* Mobile menu: a sheet under the bar, with a backdrop that closes it */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-[48] bg-black/60 backdrop-blur-sm lg:hidden"
              aria-hidden
            />
            <motion.div
              key="menu-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t("nav.menu")}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-[84px] inset-x-3 z-[49] max-h-[calc(100dvh-96px)] overflow-y-auto rounded-[28px] bg-[#181818] ring-1 ring-white/10 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] lg:hidden"
              dir={isRTL ? "rtl" : "ltr"}
            >
              {/* Search */}
              <form onSubmit={handleSearch} className="relative">
                <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("nav.search")}
                  className="w-full rounded-2xl bg-white/[0.05] py-3.5 ps-11 pe-4 text-[15px] text-white placeholder:text-white/40 outline-none ring-1 ring-white/[0.08] focus:ring-primary/50 [&::-webkit-search-cancel-button]:hidden"
                />
              </form>

              {/* Links */}
              <nav className="mt-2 flex flex-col">
                {navLinks.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname?.startsWith(href + "/");
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setIsOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-2xl px-3 py-3.5 text-[15px] font-semibold transition-colors ${
                        active ? "bg-primary/10 text-primary" : "text-white/85 hover:bg-white/[0.05] active:bg-white/[0.08]"
                      }`}
                    >
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${active ? "bg-primary/15" : "bg-white/[0.05]"}`}>
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="flex-1">{label}</span>
                      <ChevronRight className={`h-4 w-4 opacity-40 ${isRTL ? "rotate-180" : ""}`} />
                    </Link>
                  );
                })}
              </nav>

              {/* Language */}
              <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm text-white/60">
                  <Globe className="h-4 w-4" />
                  {t("nav.language")}
                </span>
                <div className="flex rounded-full bg-black/30 p-1 ring-1 ring-white/[0.06]" role="radiogroup" aria-label={t("nav.language")}>
                  {LANGS.map((l) => (
                    <button
                      key={l.code}
                      role="radio"
                      aria-checked={locale === l.code}
                      onClick={() => setLocale(l.code as any)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                        locale === l.code ? "bg-primary text-black" : "text-white/60 hover:text-white"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Account */}
              <div className="mt-3 border-t border-white/[0.07] pt-3">
                {user ? (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/profile"
                      onClick={() => setIsOpen(false)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 hover:bg-white/[0.05]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 ring-2 ring-primary/30">
                        {userPhoto ? (
                          <Image src={userPhoto} alt="" width={44} height={44} className="h-full w-full object-cover" />
                        ) : (
                          <UserIcon className="h-5 w-5 text-primary" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-white" dir="auto">{userName}</span>
                        <span className="block text-xs text-white/45">{t("nav.profile")}</span>
                      </span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      aria-label={t("nav.logout")}
                      title={t("nav.logout")}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-400 ring-1 ring-red-500/20"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center rounded-full py-3.5 text-sm font-bold text-white ring-1 ring-white/15 hover:bg-white/[0.05]"
                    >
                      {t("nav.student_login")}
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center rounded-full bg-primary px-3 py-3.5 text-center text-[13px] font-bold leading-tight text-black hover:brightness-110"
                    >
                      {t("login.create_account")}
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
