import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAccessToken, setActiveOrgHeader } from '@/services/api';

export interface Location {
  id: string;
  name: string;
  code: string;
  location_type: 'store' | 'warehouse';
  address?: string;
  is_active: boolean;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
}

export interface Membership {
  id: string;
  organization: string;
  organization_name: string;
  organization_slug: string;
  role_name: string;
  locations: Location[];
}

interface AppState {
  user: User | null;
  memberships: Membership[];
  activeOrgId: string | null;
  activeStore: Location | null;
  stores: Location[];
  theme: 'light' | 'dark' | 'system';
  setUser: (user: User | null) => void;
  setMemberships: (memberships: Membership[]) => void;
  setActiveOrgId: (orgId: string | null) => void;
  setActiveStore: (store: Location | null) => void;
  setStores: (stores: Location[]) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  initSession: (data: { user: User; memberships: Membership[]; token: string }) => void;
  logout: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
  user: null,
  memberships: [],
  activeOrgId: null,
  activeStore: null,
  stores: [],
  theme: 'light',

  setUser: (user) => set({ user }),
  setMemberships: (memberships) => set({ memberships }),
  setActiveOrgId: (orgId) => {
    setActiveOrgHeader(orgId);
    set({ activeOrgId: orgId });
  },
  setActiveStore: (store) => set({ activeStore: store }),
  setStores: (stores) => set({ stores }),
  setTheme: (theme) => set({ theme }),

  initSession: ({ user, memberships, token }) => {
    setAccessToken(token);
    const activeOrg = memberships[0]?.organization || null;
    setActiveOrgHeader(activeOrg);
    const availableStores = memberships[0]?.locations || [];
    const activeStore = availableStores[0] || null;

    set({
      user,
      memberships,
      activeOrgId: activeOrg,
      stores: availableStores,
      activeStore: activeStore,
    });
  },

  logout: () => {
    setAccessToken(null);
    setActiveOrgHeader(null);
    set({
      user: null,
      memberships: [],
      activeOrgId: null,
      activeStore: null,
      stores: [],
    });
  },
    }),
    {
      name: 'stocksphere-store',
      partialize: (state) => ({
        activeOrgId: state.activeOrgId,
        activeStore: state.activeStore,
        stores: state.stores,
        theme: state.theme,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.activeOrgId) {
          setActiveOrgHeader(state.activeOrgId);
        }
      },
    }
  )
);
