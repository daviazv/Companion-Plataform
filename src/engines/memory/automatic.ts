// Conservative, opt-in extraction of explicitly stated, non-sensitive hobbies.
// Never store arbitrary user text or infer attributes from the assistant's replies.
const hobbies = new Map([
 ['programacao','programação'],['jogos','jogos'],['videogames','videogames'],['leitura','leitura'],['desenho','desenho'],['fotografia','fotografia'],['musica','música'],['cinema','cinema'],['cozinhar','cozinhar'],['jardinagem','jardinagem'],['xadrez','xadrez'],['caminhada','caminhada'],['corrida','corrida'],['natacao','natação'],['artesanato','artesanato'],['manga','mangá'],['anime','anime']
]);
const normalize=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export function automaticMemory(message:string):string|null {
 if(message.length>100)return null;
 const match=normalize(message).match(/^eu gosto de ([a-z]+)[.!]?$/u);
 const hobby=match?hobbies.get(match[1]):undefined;
 return hobby?`O usuário gosta de ${hobby}.`:null;
}
export function memoryCandidate(message:string,explicitEnabled:boolean,automaticEnabled:boolean,explicit:(message:string)=>string|null):string|null {
 return (explicitEnabled?explicit(message):null)??(automaticEnabled?automaticMemory(message):null);
}
