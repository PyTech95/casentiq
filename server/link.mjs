// Prints a one-time link for choosing the owner's ID and password (also for a forgotten password).
import { makeSetup } from './auth.mjs';
console.log(`${process.env.SITE_URL || 'https://casentiq.com'}/admin#setup-${makeSetup(Number(process.env.HOURS))}`);
