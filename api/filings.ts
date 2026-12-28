import { databasePool, readCurrent } from '../server/database.js'
import { serveFilings } from '../server/filings.js'

let pool: ReturnType<typeof databasePool> | undefined

export default {
  fetch(request: Request) {
    return serveFilings(request, tag => {
      pool ??= databasePool(process.env.FILESURE_READER_URL, 'filesure_reader')
      return readCurrent(pool, tag)
    })
  },
}
