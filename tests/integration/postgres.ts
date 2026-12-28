import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Client } from 'pg'
import { databasePool, readCurrent } from '../../server/database.js'
import { publish } from '../../server/publish.js'
import { serveFilings } from '../../server/filings.js'
import { baselineHash } from '../../src/data/publication.js'

// Only run against a disposable, isolated local cluster. Never accept a hosted URL.
async function verify() {
  const url = new URL(process.env.FILESURE_TEST_ADMIN_URL ?? '')
  assert.equal(url.hostname, '127.0.0.1')
  assert.equal(url.protocol, 'postgresql:')
  assert.equal(url.search, '')
  assert.equal(url.hash, '')
  const admin = new Client({ connectionString: url.href })
  await admin.connect()
  const sql = await readFile('supabase/migrations/20261229000100_filings.sql', 'utf8')
  const original = await readFile('filings.json')
  const password = () => randomBytes(24).toString('hex')
  const login = async (role: 'filesure_reader' | 'filesure_publisher') => {
    url.username = role
    url.password = password()
    await admin.query('alter role ' + role + " password '" + url.password + "'")
    return databasePool(url.href, role)
  }
  try {
    // The migration fails without modifying existing roles or schemas.
    await admin.query(sql)
    try {
      const reader = await login('filesure_reader')
      const publisher = await login('filesure_publisher')
      try {
        const get = () => serveFilings(new Request('http://localhost/api/filings'), () => readCurrent(reader))
        assert.equal((await get()).status, 503)
        const denied = { code: '42501' }
        await assert.rejects(reader.query("select filesure.publish(0, '{}')"), denied)
        for (const pool of [reader, publisher]) {
          await assert.rejects(pool.query('delete from filesure.revisions'), denied)
          await assert.rejects(pool.query("update filesure.revisions set source = '{}'"), denied)
          await assert.rejects(pool.query('insert into filesure.revisions default values'), denied)
          await assert.rejects(pool.query('select * from filesure.revisions'), denied)
        }
        await assert.rejects(publisher.query('select * from filesure.current_publication'), denied)
        const changed = (name: string) => Buffer.from(original.toString().replace('made up.', name))
        await assert.rejects(publisher.query('select filesure.publish(0, $1)', [changed('different').toString()]), { code: '23514' })
        assert.equal((await publish(publisher, original, 0)).revision, 1)
        const first = await get()
        assert.equal(first.headers.get('X-Filings-SHA256'), baselineHash)
        assert.equal((await readCurrent(reader, first.headers.get('ETag'))).source, null)
        assert.deepEqual(Buffer.from(await first.arrayBuffer()), original)
        assert.equal((await publish(publisher, original, 1)).revision, 1)
        await assert.rejects(publish(publisher, Buffer.from('{"company":"X","filings":[{}]}'), 1))
        await assert.rejects(publish(publisher, Buffer.from(original.toString().replace('Tarangini', 'Other')), 1), { code: '22023' })
        assert.equal((await readCurrent(reader)).revision, 1)
        const results = await Promise.allSettled([publish(publisher, changed('a'), 1), publish(publisher, changed('b'), 1)])
        assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
        assert.equal(results.find(r => r.status === 'rejected')?.reason.code, '40001')
        assert.equal((await get()).headers.get('X-Filings-Revision'), '2')
        assert.ok((await readCurrent(reader, first.headers.get('ETag'))).source)
        assert.equal((await publish(publisher, original, 2)).revision, 3)
        assert.deepEqual((await admin.query('select revision from filesure.revisions order by revision')).rows,
          [{ revision: 1 }, { revision: 2 }, { revision: 3 }])
        assert.deepEqual(Buffer.from(await (await get()).arrayBuffer()), original)
      } finally {
        await Promise.all([reader.end(), publisher.end()])
      }
    } finally {
      await admin.query('drop schema filesure cascade; drop role filesure_reader, filesure_publisher;')
    }
  } finally {
    await admin.end()
  }
}

verify().then(() => console.log('PostgreSQL permissions, baseline, invalid updates, concurrency and restoration passed.'))
  .catch(error => {
    console.error('Local PostgreSQL integration check failed.', error instanceof Error && 'code' in error ? error.code : '')
    process.exitCode = 1
  })
