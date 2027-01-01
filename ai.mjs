export function provider(env){
 if(env.AI_PROVIDER==='ollama')return 'ollama'
 if(env.AI_PROVIDER==='api' && env.API_KEY && env.MODEL && env.API_URL?.startsWith('https://'))return 'api'
 return 'off'
}

export async function generate(system,topic,json,env=process.env,request=fetch){
 const choice=provider(env)
 if(choice==='off')throw Error('AI disabled')
 const api=choice==='api'
 const headers={'Content-Type':'application/json'}
 if(api)headers.Authorization='Bearer '+env.API_KEY
 const body=api?{
   model:env.MODEL,messages:[{role:'system',content:system},{role:'user',content:topic}],
   response_format:json?{type:'json_object'}:undefined
 }:{
   model:env.MODEL||'qwen2.5:3b',stream:false,system,prompt:topic,format:json?'json':undefined
 }
 const result=await request(api?env.API_URL:'http://127.0.0.1:11434/api/generate',{
   method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(120000)
 })
 if(!result.ok)throw Error('Generation failed')
 const data=await result.json()
 const text=api?data.choices[0].message.content:data.response
 return json?JSON.parse(text):{tutor:text}
}
