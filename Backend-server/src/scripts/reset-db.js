/**
 * Rebuilds database from data/menu.seed.json.
 * When using local JSON fallback, a backup is written next to data/db.json first.
 *
 * Usage:
 *   npm run reset-db               (menu, links, settings reset; bookings kept)
 *   npm run reset-db -- --all      (everything reset, including bookings)
 */
import 'dotenv/config';
import { closeDb, resetDb } from '../store.js';

const keepBookings = !process.argv.includes('--all');
const result = await resetDb({ keepBookings });

if (result.mode === 'mongodb') {
  console.log(`MongoDB database reset: ${result.dbName}`);
} else {
  console.log(`Database rebuilt: ${result.dbFile}`);
  if (result.backupFile) console.log(`Previous database backed up to: ${result.backupFile}`);
}
console.log(keepBookings ? 'Bookings were kept. Use --all to wipe them too.' : 'All data was reset.');
await closeDb();
