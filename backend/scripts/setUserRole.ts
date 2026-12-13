import dotenv from 'dotenv';
import path from 'path';
import * as admin from 'firebase-admin';
import { initFirebaseAdmin } from '../src/config/firebaseAdmin';
import { getPlanQuota, isValidPlanTier, VALID_PLAN_TIERS } from '../src/config/plans';
import { VALID_USER_ROLES } from '../src/middleware/auth';
import type { PlanTier, UserRole } from '../../types';

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

interface CliArgs {
  uid?: string;
  email?: string;
  role?: string;
  plan?: string;
  schoolId?: string | null;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = argv[i + 1];
    switch (token) {
      case '--uid':
        args.uid = next;
        i += 1;
        break;
      case '--email':
        args.email = next;
        i += 1;
        break;
      case '--role':
        args.role = next;
        i += 1;
        break;
      case '--plan':
        args.plan = next;
        i += 1;
        break;
      case '--schoolId':
      case '--school-id':
        args.schoolId = next === 'null' || next === '' ? null : next;
        i += 1;
        break;
      default:
        break;
    }
  }
  return args;
}

function printUsage(): void {
  console.log(`
Usage:
  npx ts-node scripts/setUserRole.ts (--uid <uid> | --email <email>) --role <role> [--plan <plan>] [--schoolId <schoolId|null>]

Roles: ${VALID_USER_ROLES.join(', ')}
Plans: ${VALID_PLAN_TIERS.join(', ')}
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if ((!args.uid && !args.email) || !args.role) {
    printUsage();
    process.exit(1);
  }

  if (!VALID_USER_ROLES.includes(args.role as UserRole)) {
    console.error(`Invalid --role "${args.role}". Expected one of: ${VALID_USER_ROLES.join(', ')}`);
    process.exit(1);
  }

  if (args.plan && !isValidPlanTier(args.plan)) {
    console.error(`Invalid --plan "${args.plan}". Expected one of: ${VALID_PLAN_TIERS.join(', ')}`);
    process.exit(1);
  }

  const { db, auth } = initFirebaseAdmin();
  if (!db || !auth) {
    console.error('Firebase Admin SDK is not configured. Provide ADC, FIREBASE_SERVICE_ACCOUNT_PATH, or serviceAccountKey.json.');
    process.exit(1);
  }

  const userRecord = args.uid
    ? await auth.getUser(args.uid)
    : await auth.getUserByEmail(args.email!);

  const userRef = db.collection('users').doc(userRecord.uid);
  const userSnap = await userRef.get();
  const existingData = userSnap.exists ? userSnap.data() : undefined;

  const role = args.role as UserRole;
  const plan: PlanTier = args.plan
    ? (args.plan as PlanTier)
    : isValidPlanTier(existingData?.plan)
    ? existingData!.plan
    : 'explorer';
  const schoolId =
    args.schoolId !== undefined
      ? args.schoolId
      : typeof existingData?.schoolId === 'string'
      ? existingData.schoolId
      : null;

  const prevVersion = Number(userRecord.customClaims?.claimsVersion) || 0;
  const claimsVersion = prevVersion + 1;

  await auth.setCustomUserClaims(userRecord.uid, {
    role,
    schoolId,
    plan,
    claimsVersion,
  });

  const planQuota = getPlanQuota(plan);
  const nowIso = new Date().toISOString();

  await userRef.set(
    {
      uid: userRecord.uid,
      email: userRecord.email || existingData?.email || '',
      displayName: userRecord.displayName || existingData?.displayName || null,
      role,
      plan,
      schoolId,
      projectLimit: planQuota.projectLimit,
      projectCount: typeof existingData?.projectCount === 'number' ? existingData.projectCount : 0,
      updatedAt: nowIso,
      ...(userSnap.exists ? {} : { createdAt: nowIso }),
    },
    { merge: true }
  );

  await db.collection('admin_audit_logs').add({
    action: 'CLI_SET_USER_ROLE',
    targetUid: userRecord.uid,
    targetEmail: userRecord.email || null,
    role,
    plan,
    schoolId,
    claimsVersion,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });

  console.log('Successfully updated user claims and Firestore profile:');
  console.log(
    JSON.stringify(
      {
        uid: userRecord.uid,
        email: userRecord.email,
        role,
        plan,
        schoolId,
        projectLimit: planQuota.projectLimit,
        claimsVersion,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Failed to update user role:', err);
  process.exit(1);
});
