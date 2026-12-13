import fs from 'fs';
import path from 'path';
import * as admin from 'firebase-admin';

export interface FirebaseAdminInstances {
  db: admin.firestore.Firestore | null;
  auth: admin.auth.Auth | null;
}

function resolveServiceAccountPath(): string | null {
  const envPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (envPath) {
    const resolved = path.isAbsolute(envPath)
      ? envPath
      : path.resolve(process.cwd(), envPath);
    if (fs.existsSync(resolved)) {
      return resolved;
    }
    throw new Error(`FIREBASE_SERVICE_ACCOUNT_PATH not found at ${resolved}`);
  }

  const candidates = [
    path.resolve(__dirname, '../../serviceAccountKey.json'),
    path.resolve(__dirname, '../../../serviceAccountKey.json'),
    path.resolve(__dirname, '../../../../serviceAccountKey.json'),
    path.resolve(process.cwd(), 'serviceAccountKey.json'),
    path.resolve(process.cwd(), '../serviceAccountKey.json'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

function hasAdcOrEmulatorEnv(): boolean {
  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.K_SERVICE ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.GCLOUD_PROJECT ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST ||
      process.env.FIRESTORE_EMULATOR_HOST
  );
}

/**
 * Initializes Firebase Admin SDK using:
 * 1) FIREBASE_SERVICE_ACCOUNT_PATH
 * 2) Local serviceAccountKey.json (development)
 * 3) Application Default Credentials / Cloud Run / Firebase Emulators
 */
export function initFirebaseAdmin(): FirebaseAdminInstances {
  if (admin.apps.length > 0) {
    return {
      db: admin.firestore(),
      auth: admin.auth(),
    };
  }

  try {
    const saPath = resolveServiceAccountPath();
    if (saPath) {
      const raw = fs.readFileSync(saPath, 'utf8');
      const serviceAccount = JSON.parse(raw);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id || process.env.GOOGLE_CLOUD_PROJECT,
      });
      console.log(`Firebase Admin SDK initialized from service account (${path.basename(saPath)}).`);
      return {
        db: admin.firestore(),
        auth: admin.auth(),
      };
    }

    if (hasAdcOrEmulatorEnv()) {
      const projectId =
        process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
      admin.initializeApp(projectId ? { projectId } : undefined);
      console.log('Firebase Admin SDK initialized via ADC / Emulator environment.');
      return {
        db: admin.firestore(),
        auth: admin.auth(),
      };
    }

    console.log(
      'Firebase Admin SDK not configured (no serviceAccountKey.json, FIREBASE_SERVICE_ACCOUNT_PATH, or ADC/emulator env found). Auth and Firestore persistence routes will return 503.'
    );
    return { db: null, auth: null };
  } catch (error) {
    console.error('Could not initialize Firebase Admin SDK:', error);
    return { db: null, auth: null };
  }
}
