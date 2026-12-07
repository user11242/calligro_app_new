import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import {
  courseIdIn,
  emailKey,
  emailProblem,
  nameProblem,
  normalizeCode,
  passwordChecks,
  passwordProblem,
  safeRedirect,
  studentProfile,
  usernameKey,
} from "@/features/auth/domain/signupRules";

// The same cases as the app's test/features/auth/domain/auth_form_rules_test.dart:
// the website must accept and refuse exactly what the app does.
describe("name (same as the app)", () => {
  it("ok", () => {
    for (const n of ["Ali", "يزن قطوس", "Şükrü 2", "Yazan Qattous"]) expect(nameProblem(n), n).toBeNull();
  });
  it("problems", () => {
    expect(nameProblem("  ")).toBe("empty");
    expect(nameProblem("Al")).toBe("length");
    expect(nameProblem("A".repeat(51))).toBe("length");
    expect(nameProblem("12345")).toBe("characters");
    expect(nameProblem("Ali!")).toBe("characters");
  });
});

describe("email (same as the app)", () => {
  it("real addresses pass", () => {
    for (const e of ["john_doe@gmail.com", "a-b@my-school.edu.jo", "x+y@z.academy", "name.surname@mail.co.uk", " ali@x.com "]) {
      expect(emailProblem(e), e).toBeNull();
    }
  });
  it("not addresses", () => {
    expect(emailProblem("")).toBe("empty");
    for (const e of ["ali", "ali@", "@x.com", "ali@x", "ali@x.c", "a li@x.com", "ali@@x.com", "ali@x..com"]) {
      expect(emailProblem(e), e).toBe("format");
    }
  });
});

describe("password (same as the app)", () => {
  it("capital + digit + ANY symbol, 6+", () => {
    for (const p of ["Abc@123", "Abc#123", "Abc.123", "Pass_w0rd", "Ünal#9x"]) expect(passwordProblem(p), p).toBeNull();
  });
  it("problems", () => {
    expect(passwordProblem("")).toBe("empty");
    expect(passwordProblem("Ab@1")).toBe("tooShort");
    expect(passwordProblem("abc@123")).toBe("complexity");
    expect(passwordProblem("Abc@def")).toBe("complexity");
    expect(passwordProblem("Abc1234")).toBe("complexity");
    expect(passwordProblem("Abc 123")).toBe("complexity");
  });
  it("checklist parts", () => {
    expect(passwordChecks("abc")).toEqual({ length: false, capital: false, digit: false, symbol: false });
    expect(passwordChecks("Abc@123")).toEqual({ length: true, capital: true, digit: true, symbol: true });
  });
});

describe("registry keys (AccountKeys)", () => {
  it("trim + lower case", () => {
    expect(usernameKey("  Yazan Qattous ")).toBe("yazan qattous");
    expect(emailKey(" Ali@Gmail.COM ")).toBe("ali@gmail.com");
  });
});

describe("email code", () => {
  it("Arabic digits become 0-9, at most 6", () => {
    expect(normalizeCode("١٢٣٤٥٦")).toBe("123456");
    expect(normalizeCode("12 34-56789")).toBe("123456");
  });
});

describe("student profile = the app's UserModel.toMap", () => {
  const appFields = [
    "uid", "email", "authProvider", "phone", "name", "name_lower", "role", "status", "bio", "photoUrl",
    "portfolio", "language", "spokenLanguages", "acceptedTerms", "createdAt",
    "followersCount", "followingCount", "postCount", "totalStars", "reviewCount",
  ];

  it("has exactly the app's fields", () => {
    const p = studentProfile({ uid: "u1", name: "Ali", email: "a@b.co", provider: "email", language: "ar", createdAt: 1 });
    expect(Object.keys(p).sort()).toEqual([...appFields].sort());
  });

  it("the app model still writes these fields (fails if the app adds or drops one)", () => {
    const dart = readFileSync(path.resolve(__dirname, "../../../../lib/features/auth/data/models/user_model.dart"), "utf8");
    const toMap = dart.slice(dart.indexOf("toMap()"));
    const written = [...toMap.matchAll(/"([a-zA-Z_]+)":/g)].map((m) => m[1]);
    expect([...new Set(written)].sort()).toEqual([...appFields].sort());
  });

  it("email sign-up: approved student, no photo, empty portfolio", () => {
    const p = studentProfile({ uid: "u1", name: " Ali Hasan ", email: " A@B.co ", provider: "email", language: "ar", photoUrl: "x", createdAt: 1 });
    expect(p).toMatchObject({
      role: "student", status: "approved", authProvider: "email", name: "Ali Hasan", name_lower: "ali hasan",
      email: "a@b.co", photoUrl: "", portfolio: "", acceptedTerms: true, phone: "", language: "ar",
    });
  });

  it("Google sign-up keeps the Google photo, portfolio null", () => {
    const p = studentProfile({ uid: "u1", name: "Ali", email: "a@b.co", provider: "google", language: "en", photoUrl: "https://p", createdAt: 1 });
    expect(p).toMatchObject({ authProvider: "google", photoUrl: "https://p", portfolio: null });
  });
});

describe("after sign-in", () => {
  it("only paths on this site", () => {
    expect(safeRedirect("/courses/abc/checkout")).toBe("/courses/abc/checkout");
    expect(safeRedirect("//evil.com")).toBe("/courses");
    expect(safeRedirect("https://evil.com")).toBe("/courses");
    expect(safeRedirect("/\\evil.com")).toBe("/courses");
    expect(safeRedirect(null)).toBe("/courses");
  });
  it("the course a sign-up came from", () => {
    expect(courseIdIn("/courses/Ytv_1-x/checkout")).toBe("Ytv_1-x");
    expect(courseIdIn("/courses/abc")).toBe("abc");
    expect(courseIdIn("/teachers/abc")).toBeNull();
  });
});
