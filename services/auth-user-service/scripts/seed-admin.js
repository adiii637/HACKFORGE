/**
 * Safe Admin Provisioning Script
 *
 * Usage:
 *   ADMIN_EMAIL=admin@hackforge.dev ADMIN_PASSWORD=StrongPassword123! node services/auth-user-service/scripts/seed-admin.js
 *   # Or with CLI flags:
 *   node services/auth-user-service/scripts/seed-admin.js --email admin@hackforge.dev --password StrongPassword123! --name "HackForge Admin"
 *
 * Security:
 *   - Public /api/auth/register always forces role: 'USER'.
 *   - Admin accounts can only be provisioned out-of-band via this CLI script.
 */
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import User from '../src/models/User.js';
import { hashPassword } from '../src/utils/authUtils.js';

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

async function seedAdmin() {
  const email = (getArg('--email') || process.env.ADMIN_EMAIL || 'admin@hackforge.dev').toLowerCase().trim();
  const password = getArg('--password') || process.env.ADMIN_PASSWORD || (config.nodeEnv !== 'production' ? 'AdminPass123!' : null);
  const name = (getArg('--name') || process.env.ADMIN_NAME || 'HackForge Admin').trim();

  if (!password || password.length < 8) {
    console.error('❌ A strong password (min 8 chars) is required via ADMIN_PASSWORD or --password.');
    process.exit(1);
  }

  await mongoose.connect(config.mongoUri);
  console.log(`Connected to auth-user DB (${config.mongoUri.replace(/:\/\/.*@/, '://***@')})`);

  const passwordHash = await hashPassword(password);
  let user = await User.findOne({ email }).select('+passwordHash');

  if (user) {
    user.role = 'ADMIN';
    user.isActive = true;
    user.name = name || user.name;
    user.passwordHash = passwordHash;
    await user.save();
    console.log(`✅ Updated existing user "${email}" to ADMIN role.`);
  } else {
    user = await User.create({
      name,
      email,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    });
    console.log(`✅ Provisioned new ADMIN user "${email}" (id: ${user._id}).`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error('❌ Admin provisioning failed:', err.message);
  process.exit(1);
});
