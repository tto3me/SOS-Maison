export type UserRole = 'client' | 'pro';
export type ProType = 'plumber' | 'electrician' | 'none';
export type OrderStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'paid' | 'cancelled';

export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  proType: ProType;
  location?: Location;
  rating?: number;
  reviewCount?: number;
  isOnline?: boolean;
}

export interface Order {
  id: string;
  clientId: string;
  clientName: string;
  proId?: string;
  proName?: string;
  status: OrderStatus;
  missionDescription: string;
  price: number;
  location: Location;
  isEnRoute?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  orderId: string;
  clientId: string;
  clientName: string;
  proId: string;
  rating: number;
  comment: string;
  proResponse?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}
