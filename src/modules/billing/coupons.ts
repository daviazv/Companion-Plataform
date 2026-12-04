export function normalizeCoupon(value:string){const code=value.trim().toUpperCase();if(!/^[A-Z0-9_-]{3,32}$/.test(code))throw Error('Cupom inválido');return code;}
export function discountedPrice(cents:number,percent:number){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<1||percent>90)throw Error('Desconto inválido');return Math.max(1,Math.ceil(cents*(100-percent)/100));}
export function couponAvailable(c:{enabled:boolean;expires_at:Date;max_uses:number;allocated:number},now:Date){return c.enabled===true&&c.expires_at>now&&c.allocated<c.max_uses;}
