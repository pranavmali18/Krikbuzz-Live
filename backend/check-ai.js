import 'dotenv/config';
import {createAI} from './ai.js';
try {console.log('Gemini response:',await createAI({key:process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||undefined}).generate('Reply exactly OK.', 'Connectivity test'));}catch(e){console.error(e.message);process.exitCode=1;}
