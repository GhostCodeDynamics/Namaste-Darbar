/**
 * Rebuilds data/db.json from data/menu.seed.json.
 * A backup of the current database is written next to it first.
 *
 * Usage:
 *   npm run reset-db               (menu, links, settings reset; bookings kept)
 *   npm run reset-db -- --all      (everything reset, including bookings)
 */
import { resetDb } from '../store.js';

const keepBookings = !process.argv.includes('--all');
const { dbFile, backupFile } = resetDb({ keepBookings });

console.log(`Database rebuilt: ${dbFile}`);
if (backupFile) console.log(`Previous database backed up to: ${backupFile}`);
console.log(keepBookings ? 'Bookings were kept. Use --all to wipe them too.' : 'All data was reset.');
