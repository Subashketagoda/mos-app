import type { SalonState } from '../types/salon';

export function createSeedState(): SalonState {
  return {
    settings: {
      salonName: 'Mosphere',
      currencySymbol: 'Rs. ',
      openTime: '08:30',
      closeTime: '20:00',
      slotStepMinutes: 15,
      activeStaffDeskName: 'Front Desk',
    },
    staff: [],
    services: [],
    clients: [],
    appointments: [],
    requests: [],
    stock: [],
  };
}
