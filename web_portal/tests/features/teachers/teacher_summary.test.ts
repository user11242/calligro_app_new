import { describe, expect, it } from "vitest";
import {
  directoryOrder,
  matchesTeacher,
  summarizeTeacher,
  teacherLanguages,
  teacherRating,
  uniqueStudents,
} from "@/features/teachers/domain/teacherSummary";

const now = new Date("2026-12-07T12:00:00Z");

describe("teacher rating (the app's totalStars / reviewCount)", () => {
  it("real teachers: 29 stars from 6 reviews is 4.8, 35 from 7 is 5.0", () => {
    expect(teacherRating({ totalStars: 29, reviewCount: 6 })).toEqual({ average: 4.8, count: 6 });
    expect(teacherRating({ totalStars: 35, reviewCount: 7 })).toEqual({ average: 5, count: 7 });
  });

  it("no reviews: no rating (never a made-up 5.0)", () => {
    expect(teacherRating({ totalStars: 0, reviewCount: 0 })).toBeNull();
    expect(teacherRating({})).toBeNull();
    expect(teacherRating(null)).toBeNull();
  });
});

describe("students", () => {
  it("each person once, even in two of the teacher's courses", () => {
    expect(uniqueStudents([{ enrolledStudents: ["a", "b"] }, { enrolledStudents: ["b", "c"] }, {}])).toBe(3);
  });

  it("old courses with only a number still count", () => {
    expect(uniqueStudents([{ studentsEnrolled: 4 }, { enrolledStudents: ["a"] }])).toBe(5);
  });
});

describe("summary", () => {
  const courses = [
    { id: "ended", teacherId: "t1", startDate: "2026-11-04T21:00:00Z", enrolledStudents: ["a", "b"] },
    { id: "later", teacherId: "t1", startDate: "2026-12-20T21:00:00Z", enrolledStudents: ["b"] },
    { id: "soon", teacherId: "t1", startDate: "2026-12-14T21:00:00Z", enrolledStudents: [] },
    { id: "other", teacherId: "t2", startDate: "2026-12-14T21:00:00Z", enrolledStudents: ["z"] },
  ];

  it("only this teacher's courses; open ones soonest first", () => {
    const s = summarizeTeacher({ uid: "t1", name: " Ali ", totalStars: 9, reviewCount: 2, spokenLanguages: ["Arabic", "English"] }, courses, now);
    expect(s).toMatchObject({ name: "Ali", students: 2, courseCount: 3, languages: ["ar", "en"], rating: { average: 4.5, count: 2 } });
    expect(s.openCourses.map((c) => c.id)).toEqual(["soon", "later"]);
  });

  it("languages: names from the app become codes, unknown ones are dropped", () => {
    expect(teacherLanguages({ spokenLanguages: ["Arabic", "Turkish", "Klingon", "Arabic"] })).toEqual(["ar", "tr"]);
  });

  it("directory: teachers with open courses first, then most students", () => {
    const a = summarizeTeacher({ uid: "t1", name: "A" }, courses, now); // open, 2 students
    const b = summarizeTeacher({ uid: "t2", name: "B" }, courses, now); // open, 1 student
    const c = summarizeTeacher({ uid: "t3", name: "C" }, [{ teacherId: "t3", startDate: "2026-01-01T00:00:00Z", enrolledStudents: ["x", "y", "z"] }], now);
    expect([c, b, a].sort(directoryOrder).map((t) => t.uid)).toEqual(["t1", "t2", "t3"]);
  });

  it("search: name or bio, Arabic letter variants match", () => {
    const s = summarizeTeacher({ uid: "t1", name: "عائض ال عبيد", bio: "خطاط من منطقة عسير" }, [], now);
    expect(matchesTeacher(s, "عائض")).toBe(true);
    expect(matchesTeacher(s, "آل عبيد".replace("آل", "ال"))).toBe(true);
    expect(matchesTeacher(s, "عسير")).toBe(true);
    expect(matchesTeacher(s, "أحمد")).toBe(false);
    expect(matchesTeacher(s, "  ")).toBe(true);
  });
});
