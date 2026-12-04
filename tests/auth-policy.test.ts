import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allowedAuthRoute} from '../src/modules/auth/policy.ts';
test('email, password and session routes remain accessible',()=>{
 for(const route of ['sign-in/email','sign-up/email','change-password','sign-out','revoke-session','revoke-other-sessions'])assert.equal(allowedAuthRoute('POST','/api/auth/'+route),true);
 assert.equal(allowedAuthRoute('GET','/api/auth/get-session'),true);
});
test('external login, callbacks, username login and unknown routes are rejected',()=>{
 for(const route of ['sign-in/social','sign-in/username','link-social','callback/google','callback/discord','sign-in/email/','unknown'])for(const method of ['GET','POST'])assert.equal(allowedAuthRoute(method,'/api/auth/'+route),false);
 assert.equal(allowedAuthRoute('GET','/api/auth/sign-in/email'),false);
});
