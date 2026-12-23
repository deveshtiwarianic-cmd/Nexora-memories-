NEXORA PRIVATE GALLERY — SETUP GUIDE

WHAT THIS PROJECT DOES
- Email + password sign-up and sign-in.
- Each account can see only its own gallery.
- Upload photos and videos to Firebase Cloud Storage.
- Gallery file records are stored in Firestore.
- Works as a responsive website on Android and desktop.

IMPORTANT LIMITATIONS
- Cloud storage is not unlimited or guaranteed free. Firebase quotas, billing, file size limits and availability depend on your plan and region.
- This starter does NOT provide permanent/never-delete guarantees or automatic independent backups.
- A file deleted from this app is deleted from Storage. Keep separate backups of important memories.
- Do not publish Firebase service-account keys or private credentials in frontend code.
- The app uses a 100 MB per-file client-side limit; adjust rules and UI together if needed.
- This is a private per-account gallery, not a shared public gallery. Do not share passwords.

SETUP
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App in Project settings and copy its Firebase config.
3. Paste the config values into firebase-config.js.
4. In Firebase Authentication > Sign-in method, enable Email/Password.
5. In Firestore Database, create a database.
6. In Storage, enable Cloud Storage (a billing plan may be required).
7. Paste firestore.rules into Firestore > Rules and publish.
8. Paste storage.rules into Storage > Rules and publish.
9. Host this folder on Firebase Hosting or another static host that serves ES modules over HTTPS.
10. Open the site, choose Create account, and register.

HOSTING
For Firebase Hosting, install/use Firebase CLI on a computer, run `firebase init hosting` in this folder, choose `index.html` as the public directory (or configure the folder), then `firebase deploy`.
You can also use a static host that supports HTTPS and ES modules.

SECURITY NOTES
- Firestore rules enforce per-user access by Firebase Auth UID.
- Storage rules enforce per-user file paths.
- Firebase web config is not a secret, but security rules are essential.
- Do not loosen rules to allow read/write for everyone.
- Test with two different accounts to confirm they cannot see each other's files.
- For stronger production security, add App Check, email verification, account recovery, usage monitoring and independent scheduled backups.

TROUBLESHOOTING
- "Missing or insufficient permissions": check that both rule sets are published.
- Upload fails: confirm Storage is enabled, billing/plan is configured, and storageBucket is correct.
- Sign-in fails: enable Email/Password provider.
- Firestore query index prompt: follow the Firebase console link in the error to create the suggested index.
