import test from 'node:test'
import assert from 'node:assert/strict'
import {createRound,isQuiz,roundResult} from './web/quiz.js'

const quiz=[
 {question:'2 + 2?',options:['3','4','5'],answer:1},
 {question:'3 − 3?',options:[0,1,2],answer:'0'},
 {question:'2 × 3?',options:['4','5','6'],answer:2}
]

test('accepts numeric answers and string indices from saved quizzes',()=>{
 assert.equal(isQuiz(quiz),true)
})

test('rejects questions without usable choices or a valid answer index',()=>{
 for(const invalid of [null,[],[null],{},'quiz'])assert.equal(isQuiz(invalid),false)
 for(const patch of [
  {question:' '},{options:['only']},{options:['a',' ']},{options:[{},'b']},
  {answer:-1},{answer:3},{answer:1.5},{answer:null},{answer:false},{answer:''},{answer:'length'}
 ])assert.equal(isQuiz([{...quiz[0],...patch}]),false)
})

test('shuffling keeps each correct answer attached and preserves the source',()=>{
 const original=structuredClone(quiz)
 const round=createRound(quiz,()=>0)
 assert.deepEqual(round[0].options,['4','5','3'])
 assert.deepEqual(round.map(q=>q.options[q.answer]),['4',0,'6'])
 assert.deepEqual(quiz,original)
})

test('review skips unanswered and correct questions, then resets the score for each retry',()=>{
 const round=createRound(quiz,()=>0)
 round[2].choice=0
 round[0].choice=round[0].answer
 assert.deepEqual(roundResult(round),{answered:2,correct:1,missed:[round[2]]})
 round[1].choice=0
 const retry=createRound(roundResult(round).missed,()=>0)
 assert.deepEqual(retry.map(q=>q.question),[quiz[1].question,quiz[2].question])
 assert.deepEqual(roundResult(retry),{answered:0,correct:0,missed:[]})
 assert.deepEqual(retry.map(q=>q.options[q.answer]),[0,'6'])
 for(const item of retry)item.choice=item.answer
 assert.deepEqual(roundResult(retry),{answered:2,correct:2,missed:[]})
 assert.equal(roundResult(round).correct,1)
})
