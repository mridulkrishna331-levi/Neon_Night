import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';

/**
 * Safely promotes an existing signed-up user to the 'admin' role.
 * Usage: npm run promote-admin -- user@example.com
 * Never hard-codes passwords in source code.
 */
async function promoteAdmin() {
  const emailArg = process.argv[2];
  if (!emailArg) {
    console.error('Usage: npm run promote-admin -- <user-email>');
    process.exit(1);
  }

  const normalizedEmail = emailArg.trim().toLowerCase();

  try {
    await connectDatabase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      console.error(
        `[promote-admin] No user found with email "${normalizedEmail}". Sign up in the web app first, then run this command.`
      );
      process.exitCode = 1;
      return;
    }

    if (user.role === 'admin') {
      console.log(`[promote-admin] ${user.email} is already an admin.`);
      return;
    }

    user.role = 'admin';
    await user.save();
    console.log(`[promote-admin] Successfully promoted ${user.email} (${user.name}) to admin.`);
  } catch (err) {
    console.error('[promote-admin] Error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

promoteAdmin();
