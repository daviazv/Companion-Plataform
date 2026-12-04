import OpenAI from 'openai';
export function kafox(){if(!process.env.KAFOX_API_KEY)throw new Error('KAFOX_NOT_CONFIGURED');return new OpenAI({apiKey:process.env.KAFOX_API_KEY,baseURL:process.env.KAFOX_BASE_URL||'https://api.kafox.dev/v1',timeout:45000,maxRetries:0});}
