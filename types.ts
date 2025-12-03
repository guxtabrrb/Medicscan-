
export interface Medication {
  id: string;
  name: string;
  dosage: string; // e.g., "500mg"
  form?: string; // e.g., "Comprimido", "Xarope"
  posology: string; // e.g., "Take 1 pill every 8 hours"
  quantity: string;
  duration?: string; // e.g., "7 dias"
  doctorName?: string;
  doctorCRM?: string;
  prescriptionDate?: string;
  
  // New Alarm Fields
  intervalHours?: number; // Numeric interval (e.g., 8)
  nextDoseTime?: number; // Timestamp of next dose
  lastTakenTime?: number; // Timestamp of last dose
  status?: 'ok' | 'soon' | 'late'; // Computed status
  
  // New Stock/Progress Fields
  totalDoses?: number; // Numeric total quantity
  dosesTaken?: number; // Counter of taken doses

  notes?: string;
  addedAt: number;
}

export interface PrescriptionAnalysis {
  medications: Medication[];
  warnings: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

export interface PharmacyPrice {
  pharmacyName: string;
  price: string;
  priceValue: number; // for sorting
  distance?: string;
  distanceValue?: number; // Numeric distance in km for sorting
  hasDelivery: boolean;
  type: 'reference' | 'generic' | 'similar';
  url?: string;
  inStock: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface DrugInfo {
  name: string;
  description: string;
  simpleExplanation: string;
  technicalExplanation: string;
  sideEffects: string[];
  contraindications: string[];
  usage: string;
  specialPopulations: {
    elderly: string;
    pregnancy: string;
    children: string;
  };
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  SCANNER = 'SCANNER',
  MANUAL = 'MANUAL',
  LEAFLET = 'LEAFLET', // Bulário
  PRICES = 'PRICES',
  PROFILE = 'PROFILE',
  PREMIUM = 'PREMIUM',
  CHAT = 'CHAT' // Kept for internal routing if needed
}

export interface UserProfile {
  name: string;
  email: string;
  isPremium: boolean;
  history: Medication[]; // Scanned history
  activeMeds: Medication[]; // Currently taking
  preferences: {
    notifications: boolean;
    useLocation: boolean;
  };
}
