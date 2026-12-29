import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Client } from 'pg'
import { databasePool, readCurrent } from '../../server/database.js'
import { publish } from '../../server/publish.js'
import { serveFilings } from '../../server/filings.js'
import { baselineHash } from '../../src/data/publication.js'
import assistant from '../../api/assistant.js'

// Run only in this disposable test process. Replace fetch before setting any
// configuration, so the real HTTP adapter can never send a provider request.
async function verifyAssistant(readerUrl: string, meterUrl: string, publishedAt: string) {
  const saved = globalThis.fetch
  let calls = 0
  globalThis.fetch = async (target, init) => {
    assert.equal(String(target), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent')
    assert.equal((init?.headers as Record<string, string>)['x-goog-api-key'], 'local-test-only')
    const first = calls++ === 0
    return Response.json({ candidates: [{ finishReason:'STOP', content:{role:'model',parts:[{
      functionCall:{ name:first?'metrics':'explain', args:first?{year:'latest'}:{order:[0]} },
    }]}}] })
  }
  try {
    Object.assign(process.env, {
      VERCEL:'1', VERCEL_ENV:'preview', FILESURE_AI_ENABLED:'true', FILESURE_AI_DAILY_LIMIT:'2',
      FILESURE_READER_URL:readerUrl, FILESURE_METER_URL:meterUrl, GEMINI_API_KEY:'local-test-only',
      FILESURE_GEMINI_UNBILLED:'true',
    })
    const send = () => assistant.fetch(new Request('https://example.test/api/assistant', {
      method:'POST', headers:{'Content-Type':'application/json', 'x-vercel-forwarded-for':'192.0.2.1','x-vercel-ip-country':'IN'},
      body:JSON.stringify({question:'Latest profit?',access:{age:'adult',purpose:'assessment',country:'IN',privacy:true},
        snapshot:{revision:3,digest:baselineHash,publishedAt}}),
    }))
    const result = await send()
    assert.equal(result.status, 200)
    const body = await result.text()
    assert.match(body, /102.3 lakh/)
    assert.match(body, /S1266/)
    assert.equal((await send()).status, 429)
    assert.equal(calls, 2)
    console.log('Local assistant API, real database, mock provider and quota passed.')
  } finally {
    globalThis.fetch = saved
  }
}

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
  const login = async (role: 'filesure_reader' | 'filesure_publisher' | 'filesure_meter') => {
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
      const readerUrl = url.href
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
        await admin.query(await readFile('supabase/optional/assistant-quota.sql', 'utf8'))
        try {
          const meter = await login('filesure_meter')
          const other = databasePool(url.href, 'filesure_meter')
          try {
            const statement = 'select filesure_usage.reserve($1, $2) as granted'
            const key = 'a'.repeat(64)
            for (const pool of [reader, publisher]) {
              await assert.rejects(pool.query(statement, [key, 5]), denied)
            }
            await assert.rejects(meter.query('select * from filesure.current_publication'), denied)
            await assert.rejects(meter.query("select filesure.publish(3, '{}')"), denied)
            await assert.rejects(meter.query('update filesure_usage.counter set used=0'), denied)
            await assert.rejects(meter.query('select * from filesure_usage.counter'), denied)
            async function reserve(index: number, client = key, limit = 5) {
              const pool = index % 2 ? meter : other
              return (await pool.query(statement, [client, limit])).rows[0].granted
            }
            assert.equal(await reserve(0, key, 51), false)
            assert.equal(await reserve(0, key, 21), false)
            assert.equal(await reserve(0, 'invalid'), false)
            // Avoid spanning a real fixed-window boundary during the parallel burst.
            if (new Date().getUTCSeconds() >= 58) await new Promise(resolve => setTimeout(resolve, 2100))
            const burst = await Promise.all(Array.from({ length: 10 }, (_, i) => reserve(i)))
            assert.equal(burst.filter(Boolean).length, 3)
            await admin.query("update filesure_usage.counter set minute=minute-interval '1 minute'")
            assert.equal(await reserve(0), true)
            const global = await Promise.all(['b','c','d'].map((s, i) => reserve(i, s.repeat(64))))
            assert.equal(global.filter(Boolean).length, 1)
            await admin.query("update filesure_usage.counter set day=day-1, minute=minute-interval '1 day'")
            assert.equal(await reserve(0), true)
            const restored = await readCurrent(reader)
            assert.equal(restored?.revision, 3)
            await verifyAssistant(readerUrl, url.href, restored.publishedAt)
            await admin.query("update filesure_usage.counter set day=day-1, minute=minute-interval '1 day'")
            const attempts = await Promise.all(Array.from({ length: 25 }, (_, i) => reserve(i, i.toString(16).padStart(64,'0'), 20)))
            assert.equal(attempts.filter(Boolean).length, 20)
            console.log('Isolated quota permissions, simultaneous limits and window resets passed.')
          } finally {
            await Promise.all([meter.end(), other.end()])
          }
        } finally {
          await admin.query('drop schema filesure_usage cascade; drop role filesure_meter;')
        }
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
