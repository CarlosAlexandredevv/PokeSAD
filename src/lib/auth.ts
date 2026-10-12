import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from './prisma';

const baseURL = process.env.BETTER_AUTH_URL?.replace(/\/$/, '');

export const auth = betterAuth({
  baseURL,
  trustedOrigins: [
    ...(baseURL ? [baseURL] : []),
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:3002',
  ],
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      redirectURI: baseURL ? `${baseURL}/api/auth/callback/google` : undefined,
    },
  },
  user: {
    additionalFields: {
      trainer: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
});
