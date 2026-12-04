import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { username } from 'better-auth/plugins';
import { client, db } from '@/database';
import { mailEnabled, sendAccountMail } from './mail';

function createAuth() {
  const verificationEnabled = mailEnabled();
  return betterAuth({
    database: mongodbAdapter(db, { client }),
    account: { accountLinking: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      requireEmailVerification: verificationEnabled,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 1800,
      sendResetPassword: async ({ user, url }) => {
        await sendAccountMail(user.email, 'Redefinir sua senha', url);
      },
    },
    emailVerification: {
      sendOnSignUp: verificationEnabled,
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      sendVerificationEmail: async ({ user, url }) => {
        await sendAccountMail(user.email, 'Confirme seu e-mail', url);
      },
    },
    plugins: [username()],
    user: {
      additionalFields: {
        adult: { type: 'boolean', required: true, input: true },
        consentVersion: { type: 'string', required: true, input: true },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async user => {
            if (user.adult !== true || user.consentVersion !== '2026-12-03') {
              throw new APIError('BAD_REQUEST', { message: 'Confirmação de idade e termos obrigatória' });
            }
            return { data: user };
          },
        },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

// The production build can run before the deployment environment supplies the secret.
export function getAuth() {
  return auth ??= createAuth();
}
