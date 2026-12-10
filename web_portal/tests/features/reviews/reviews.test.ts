import { describe, expect, it } from "vitest";
import { firstName, readableReviews, reviewScore, toPublicReview } from "@/features/reviews/domain/reviews";

const at = (iso: string) => new Date(iso);
const review = (id: string, rating: number, text = "", when = "2026-11-01T00:00:00Z", extra: Record<string, any> = {}) =>
  toPublicReview(id, { rating, reviewText: text, studentName: "Ahmad Ali Hasan", courseName: "Thuluth", teacherId: "t1", timestamp: at(when), ...extra })!;

describe("public reviews", () => {
  it("shows the student by first name only", () => {
    expect(review("a", 5).firstName).toBe("Ahmad");
    expect(firstName("  محمد   الشهابي ")).toBe("محمد");
    expect(firstName(undefined)).toBe("");
    expect(firstName("ahlam")).toBe("Ahlam");
    expect(firstName("Student")).toBe("");
    expect(firstName("User")).toBe("");
  });

  it("drops reviews an admin hid and ratings outside 1–5", () => {
    expect(toPublicReview("x", { rating: 5, isPublic: false })).toBeNull();
    expect(toPublicReview("x", { rating: 0 })).toBeNull();
    expect(toPublicReview("x", { rating: 6 })).toBeNull();
    expect(toPublicReview("x", { rating: "5" })).not.toBeNull();
  });

  it("scores every review, low ones too: 18 fives and 3 fours is 4.9 from 21", () => {
    const all = [...Array(18)].map((_, i) => review(`f${i}`, 5)).concat([...Array(3)].map((_, i) => review(`g${i}`, 4)));
    expect(reviewScore(all)).toEqual({ average: 4.9, count: 21 });
    expect(reviewScore([review("low", 1), review("high", 5)])).toEqual({ average: 3, count: 2 });
    expect(reviewScore([])).toBeNull();
  });

  it("cards: only reviews with something to read, newest first", () => {
    const list = [
      review("short", 5, "ممتاز", "2026-11-05T00:00:00Z"),
      review("short2", 5, "ما شاء الله 💪", "2026-11-06T00:00:00Z"),
      review("old", 4, "دورة رائعة ومعلم صبور جداً", "2026-10-01T00:00:00Z"),
      review("new", 5, "استفدت كثيراً من الحصص المباشرة", "2026-11-20T00:00:00Z"),
    ];
    expect(readableReviews(list).map((r) => r.id)).toEqual(["new", "old"]);
    expect(readableReviews(list, 1).map((r) => r.id)).toEqual(["new"]);
  });
});
