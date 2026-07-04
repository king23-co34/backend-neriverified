const User = require('../models/User');
const env = require('../config/env');

// Creates the first admin account from ADMIN_EMAIL / ADMIN_PASSWORD env vars
// if no admin exists yet. Safe to run on every server start.
async function bootstrapAdmin() {
  if (!env.admin.email || !env.admin.password) {
    console.warn('[bootstrapAdmin] ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin bootstrap.');
    return;
  }

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) return;

  const existingUserWithEmail = await User.findOne({ email: env.admin.email.toLowerCase() });
  if (existingUserWithEmail) {
    existingUserWithEmail.role = 'admin';
    await existingUserWithEmail.save({ validateBeforeSave: false });
    console.log(`[bootstrapAdmin] Promoted existing user ${env.admin.email} to admin.`);
    return;
  }

  await User.create({
    name: env.admin.name,
    email: env.admin.email,
    password: env.admin.password,
    role: 'admin'
  });
  console.log(`[bootstrapAdmin] Created initial admin account: ${env.admin.email}`);
}

module.exports = bootstrapAdmin;
