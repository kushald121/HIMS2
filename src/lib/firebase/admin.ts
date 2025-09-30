// lib/firebase/admin.ts
import * as admin from "firebase-admin";

if (!admin.apps.length) {
  const serviceAccountKey = process.env.FIREBASE_ADMIN_KEY;
  
  if (!serviceAccountKey) {
    throw new Error("FIREBASE_ADMIN_KEY environment variable is not set");
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(serviceAccountKey);
  } catch (error) {
    throw new Error("Invalid FIREBASE_ADMIN_KEY format");
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://${serviceAccount.project_id}-default-rtdb.firebaseio.com`,
  });
}

export const adminDb = admin.firestore();
export const adminAuth = admin.auth();
export default admin;