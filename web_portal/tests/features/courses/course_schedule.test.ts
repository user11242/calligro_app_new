import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { classLengthMinutes, classStarts, offsetFromStartDate } from "@/features/courses/domain/courseSchedule";
import { homeCourses } from "@/features/courses/domain/coursePolicy";

// The same cases the app and the server run (test/fixtures/schedule_cases.json).
const fixture = JSON.parse(readFileSync(path.resolve(__dirname, "../../../../test/fixtures/schedule_cases.json"), "utf8"));

describe("course classes (same as the app and the server)", () => {
  it("the shared fixture's regular classes", () => {
    const { offsetMinutes, ...course } = fixture.course;
    const starts = classStarts({ ...course, scheduleUtcOffsetMinutes: offsetMinutes });
    expect(starts.map((t) => new Date(t).toISOString().replace(".000", ""))).toEqual(fixture.sessions.regular);
  });

  it("the time zone comes from the start date (saved as the teacher's midnight)", () => {
    expect(offsetFromStartDate("2026-12-14T21:00:00Z")).toBe(180); // midnight in Saudi Arabia
    expect(offsetFromStartDate("2026-12-14T21:07:00Z")).toBeNull();
  });

  it("the moved رقعة course: 18 classes, Mon/Tue, 2 hours", () => {
    const course = {
      selectedDays: ["Monday", "Tuesday"],
      startDate: "2026-12-14T21:00:00Z",
      endDate: "2027-02-14T21:00:00Z",
      startTime: "2026-12-15T13:30:00Z",
      endTime: "2026-12-15T15:30:00Z",
    };
    const starts = classStarts(course);
    expect(starts.length).toBe(18);
    expect(new Date(starts[0]).toISOString()).toBe("2026-12-15T13:30:00.000Z");
    expect(classLengthMinutes(course)).toBe(120);
  });

  it("no days or no start time: no classes", () => {
    expect(classStarts({ startDate: "2026-12-14T21:00:00Z" })).toEqual([]);
  });
});

describe("home page courses", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const listed = (uid: string | null | undefined) => uid !== "test";
  const c = (id: string, start: string, teacherId = "t1") => ({ id, startDate: start, teacherId });

  it("only courses still open, from listed teachers, soonest first", () => {
    const list = [
      c("ended", "2026-11-01T00:00:00Z"),
      c("later", "2026-12-20T00:00:00Z"),
      c("soon", "2026-12-08T00:00:00Z"),
      c("test-teacher", "2026-12-09T00:00:00Z", "test"),
    ];
    expect(homeCourses(list, listed, 6, now).map((x) => x.id)).toEqual(["soon", "later"]);
  });

  it("at most N", () => {
    const list = Array.from({ length: 9 }, (_, i) => c(`c${i}`, `2026-12-${10 + i}T00:00:00Z`));
    expect(homeCourses(list, listed, 6, now).length).toBe(6);
  });
});
