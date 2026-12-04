import { z } from 'zod';
export const profileSchema=z.object({name:z.string().trim().min(2).max(60),age:z.number().int().min(18).max(120),description:z.string().trim().min(3).max(1500),traits:z.string().max(500),style:z.string().max(500),interests:z.string().max(500)});
export type Profile=z.infer<typeof profileSchema>;
