import { readFile } from 'node:fs/promises'
import { databasePool } from '../server/database.js'
import { publish } from '../server/publish.js'

const [file, expected] = process.argv.slice(2)
if (!file || !expected || !/^(0|[1-9]\d*)$/.test(expected) || process.argv.length !== 4) {
  console.error('Usage: npm run filings:publish -- <snapshot.json> <expected-current-revision>')
  process.exitCode = 1
} else {
  try {
    const pool = databasePool(process.env.FILESURE_PUBLISHER_URL, 'filesure_publisher')
    try {
      const result = await publish(pool, await readFile(file), Number(expected))
      console.log(result.revision === Number(expected) ? 'Snapshot unchanged.' : 'Snapshot published.')
      console.log('Current revision', result.revision, '· review warnings', result.warnings)
    } finally {
      await pool.end()
    }
  } catch (error) {
    // Only public diagnostics. File paths, submitted values and driver messages stay private.
    console.error(error instanceof Error && 'code' in error && error.code === '40001'
      ? 'Revision changed. Review the latest snapshot before retrying.'
      : 'Publication failed. Check the file, expected revision, credentials and database setup.')
    process.exitCode = 1
  }
}
