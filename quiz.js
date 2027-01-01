const hasText=value=>typeof value==='string' && value.trim().length>0

function isQuiz(questions){
 return Array.isArray(questions) && questions.length>0 && questions.every(item=>{
  if(!hasText(item?.question) || !Array.isArray(item.options) || item.options.length<2)return false
  if(!item.options.every(value=>hasText(value)||Number.isFinite(value)))return false
  // Some providers return the zero-based answer index as a string.
  const index=typeof item.answer==='string' && /^\d+$/.test(item.answer) ? Number(item.answer) : item.answer
  return Number.isInteger(index) && index>=0 && index<item.options.length
 })
}

function createRound(questions,random=Math.random){
 return questions.map(({question,options,answer})=>{
  // Shuffle indices so the answer follows its option without editing the saved quiz.
  const order=options.map((_,i)=>i)
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   const swap=order[i]
   order[i]=order[j]
   order[j]=swap
  }
  return {question,options:order.map(i=>options[i]),answer:order.indexOf(Number(answer)),choice:null}
 })
}

function roundResult(round){
 const answered=round.filter(item=>item.choice!==null)
 const missed=answered.filter(item=>item.choice!==item.answer)
 return {answered:answered.length,correct:answered.length-missed.length,missed}
}

// Keep the browser script usable when opening index.html directly.
if(typeof module!=='undefined')module.exports={isQuiz,createRound,roundResult}
