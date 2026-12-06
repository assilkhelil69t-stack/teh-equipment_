import { Product } from './data/products';

export interface CustomElement {
  id: string;
  name: string;
  description: string;
  price: string;
  isPurchasable: boolean;
  specs: { [key: string]: string };
}

export interface CustomTab {
  id: string;
  title: string;
  description: string;
  elements: CustomElement[];
}

export interface SupportTicket {
  id: string;
  person: string;
  email: string;
  product: string;
  priority: string;
  description: string;
  status: string;
  notes?: string;
  submittedAt: string;
}

export interface CheckoutItem {
  id: string;
  name: string;
  code?: string;
  price: string;
  type: 'catalog' | 'custom-element';
}

export interface AppUser {
  email: string;
  name: string;
  role: 'member' | 'admin';
}
