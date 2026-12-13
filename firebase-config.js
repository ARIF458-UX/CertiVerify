// 1) Replace every placeholder with the Firebase web app config from Firebase Console.
// Firebase Console > Project settings > General > Your apps > SDK setup and configuration.
export const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// 2) After creating the admin user, paste that user's Authentication UID here.
// This is a public identifier, not a password. Firestore rules also enforce this UID.
export const ADMIN_UID = "PASTE_ADMIN_USER_UID";
