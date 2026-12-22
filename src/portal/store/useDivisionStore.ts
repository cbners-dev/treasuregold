import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DivisionKey } from '@/portal/store/useDataStore';

interface DivisionState {
  division: DivisionKey;
  setDivision: (division: DivisionKey) => void;
}

export const useDivisionStore = create<DivisionState>()(
  persist(
    (set) => ({
      division: 'NURSERY_PRIMARY',
      setDivision: (division) => set({ division }),
    }),
    { name: 'tga-portal-view-division' },
  ),
);
