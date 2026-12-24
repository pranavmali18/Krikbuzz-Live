// Gemini transport with bounded concurrency and a shared cooldown after quota errors.
export function createAI({key, model='gemini-3.5-flash-lite', fetcher=fetch, clock=Date.now}={}) {
 let cooldown=0, active=0;
 async function generate(system,input){
  if(!key) throw new Error('GEMINI_API_KEY is missing');
  if(clock()<cooldown) throw new Error('Gemini quota cooldown active');
  if(active>=2) throw new Error('Gemini busy');
  active++;
  try {
   const response=await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:JSON.stringify(input)}]}],generationConfig:{temperature:0,maxOutputTokens:256}}),signal:AbortSignal.timeout(12000)});
   if(!response.ok){if(response.status===429){const retry=Number(response.headers.get('retry-after'));cooldown=clock()+Math.max(60000,Number.isFinite(retry)?retry*1000:0);}throw new Error(`Gemini HTTP ${response.status}`);}
   const data=await response.json();const text=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
   if(!text)throw new Error('Gemini returned no text');return text;
  }finally{active--;}
 }
 return {generate};
}
// Only allow the model to choose among fact-preserving commentary variants.
export function commentaryOptions(b){const n=b.batter;return b.wide?[`Wide delivery to ${n}.`,`An extra run from a wide to ${n}.`]:b.wicket?[`${n} is out!`,`A wicket falls as ${n} departs.`]:b.runs===0?[`Dot ball for ${n}.`,`${n} adds no runs.`]:[`${n} scores ${b.runs} ${b.runs===1?'run':'runs'}.`,`${b.runs} ${b.runs===1?'run':'runs'} added by ${n}.`];}
export async function commentary(ai,b){const options=commentaryOptions(b);const choice=await ai.generate('Choose the best cricket commentary line from the supplied options. Reply only with 1 or 2.',{ball:{batter:b.batter,runs:b.runs,wide:b.wide,wicket:b.wicket},options});if(!/^[12]$/.test(choice))throw new Error('Invalid commentary selection');return options[Number(choice)-1];}
