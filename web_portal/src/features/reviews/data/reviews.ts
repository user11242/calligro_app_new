import { collection, onSnapshot, type Firestore } from "firebase/firestore";
import { toPublicReview, type PublicReview } from "../domain/reviews";

/** Every public review, live (reviews are public; firestore.rules). */
export function watchReviews(db: Firestore, onChange: (reviews: PublicReview[]) => void): () => void {
  return onSnapshot(
    collection(db, "reviews"),
    (snap) => onChange(snap.docs.map((d) => toPublicReview(d.id, d.data())).filter((r): r is PublicReview => !!r)),
    () => onChange([]),
  );
}
