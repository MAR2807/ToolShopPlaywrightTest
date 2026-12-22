import { requireEnv } from '../tests/support/env';

export const users = {
  admin: () => ({
    email: requireEnv('ADMIN_EMAIL'),
    password: requireEnv('ADMIN_PASSWORD'),
  }),
  customer1: () => ({
    email: requireEnv('CUSTOMER_EMAIL'),
    password: requireEnv('CUSTOMER_PASSWORD'),
  }),
  invalidCustomer1: () => ({
    email: requireEnv('INVALID_CUSTOMER_A_EMAIL'),
    password: requireEnv('INVALID_CUSTOMER_A_PASSWORD'),
  }),
  invalidCustomer2: () => ({
    email: requireEnv('INVALID_CUSTOMER_B_EMAIL'),
    password: requireEnv('INVALID_CUSTOMER_B_PASSWORD'),
  }),
  invalidCustomer3: () => ({
    email: '',
    password: '',
  }),
  malformedEmailUser: () => ({
    email: 'not-valid-email',
    password: 'password',
  }),
} as const;
