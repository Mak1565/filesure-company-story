import { z } from 'zod'
import { ProviderBusy, type Provider } from './agent.js'

// The project must remain unbilled. No alternative model, paid endpoint or retry.
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
const candidate = z.object({
  finishReason: z.literal('STOP'),
  content: z.object({
    role: z.literal('model'),
    parts: z.array(z.object({
      functionCall: z.object({
        name: z.string().min(1).max(64),
        id: z.string().max(256).optional(),
        args: z.record(z.string(), z.unknown()).default({}),
      }),
      thoughtSignature: z.string().max(32768).optional(),
    })).length(1),
  }),
})
const output = z.object({ candidates: z.array(candidate).length(1) })

// Translate the existing bounded tool loop to Gemini's native wire format.
// Retain provider IDs and signatures inside this request, never in browser state.
export function gemini(key: string): Provider {
  return async ({ messages, tools }, signal) => {
    const [system, ...history] = messages
    const contents = history.map((message, index) => {
      if (message.role === 'user') return { role: 'user', parts: [{ text: message.content }] }
      const call = (message.role === 'assistant' ? message : history[index - 1])?.tool_calls?.[0]
      if (!call) throw new Error('Missing tool history')
      const identity = { name: call.function.name, id: call.nativeId }
      if (message.role === 'assistant') {
        return { role: 'model', parts: [{
          functionCall: { ...identity, args: JSON.parse(call.function.arguments) },
          thoughtSignature: call.signature,
        }] }
      }
      if (message.role !== 'tool' || message.tool_call_id !== call.id || !message.content) {
        throw new Error('Mismatched function response')
      }
      return { role: 'user', parts: [{ functionResponse: {
        ...identity, response: { output: JSON.parse(message.content) },
      } }] }
    })
    const declarations = tools.map(({ function: f }) => ({
      name: f.name, description: f.description, parametersJsonSchema: f.parameters,
    }))
    const response = await fetch(endpoint, {
      method: 'POST', signal, redirect: 'error', cache: 'no-store',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        store: false, systemInstruction: { parts: [{ text: system?.content }] }, contents,
        tools: [{ functionDeclarations: declarations }],
        toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: declarations.map(f => f.name) } },
        generationConfig: { maxOutputTokens: 192, candidateCount: 1 },
      }),
    })
    if (response.status === 429) throw new ProviderBusy()
    if (!response.ok) throw new Error('Provider unavailable')
    const part = output.parse(await response.json()).candidates[0]!.content.parts[0]!
    const { name, args, id } = part.functionCall
    return { choices: [{ finish_reason: 'tool_calls', message: { tool_calls: [{
      id: 'step_' + history.length, type: 'function', nativeId: id, signature: part.thoughtSignature,
      function: { name, arguments: JSON.stringify(args) },
    }] } }] }
  }
}
