/**
 * Test teacher accounts kept off the public website (home, teachers page, course catalog).
 * Their accounts, courses and data are untouched; they are only not advertised.
 * Add a uid here to hide another account.
 */
export const HIDDEN_TEACHER_IDS: ReadonlySet<string> = new Set([
  "B21AGoUloKRuMXaUdImDbKYIC3V2", // "Teacher"
  "g4603NJoZxbMkqjSLfMuvpaLL5G3", // "Calligro Teacher"
  "uS75pidVWqbDOuEyNOeoOPM4zci1", // "Yazan User"
  "wllQMheQw9hTUg0BXugD4DJgsMx2", // "sd fsd"
]);

export const isListedTeacher = (uid: string | null | undefined): boolean => !!uid && !HIDDEN_TEACHER_IDS.has(uid);
