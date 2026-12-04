import type { ContactMessage, Coupon, StaffRole, StoreSettings, Supplier, User } from '@/types';
import { ApiError, request } from './http';
import { mockDb } from './mockDb';
import { mockHash, uid } from '@/utils/misc';

export interface StaffInput {
  id?: string;
  name: string;
  email: string;
  phone: string;
  staffRoleId: string;
  password?: string;
  status: User['status'];
}

export const adminService = {
  saveSupplier(input: Omit<Supplier, 'id'> & { id?: string }): Promise<Supplier> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/suppliers/${input.id}` : '/suppliers', input, () =>
      mockDb.update((db) => {
        if (input.id) {
          const s = db.suppliers.find((x) => x.id === input.id);
          if (!s) throw new ApiError(404, 'errors.notFound');
          Object.assign(s, input);
          return s;
        }
        const created: Supplier = { ...input, id: uid('sup') };
        db.suppliers.push(created);
        return created;
      }),
    );
  },

  deleteSupplier(id: string): Promise<void> {
    return request('DELETE', `/suppliers/${id}`, undefined, () =>
      mockDb.update((db) => {
        db.suppliers = db.suppliers.filter((s) => s.id !== id);
        db.products.forEach((p) => {
          if (p.supplierId === id) p.supplierId = undefined;
        });
      }),
    );
  },

  saveCoupon(input: Omit<Coupon, 'id' | 'usedCount'> & { id?: string }): Promise<Coupon> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/coupons/${input.id}` : '/coupons', input, () =>
      mockDb.update((db) => {
        const code = input.code.trim().toUpperCase();
        if (db.coupons.some((c) => c.code === code && c.id !== input.id)) throw new ApiError(409, 'errors.couponExists');
        if (input.id) {
          const c = db.coupons.find((x) => x.id === input.id);
          if (!c) throw new ApiError(404, 'errors.notFound');
          Object.assign(c, input, { code });
          return c;
        }
        const created: Coupon = { ...input, code, id: uid('cp'), usedCount: 0 };
        db.coupons.unshift(created);
        return created;
      }),
    );
  },

  deleteCoupon(id: string): Promise<void> {
    return request('DELETE', `/coupons/${id}`, undefined, () =>
      mockDb.update((db) => {
        db.coupons = db.coupons.filter((c) => c.id !== id);
      }),
    );
  },

  saveStaff(input: StaffInput): Promise<void> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/staff/${input.id}` : '/staff', input, () =>
      mockDb.update((db) => {
        const email = input.email.trim().toLowerCase();
        if (db.users.some((u) => u.email.toLowerCase() === email && u.id !== input.id)) throw new ApiError(409, 'errors.emailTaken');
        const role: User['role'] = input.staffRoleId === 'role-admin' ? 'admin' : 'staff';
        if (input.id) {
          const u = db.users.find((x) => x.id === input.id);
          if (!u) throw new ApiError(404, 'errors.notFound');
          const remainingAdmins = db.users.filter((x) => x.role === 'admin' && x.status === 'active' && x.id !== u.id);
          if (u.role === 'admin' && (role !== 'admin' || input.status === 'blocked') && remainingAdmins.length === 0) {
            throw new ApiError(409, 'errors.lastAdmin');
          }
          Object.assign(u, { name: input.name, email, phone: input.phone, staffRoleId: input.staffRoleId, role, status: input.status });
          if (input.password) u.passwordHash = mockHash(input.password);
          return;
        }
        db.users.push({
          id: uid('u'), role, staffRoleId: input.staffRoleId, name: input.name, email, phone: input.phone,
          passwordHash: mockHash(input.password ?? ''), createdAt: new Date().toISOString(), status: input.status,
          addresses: [], loyaltyPoints: 0, marketingOptIn: false,
        });
      }),
    );
  },

  deleteStaff(id: string, actorId: string): Promise<void> {
    return request('DELETE', `/staff/${id}`, undefined, () =>
      mockDb.update((db) => {
        if (id === actorId) throw new ApiError(409, 'errors.deleteSelf');
        const u = db.users.find((x) => x.id === id);
        if (u?.role === 'admin' && db.users.filter((x) => x.role === 'admin').length <= 1) throw new ApiError(409, 'errors.lastAdmin');
        db.users = db.users.filter((x) => x.id !== id);
      }),
    );
  },

  saveRole(input: Omit<StaffRole, 'id'> & { id?: string }): Promise<void> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/roles/${input.id}` : '/roles', input, () =>
      mockDb.update((db) => {
        if (input.id) {
          const r = db.staffRoles.find((x) => x.id === input.id);
          if (!r) throw new ApiError(404, 'errors.notFound');
          if (r.system) throw new ApiError(409, 'errors.systemRole');
          Object.assign(r, input);
          return;
        }
        db.staffRoles.push({ ...input, id: uid('role') });
      }),
    );
  },

  deleteRole(id: string): Promise<void> {
    return request('DELETE', `/roles/${id}`, undefined, () =>
      mockDb.update((db) => {
        const r = db.staffRoles.find((x) => x.id === id);
        if (r?.system) throw new ApiError(409, 'errors.systemRole');
        if (db.users.some((u) => u.staffRoleId === id)) throw new ApiError(409, 'errors.roleInUse');
        db.staffRoles = db.staffRoles.filter((x) => x.id !== id);
      }),
    );
  },

  setCustomerStatus(userId: string, status: User['status']): Promise<void> {
    return request('PATCH', `/customers/${userId}`, { status }, () =>
      mockDb.update((db) => {
        const u = db.users.find((x) => x.id === userId);
        if (!u) throw new ApiError(404, 'errors.notFound');
        u.status = status;
      }),
    );
  },

  setMessageStatus(id: string, status: ContactMessage['status']): Promise<void> {
    return request('PATCH', `/messages/${id}`, { status }, () =>
      mockDb.update((db) => {
        const m = db.messages.find((x) => x.id === id);
        if (m) m.status = status;
      }),
    );
  },

  saveSettings(settings: StoreSettings): Promise<void> {
    return request('PUT', '/settings', settings, () =>
      mockDb.update((db) => {
        db.settings = settings;
      }),
    );
  },

  resetStoreData(): Promise<void> {
    return request('POST', '/maintenance/reset', undefined, () => mockDb.reset());
  },
};

export const contentService = {
  subscribe(email: string): Promise<'subscribed' | 'exists'> {
    return request('POST', '/newsletter', { email }, () =>
      mockDb.update((db) => {
        const e = email.trim().toLowerCase();
        if (db.subscribers.some((s) => s.email === e)) return 'exists' as const;
        db.subscribers.push({ email: e, createdAt: new Date().toISOString() });
        return 'subscribed' as const;
      }),
    );
  },

  sendMessage(input: Omit<ContactMessage, 'id' | 'createdAt' | 'status'>): Promise<void> {
    return request('POST', '/contact', input, () =>
      mockDb.update((db) => {
        const msg: ContactMessage = { ...input, id: uid('msg'), createdAt: new Date().toISOString(), status: 'new' };
        db.messages.unshift(msg);
        db.notifications.unshift({ id: uid('n'), audience: 'admin', type: 'system', key: 'notifications.newMessage', params: { name: input.name }, link: '/admin/customers?tab=messages', createdAt: msg.createdAt, read: false });
      }),
    );
  },
};
