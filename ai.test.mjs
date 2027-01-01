import test from 'node:test'
import assert from 'node:assert/strict'
import {generate} from './ai.mjs'

test('disabled by default',async()=>{
 await assert.rejects(generate('','','',{},()=>assert.fail()),/disabled/)
})
test('Ollama plain text',async()=>{
 const result=await generate('teach','math',false,{AI_PROVIDER:'ollama'},async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/generate')
  assert.equal(JSON.parse(opts.body).prompt,'math')
  return Response.json({response:'answer'})
 })
 assert.equal(result.tutor,'answer')
})
test('API structured response',async()=>{
 const env={AI_PROVIDER:'api',API_URL:'https://example.invalid/chat/completions',API_KEY:'dummy',MODEL:'test'}
 const result=await generate('teach','math',true,env,async(url,opts)=>{
  assert.equal(url,env.API_URL)
  assert.equal(opts.headers.Authorization,'Bearer dummy')
  return Response.json({choices:[{message:{content:'{"quiz":[]}'}}]})
 })
 assert.deepEqual(result,{quiz:[]})
})
