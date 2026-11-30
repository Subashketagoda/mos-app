export type AppointmentStatus =
  | 'confirmed'
  | 'checked_in'
  | 'in_chair'
  | 'completed'
  | 'no_show'
  | 'cancelled';

export type BookingSource = 'phone' | 'walk_in' | 'whatsapp' | 'instagram' | 'repeat';

export type UserRole = 'admin' | 'staff';

export interface UserRoleEntry {
  email: string;
  role: UserRole;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  specialty: string;
  color: string; // Hex accent for avatar/column pill
  shiftStart: string; // "09:00"
  shiftEnd: string; // "18:30"
  active: boolean;
  pin?: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: 'Hair' | 'Color & Treatment' | 'Beard & Grooming' | 'Skin & Nails' | 'Bridal';
  durationMinutes: number;
  price: number;
  active: boolean;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  preferredStaffId?: string;
  notes: string; // Formula, allergies, preferences
  vip: boolean;
  createdAt: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  staffId: string;
  serviceIds: string[];
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  durationMinutes: number;
  price: number;
  status: AppointmentStatus;
  source: BookingSource;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SalonSettings {
  salonName: string;
  currencySymbol: string;
  openTime: string; // "08:30"
  closeTime: string; // "20:00"
  slotStepMinutes: number; // 15
  activeStaffDeskName: string;
}

export interface SalonState {
  settings: SalonSettings;
  staff: StaffMember[];
  services: ServiceItem[];
  clients: Client[];
  appointments: Appointment[];
}
