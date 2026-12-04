import nodemailer from 'nodemailer';
import { smtpOptions } from './smtp-options.mjs';
export function mailEnabled(){return Boolean(process.env.SMTP_HOST&&process.env.SMTP_FROM&&process.env.SMTP_USER&&process.env.SMTP_PASSWORD);}
export async function sendAccountMail(to:string,subject:string,url:string){
 if(!mailEnabled())throw new Error('SMTP não configurado');
 const transport=nodemailer.createTransport(smtpOptions(process.env));
 await transport.sendMail({from:process.env.SMTP_FROM,to,subject,text:`${subject}\n\n${url}\n\nSe não solicitou esta ação, ignore esta mensagem.`});
}
