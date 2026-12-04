import type { PublicUser, User } from '@/types';
import { ApiError, request, setToken } from './http';
import { mockDb } from './mockDb';
import { pushNotification } from './notify';
import { mockHash, uid } from '@/utils/misc';
import { normalizePhone } from '@/utils/validation';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export const toPublic = ({ passwordHash: _ignored, ...rest }: User): PublicUser => rest;

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  marketingOptIn: boolean;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthResult> {
    const result = await request<AuthResult>('POST', '/auth/login', { email, password }, () => {
      const user = mockDb.get().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || user.passwordHash !== mockHash(password)) throw new ApiError(401, 'errors.invalidCredentials');
      if (user.status === 'blocked') throw new ApiError(403, 'errors.blocked');
      return { user: toPublic(user), token: `mock.${user.id}` };
    });
    setToken(result.token);
    return result;
  },

  async register(input: RegisterInput): Promise<AuthResult> {
    const result = await request<AuthResult>('POST', '/auth/register', input, () =>
      mockDb.update((db) => {
        const email = input.email.trim().toLowerCase();
        if (db.users.some((u) => u.email.toLowerCase() === email)) throw new ApiError(409, 'errors.emailTaken');
        const phone = normalizePhone(input.phone);
        const user: User = {
          id: uid('u'),
          role: 'customer',
          name: input.name.trim(),
          email,
          phone: phone ? `+993 ${phone.slice(0, 2)} ${phone.slice(2, 4)}-${phone.slice(4, 6)}-${phone.slice(6)}` : input.phone,
          passwordHash: mockHash(input.password),
          createdAt: new Date().toISOString(),
          status: 'active',
          addresses: [],
          loyaltyPoints: db.settings.loyalty.welcomeBonus,
          marketingOptIn: input.marketingOptIn,
        };
        db.users.push(user);
        db.pointsLedger.unshift({ id: uid('pl'), userId: user.id, delta: db.settings.loyalty.welcomeBonus, reason: 'welcome', at: user.createdAt });
        pushNotification(db, { audience: user.id, type: 'promo', key: 'notifications.welcome', params: { points: db.settings.loyalty.welcomeBonus }, link: '/account/loyalty' });
        if (input.marketingOptIn && !db.subscribers.some((s) => s.email === email)) db.subscribers.push({ email, createdAt: user.createdAt });
        return { user: toPublic(user), token: `mock.${user.id}` };
      }),
    );
    setToken(result.token);
    return result;
  },

  /** Resolves the current session token to a user id (mock tokens are `mock.<userId>`). */
  sessionUserId(token: string | null): string | null {
    if (!token) return null;
    return token.startsWith('mock.') ? token.slice(5) : null;
  },

  logout(): void {
    setToken(null);
  },
};
