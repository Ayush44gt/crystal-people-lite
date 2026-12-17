// Public demo credentials. Shown on the login page by design (hardcoded demo
// users are part of the brief); the seed script creates these exact accounts.

export const DEMO_EMAIL_DOMAIN = 'crystalpeople.demo';
export const DEMO_PASSWORD = 'Crystal@2026';

export interface DemoAccount {
  login: string;
  name: string;
  role: 'manager' | 'employee';
  note: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { login: 'meera', name: 'Meera Iyer', role: 'manager', note: 'Head of Operations · team of 20' },
  { login: 'aarav', name: 'Aarav Sharma', role: 'employee', note: 'Consistent high performer' },
  { login: 'priya', name: 'Priya Nair', role: 'employee', note: 'Improving month on month' },
  { login: 'karan', name: 'Karan Malhotra', role: 'employee', note: 'Declining, needs support' },
  { login: 'sneha', name: 'Sneha Reddy', role: 'employee', note: 'Strong output, building teamwork' },
  { login: 'nikhil', name: 'Nikhil Bhat', role: 'employee', note: 'New joiner · one review so far' },
  { login: 'riya', name: 'Riya Chatterjee', role: 'employee', note: 'Joined this month · no reviews yet' },
];

export const demoEmail = (login: string) => `${login}@${DEMO_EMAIL_DOMAIN}`;
