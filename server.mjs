import {generate,provider} from './ai.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const formats = {
  tutor:'Give a clear explanation with an example and a practice question. Use plain text.',
  cards:'Create five flashcards. Return a JSON object with a cards array. Each object has two strings: front must contain the actual full question ending in a question mark, back must contain its concise factual answer.',
  quiz:'Return JSON {"quiz":[{"question":"...","options":["...","...","..."],"answer":0}]} with five questions. Each question needs distinct options and exactly one correct answer. Options will be shuffled, so avoid references to their order or labels. answer is the zero-based correct option index.'
}
createServer(async (req,res)=>{
  try {
    if(req.url==='/' && req.method==='GET'){
      res.setHeader('Content-Type','text/html; charset=utf-8')
      return res.end(await readFile(new URL('./index.html',import.meta.url)))
    }
    if(req.url==='/quiz.js' && req.method==='GET'){
      res.setHeader('Content-Type','text/javascript; charset=utf-8')
      return res.end(await readFile(new URL('./quiz.js',import.meta.url)))
    }
    const choice=provider(process.env)
    if(req.url==='/provider' && req.method==='GET')
      return res.writeHead(200,{'Cache-Control':'no-store'}).end(choice)
    if(req.url!='/study'||req.method!='POST'||req.headers['content-type']!='application/json')
      return res.writeHead(404).end()
    const host=req.headers.host
    if(!['127.0.0.1:3752','localhost:3752'].includes(host)||
       req.headers.origin && req.headers.origin!=='http://'+host)return res.writeHead(403).end()
    let body=''
    for await(const chunk of req){
      body+=chunk
      if(body.length>32000)return res.writeHead(413).end()
    }
    const {mode,topic,connection}=JSON.parse(body)
    const env=connection==null?process.env:{
      AI_PROVIDER:connection.type,MODEL:connection.model,
      API_KEY:connection.key,API_URL:connection.url
    }
    if(provider(env)==='off')return res.writeHead(503).end()
    if(!Object.hasOwn(formats,mode)||typeof topic!='string'||!topic.trim())
      return res.writeHead(400).end()
    const result=await generate('You are an English-speaking study tutor. '+formats[mode],topic,mode!=='tutor',env)
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
  }catch{res.writeHead(502).end()}
}).listen(3752,'127.0.0.1',()=>console.log('http://127.0.0.1:3752'))
