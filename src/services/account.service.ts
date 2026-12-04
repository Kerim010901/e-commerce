import type { Address, ShoppingList, User } from '@/types';
import { ApiError, request } from './http';
import { mockDb } from './mockDb';
import { mockHash, uid } from '@/utils/misc';

function findUser(users: User[], id: string): User {
  const u = users.find((x) => x.id === id);
  if (!u) throw new ApiError(404, 'errors.notFound');
  return u;
}

export const accountService = {
  updateProfile(userId: string, data: Pick<User, 'name' | 'email' | 'phone' | 'marketingOptIn'>): Promise<void> {
    return request('PUT', '/me', data, () =>
      mockDb.update((db) => {
        const email = data.email.trim().toLowerCase();
        if (db.users.some((u) => u.id !== userId && u.email.toLowerCase() === email)) throw new ApiError(409, 'errors.emailTaken');
        const u = findUser(db.users, userId);
        Object.assign(u, { ...data, email });
        const subscribed = db.subscribers.some((s) => s.email === email);
        if (data.marketingOptIn && !subscribed) db.subscribers.push({ email, createdAt: new Date().toISOString() });
        if (!data.marketingOptIn && subscribed) db.subscribers = db.subscribers.filter((s) => s.email !== email);
      }),
    );
  },

  changePassword(userId: string, current: string, next: string): Promise<void> {
    return request('POST', '/me/password', { current, next }, () =>
      mockDb.update((db) => {
        const u = findUser(db.users, userId);
        if (u.passwordHash !== mockHash(current)) throw new ApiError(400, 'errors.wrongPassword');
        u.passwordHash = mockHash(next);
      }),
    );
  },

  saveAddress(userId: string, address: Omit<Address, 'id'> & { id?: string }): Promise<Address> {
    return request(address.id ? 'PUT' : 'POST', address.id ? `/me/addresses/${address.id}` : '/me/addresses', address, () =>
      mockDb.update((db) => {
        const u = findUser(db.users, userId);
        const saved: Address = { ...address, id: address.id ?? uid('addr') };
        if (saved.isDefault || u.addresses.length === 0) {
          u.addresses.forEach((a) => (a.isDefault = false));
          saved.isDefault = true;
        }
        const idx = u.addresses.findIndex((a) => a.id === saved.id);
        if (idx >= 0) u.addresses[idx] = saved;
        else u.addresses.push(saved);
        return saved;
      }),
    );
  },

  deleteAddress(userId: string, addressId: string): Promise<void> {
    return request('DELETE', `/me/addresses/${addressId}`, undefined, () =>
      mockDb.update((db) => {
        const u = findUser(db.users, userId);
        const wasDefault = u.addresses.find((a) => a.id === addressId)?.isDefault;
        u.addresses = u.addresses.filter((a) => a.id !== addressId);
        if (wasDefault && u.addresses[0]) u.addresses[0].isDefault = true;
      }),
    );
  },

  setDefaultAddress(userId: string, addressId: string): Promise<void> {
    return request('POST', `/me/addresses/${addressId}/default`, undefined, () =>
      mockDb.update((db) => {
        findUser(db.users, userId).addresses.forEach((a) => (a.isDefault = a.id === addressId));
      }),
    );
  },

  saveList(list: Omit<ShoppingList, 'id' | 'createdAt'> & { id?: string }): Promise<ShoppingList> {
    return request(list.id ? 'PUT' : 'POST', list.id ? `/me/lists/${list.id}` : '/me/lists', list, () =>
      mockDb.update((db) => {
        if (list.id) {
          const existing = db.shoppingLists.find((l) => l.id === list.id && l.userId === list.userId);
          if (!existing) throw new ApiError(404, 'errors.notFound');
          Object.assign(existing, list);
          return existing;
        }
        const created: ShoppingList = { ...list, id: uid('sl'), createdAt: new Date().toISOString() };
        db.shoppingLists.push(created);
        return created;
      }),
    );
  },

  addToList(listId: string, userId: string, productId: string, quantity = 1): Promise<void> {
    return request('POST', `/me/lists/${listId}/items`, { productId, quantity }, () =>
      mockDb.update((db) => {
        const list = db.shoppingLists.find((l) => l.id === listId && l.userId === userId);
        if (!list) throw new ApiError(404, 'errors.notFound');
        const item = list.items.find((i) => i.productId === productId);
        if (item) item.quantity += quantity;
        else list.items.push({ productId, quantity });
      }),
    );
  },

  deleteList(listId: string, userId: string): Promise<void> {
    return request('DELETE', `/me/lists/${listId}`, undefined, () =>
      mockDb.update((db) => {
        db.shoppingLists = db.shoppingLists.filter((l) => !(l.id === listId && l.userId === userId));
      }),
    );
  },

  markNotificationRead(id: string): Promise<void> {
    return request('POST', `/notifications/${id}/read`, undefined, () =>
      mockDb.update((db) => {
        const n = db.notifications.find((x) => x.id === id);
        if (n) n.read = true;
      }),
    );
  },

  markAllRead(audience: string): Promise<void> {
    return request('POST', '/notifications/read-all', { audience }, () =>
      mockDb.update((db) => {
        db.notifications.forEach((n) => {
          if (n.audience === audience) n.read = true;
        });
      }),
    );
  },

  deleteNotification(id: string): Promise<void> {
    return request('DELETE', `/notifications/${id}`, undefined, () =>
      mockDb.update((db) => {
        db.notifications = db.notifications.filter((n) => n.id !== id);
      }),
    );
  },
};
