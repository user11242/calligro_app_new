"use client";
import { useEffect, useState } from "react";
import { auth } from "@/shared/firebase/client";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { translateText } from "@/shared/i18n/translateText";
import { countText } from "@/shared/i18n/plural";
import { FEE_MULTIPLIER, calculateWebPrice, formatPrice } from "@/features/payments/domain/pricing";
import { toDate } from "@/features/courses/domain/coursePolicy";
import { courseFacts } from "./courseFacts";

/** Students shown on a card only from this many: "17 students joined" helps, "0 enrolled" hurts. */
export const MIN_STUDENTS_SHOWN = 5;

/** What the course card and the featured course show, from the course document (display only). */
export function useCourseInfo(course: any) {
  const { t, locale } = useTranslation();
  const rawTitle: string = course.courseName || course.courseTitle || "";
  const [title, setTitle] = useState(rawTitle);
  useEffect(() => {
    setTitle(rawTitle);
    if (locale !== "ar" && rawTitle) translateText(rawTitle, locale, "ar").then(setTitle);
  }, [rawTitle, locale]);

  const uid = auth.currentUser?.uid;
  const enrolled: string[] = Array.isArray(course.enrolledStudents) ? course.enrolledStudents : [];
  const now = Date.now();
  const start = toDate(course.startDate);
  const end = toDate(course.endDate);
  const facts = courseFacts(course, locale);
  const firstClass = facts.first ?? start;
  const seatsLeft = course.maxStudents > 0 ? Math.max(0, course.maxStudents - enrolled.length) : null;
  const price = Number(course.price || 0);

  return {
    t,
    locale,
    title,
    level: (course.selectedCategory || "Beginner") as string,
    isEnrolled: !!uid && enrolled.includes(uid),
    started: !!start && start.getTime() <= now,
    ended: !!end && end.getTime() + 24 * 3600 * 1000 < now,
    firstClass,
    startsLine: firstClass
      ? t("course.starts_on").replace("{date}", firstClass.toLocaleDateString(facts.loc, { weekday: "short", day: "numeric", month: "short" }))
      : "",
    classesLine: facts.classes > 0 ? countText(t, "course.classes", facts.classes, locale) : "",
    daysLine: facts.days,
    timeLine: facts.time ? t("course.at_your_time").replace("{time}", facts.time) : "",
    seatsLeft,
    studentsLine: enrolled.length >= MIN_STUDENTS_SHOWN ? countText(t, "course.joined", enrolled.length, locale) : "",
    price: price > 0 ? `$${formatPrice(calculateWebPrice(price))}` : "",
    oldPrice: price > 0 ? `$${formatPrice(price * FEE_MULTIPLIER)}` : "",
  };
}
