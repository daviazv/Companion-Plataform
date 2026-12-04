export type BehaviorSettings={length:'adaptive'|'short'|'long';questions:'natural'|'few';tone:'natural'|'playful'|'calm'};
export const defaultBehavior:BehaviorSettings={length:'adaptive',questions:'natural',tone:'natural'};
export function behaviorContext(message:string,settings:BehaviorSettings=defaultBehavior){
 const length=settings.length==='short'?'Prefira mensagens curtas, sem sacrificar clareza.':settings.length==='long'?'Desenvolva respostas quando o assunto justificar, sem repetição.':message.trim().length<80?'Prefira uma resposta curta, se adequada ao assunto.':'Ajuste a extensão ao assunto, sem repetir informações.';
 const questions=settings.questions==='few'?'Evite terminar toda resposta com uma pergunta.':'Faça perguntas apenas quando naturais e pertinentes.';
 const tone=settings.tone==='playful'?'Use humor leve quando apropriado.':settings.tone==='calm'?'Prefira um tom tranquilo e respeitoso.':'Adapte o tom ao contexto.';
 return [length,questions,tone,'Não simule acontecimentos reais nem pressione o usuário a continuar conversando.'].join(' ');
}
