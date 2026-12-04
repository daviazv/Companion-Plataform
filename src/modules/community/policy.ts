export function canView(visibility:string,author:string,viewer:string|null,byLink:boolean){return author===viewer||visibility==='public'||(byLink&&visibility==='unlisted');}
