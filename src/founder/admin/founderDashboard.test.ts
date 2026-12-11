import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FOUNDER_AUTH_POLICY,
  INITIAL_FOUNDER_DASHBOARD_CONTRACT,
} from '../founderDashboardArchitecture';

test('FounderDashboard structural foundation under src/founder/admin has zero private user data imports or fabricated stats', () => {
  const adminDir = path.resolve(process.cwd(), 'src/founder/admin');
  const tsxFiles = fs
    .readdirSync(adminDir)
    .filter((file) => file.endsWith('.tsx'));

  assert.ok(tsxFiles.includes('FounderDashboard.tsx'));
  assert.ok(tsxFiles.includes('UserStatsStubCard.tsx'));
  assert.ok(tsxFiles.includes('FeatureAnalyticsStubCard.tsx'));
  assert.ok(tsxFiles.includes('AnnouncementsStubCard.tsx'));

  const forbiddenPatterns = [
    /localDb/,
    /AppState/,
    /seedData/,
    /state\.transactions/,
    /state\.balance/,
    /state\.goals/,
    /state\.debts/,
    /VITE_ADMIN_PASSWORD/,
    /hardcodedPassword/,
  ];

  for (const file of tsxFiles) {
    const content = fs.readFileSync(path.join(adminDir, file), 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Forbidden reference ${pattern} found in src/founder/admin/${file}`
      );
    }
  }

  // Contract starts strictly offline with null aggregate counts (no mock numbers)
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.backendStatus, 'not_configured_offline_first');
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.totalUsers, null);
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.dailyActiveUsers, null);
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.monthlyActiveUsers, null);
  assert.equal(FOUNDER_AUTH_POLICY.allowUsernameOnlyAuthorization, false);
  assert.equal(FOUNDER_AUTH_POLICY.embedSecretsInClientBundleOrApk, false);
});
