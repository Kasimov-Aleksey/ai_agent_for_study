import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const formats = {
  tutor:'Give a clear explanation with an example and a practice question. Use plain text.',
  cards:'Create five flashcards. Return a JSON object with a cards array. Each object has two strings: front must contain the actual full question ending in a question mark, back must contain its concise factual answer.',
  quiz:'Return JSON {"quiz":[{"question":"...","options":["...","...","..."],"answer":0}]} with five questions. answer is the zero-based correct option index.'
}
createServer(async (req,res)=>{
  try {
    if(req.url==='/' && req.method==='GET'){
      res.setHeader('Content-Type','text/html; charset=utf-8')
      return res.end(await readFile(new URL('./index.html',import.meta.url)))
    }
    if(req.url!='/study'||req.method!='POST'||req.headers['content-type']!='application/json')
      return res.writeHead(404).end()
    let body=''
    for await(const chunk of req){
      body+=chunk
      if(body.length>32000)return res.writeHead(413).end()
    }
    const {mode,topic}=JSON.parse(body)
    if(!Object.hasOwn(formats,mode)||typeof topic!='string'||!topic.trim())
      return res.writeHead(400).end()
    const result=await fetch('http://127.0.0.1:11434/api/generate',{
      method:'POST',signal:AbortSignal.timeout(120000),
      body:JSON.stringify({model:process.env.MODEL||'qwen2.5:3b',stream:false,
        system:'You are an English-speaking study tutor. '+formats[mode],
        prompt:topic,format:mode==='tutor'?undefined:'json'})
    })
    if(!result.ok)throw Error()
    const {response}=await result.json()
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(mode==='tutor'?{tutor:response}:JSON.parse(response)))
  }catch{res.writeHead(502).end()}
}).listen(3752,'127.0.0.1',()=>console.log('http://127.0.0.1:3752'))
