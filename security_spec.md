# Robur security baseline

- Sessions use verified Google Firebase Auth only; no app password or local password authentication. On boot, obsolete credential/active-user storage keys are removed. Existing Firebase profiles are recovered by authenticated UID (private mapping or ownership query). Local-only profiles require registration again.
- Primary admin: verified configured email in Firebase Auth. Other admins: document in /admins/{uid}. Names/handles never grant administrative privileges. Frontend checks are UX only; Firestore rules are authoritative.
- Posts and stories: create requires the authenticated UID to own the athlete profile; updates/deletes require document author UID or server-authorized admin. Identity, athlete ID, and unit are immutable on update. Community interactions remain local until a UID-owned subcollection migration; no permission to edit somebody else's content.
- Firestore rules and DRAFT rules are identical. Deploy the rules to the actual database in Firebase Console before releasing the app. Git commit alone does not activate Firestore rules. Test in Firebase Emulator with two accounts and an admin.
- Remaining tasks: member approval, minor privacy controls, cloud chat/reactions, storage/media migration and complete admin role lifecycle. No client-supplied role should be considered a server authorization.
