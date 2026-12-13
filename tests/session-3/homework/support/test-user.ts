import { randomUUID } from 'node:crypto';

export type TestUser = {
  firstName: string;
  lastName: string;
  dob: string;
  country: string;
  postalCode: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  password: string;
};

// A new user on every call. The email is unique so parallel tests never share an account.
// The password meets every registration rule: 8+ chars, upper + lower case, a digit, a symbol.
export function createTestUser(): TestUser {
  const id = randomUUID().replace(/-/g, '').slice(0, 12);
  return {
    firstName: 'Quinn',
    lastName: `Tester${id.slice(0, 4)}`,
    dob: '1990-05-17',
    country: 'VN',
    postalCode: '700000',
    houseNumber: '42',
    street: 'Nguyen Hue',
    city: 'Ho Chi Minh City',
    state: 'HCM',
    phone: '0901234567',
    email: `qa-${id}@example.com`,
    password: 'Welcome#2024xQ',
  };
}
