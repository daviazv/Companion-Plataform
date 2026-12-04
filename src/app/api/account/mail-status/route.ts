import {mailEnabled} from '@/modules/auth/mail';
export function GET(){return Response.json({enabled:mailEnabled()},{headers:{'Cache-Control':'no-store'}});}
