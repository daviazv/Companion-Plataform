import { headers } from 'next/headers';
import { getAuth } from './server';

export async function session() {
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}
