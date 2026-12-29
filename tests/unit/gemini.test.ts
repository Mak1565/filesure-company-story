import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gemini } from '../../server/assistant/gemini'
import { serveAssistant } from '../../server/assistant/handler'
import { baselineHash } from '../../src/data/publication'

const source = readFileSync('filings.json','utf8')
const snapshot = { revision: 3, digest: baselineHash, publishedAt: '2026-12-28T18:00:00.000Z' }
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'

function part(name: string, args?: unknown, id?: string) {
  return { functionCall: { name, args, id } }
}
function reply(...parts: unknown[]) {
  return { candidates: [{ finishReason: 'STOP', content: { role: 'model', parts } }] }
}
function run(question = 'How did the company perform?') {
  return serveAssistant(new Request('https://test.example/api/assistant', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, snapshot }),
  }), {
    reserve: async () => true, read: async () => ({ ...snapshot, source }), provider: gemini('test-only'),
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('Gemini native tool calls', () => {
  it('preserves signatures and native IDs and only returns server-verified facts', async () => {
    const first = { ...part('metrics', {year:'latest'}, 'provider-1'), thoughtSignature:'signed-first' }
    const second = { ...part('quality', {code:'DQ-07'}), thoughtSignature:'signed-second' }
    const send = vi.fn()
      .mockResolvedValueOnce(Response.json(reply(first)))
      .mockResolvedValueOnce(Response.json(reply(second)))
      .mockResolvedValueOnce(Response.json(reply(part('explain', {order:[0,1]}))))
    vi.stubGlobal('fetch',send)
    const response = await run()
    expect(response.status).toBe(200)
    const result = await response.json()
    expect(result.snapshot).toEqual(snapshot)
    expect(result.facts[0].text).toContain('102.3 lakh')
    expect(result.facts[1].text).toContain('8.91 lakh')
    expect(result.facts[1].citations.map((item:{id:string})=>item.id)).toEqual(['S1204','S1239','S1266'])
    expect(JSON.stringify(result)).not.toMatch(/signed-|provider-1|test-only/)
    expect(send).toHaveBeenCalledTimes(3)
    const turns = send.mock.calls.map(([url, options]) => {
      expect(url).toBe(endpoint)
      expect(options.redirect).toBe('error')
      expect(options.headers['x-goog-api-key']).toBe('test-only')
      expect(options.body).not.toMatch(/test-only|S1266|Tarangini|Farah Khan/)
      return JSON.parse(options.body)
    })
    expect(turns[0].toolConfig.functionCallingConfig.allowedFunctionNames)
      .toEqual(['metrics','compare','events','quality','evidence','history','unavailable'])
    expect(turns[0].tools[0].functionDeclarations[0].parametersJsonSchema.required).toEqual(['year'])
    expect(turns[2].toolConfig.functionCallingConfig.allowedFunctionNames).toEqual(['explain','unavailable'])
    expect(turns[2].contents[1]).toEqual({ role:'model', parts:[first] })
    expect(turns[2].contents[2].parts[0].functionResponse).toMatchObject({
      id:'provider-1', name:'metrics', response:{output:[{id:0,statement:expect.stringContaining('9.1%')}]},
    })
    expect(turns[2].contents[3].parts).toEqual([second])
    expect(turns[2].contents[4].parts[0].functionResponse.id).toBeUndefined()
  })

  it('accepts omitted arguments for an empty tool and handles unsupported questions', async () => {
    const send = vi.fn().mockResolvedValueOnce(Response.json(reply(part('unavailable'))))
    vi.stubGlobal('fetch',send)
    expect((await run('What is the weather?')).status).toBe(422)
    expect(send).not.toHaveBeenCalled()
    expect((await run('Can you explain the earnings?')).status).toBe(422)
    expect(send).toHaveBeenCalledOnce()
  })

  it.each([
    reply({ text:'Made-up 90000 lakh' }),
    reply(part('history'),part('history')),
    reply(part('metrics',{year:'latest',key:'private'})),
    reply(part('publish',{revision:4})),
    {promptFeedback:{blockReason:'SAFETY'}},
    {candidates:[{finishReason:'MAX_TOKENS',content:{role:'model',parts:[part('history')]}}]},
  ])('rejects malformed, unsafe or parallel output %#',async response=>{
    const send=vi.fn().mockResolvedValueOnce(Response.json(response))
    vi.stubGlobal('fetch',send)
    const res=await run()
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({error:'unavailable'})
    expect(send).toHaveBeenCalledOnce()
  })

  it.each([401,403,429,503])('does not fall back or retry after HTTP %s mid-answer',async code=>{
    const send=vi.fn().mockResolvedValueOnce(Response.json(reply(part('history',{}))))
      .mockResolvedValueOnce(Response.json({error:'private provider details'}, {status:code}))
    vi.stubGlobal('fetch',send)
    const res=await run()
    expect(res.status).toBe(code===429?429:503)
    expect(await res.text()).not.toMatch(/private|test-only|profit/)
    expect(send.mock.calls.map(([url])=>url)).toEqual([endpoint,endpoint])
  })
})
