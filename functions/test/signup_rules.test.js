/**
 * Sign-up (app and website): what a brand-new account may write about itself.
 * The app first saves the push token ({fcmToken, preferredLanguage, lastTokenUpdate}),
 * then sets the role. THE HOLE: that first-role write could also say "approved"
 * and pick its own commission, making anyone an approved teacher without an admin.
 */
const fs = require('fs');
const { assertFails, assertSucceeds, initializeTestEnvironment } = require('@firebase/rules-unit-testing');

let testEnv;
const UID = 'new_user';
const TOKEN_ONLY = { fcmToken: 't', preferredLanguage: 'ar', lastTokenUpdate: 1 };

// The documents the sign-up code writes (UserModel.toMap / studentProfile on the website).
const profile = (role, extra = {}) => ({
  uid: UID, email: 'a@b.com', authProvider: 'email', phone: '', name: 'Sara', name_lower: 'sara',
  role, status: role === 'teacher' ? 'pending' : 'approved', bio: '', photoUrl: '', portfolio: '',
  language: 'ar', spokenLanguages: [], acceptedTerms: true, createdAt: 1,
  followersCount: 0, followingCount: 0, postCount: 0, totalStars: 0, reviewCount: 0, ...extra,
});

describe('Sign-up rules', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'calligro-signup-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('../firestore.rules', 'utf8') },
    });
  });
  afterAll(async () => testEnv.cleanup());
  beforeEach(async () => testEnv.clearFirestore());

  const me = () => testEnv.authenticatedContext(UID).firestore();
  const seed = (path, data) =>
    testEnv.withSecurityRulesDisabled((c) => c.firestore().doc(path).set(data));

  describe('as before: real sign-ups still work', () => {
    it('website / app student sign-up: users + students + both locks in one batch', async () => {
      const db = me();
      const b = db.batch();
      b.set(db.doc(`users/${UID}`), profile('student'));
      b.set(db.doc(`students/${UID}`), profile('student'));
      b.set(db.doc('locked_emails/a@b.com'), { uid: UID, createdAt: 1 });
      b.set(db.doc('locked_usernames/sara'), { uid: UID, createdAt: 1 });
      await assertSucceeds(b.commit());
    });

    it('teacher sign-up creates a PENDING profile', async () => {
      await assertSucceeds(me().doc(`users/${UID}`).set(profile('teacher')));
    });

    it('push token first, then the role (student or pending teacher)', async () => {
      await seed(`users/${UID}`, TOKEN_ONLY);
      await assertSucceeds(me().doc(`users/${UID}`).set(profile('student'), { merge: true }));
      await testEnv.clearFirestore();
      await seed(`users/${UID}`, TOKEN_ONLY);
      await assertSucceeds(me().doc(`users/${UID}`).set(profile('teacher'), { merge: true }));
    });
  });

  describe('THE HOLE: nobody approves themself or picks their commission', () => {
    it('after the push token: cannot become an APPROVED teacher', async () => {
      await seed(`users/${UID}`, TOKEN_ONLY);
      await assertFails(me().doc(`users/${UID}`).set(profile('teacher', { status: 'approved' }), { merge: true }));
      await assertFails(me().doc(`users/${UID}`).update({ role: 'teacher', status: 'approved' }));
      await assertFails(me().doc(`users/${UID}`).update({ role: 'teacher', approved: true }));
    });

    it('after the push token: cannot set a commission or rating totals', async () => {
      await seed(`users/${UID}`, TOKEN_ONLY);
      await assertFails(me().doc(`users/${UID}`).set(profile('teacher', { commissionRate: 0 }), { merge: true }));
      await assertFails(me().doc(`users/${UID}`).set(profile('student', { totalStars: 500, reviewCount: 100 }), { merge: true }));
    });

    it('a new profile: no commission, no approval flag, no rating totals', async () => {
      await assertFails(me().doc(`users/${UID}`).set(profile('teacher', { commissionRate: 0 })));
      await assertFails(me().doc(`users/${UID}`).set(profile('teacher', { approved: true })));
      await assertFails(me().doc(`users/${UID}`).set(profile('student', { totalStars: 500, reviewCount: 100 })));
      await assertFails(me().doc(`users/${UID}`).set(profile('admin')));
    });

    it('the teachers document: no commission or approval at sign-up either', async () => {
      await assertSucceeds(me().doc(`teachers/${UID}`).set(profile('teacher')));
      await testEnv.clearFirestore();
      await assertFails(me().doc(`teachers/${UID}`).set(profile('teacher', { commissionRate: 0 })));
      await assertFails(me().doc(`teachers/${UID}`).set(profile('teacher', { approved: true })));
    });

    it("someone else's email or name lock cannot be taken over", async () => {
      await seed('locked_emails/a@b.com', { uid: 'someone_else' });
      await seed('locked_usernames/sara', { uid: 'someone_else' });
      await assertFails(me().doc('locked_emails/a@b.com').set({ uid: UID }));
      await assertFails(me().doc('locked_usernames/sara').set({ uid: UID }));
    });
  });
});
