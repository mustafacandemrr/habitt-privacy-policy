import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type Category = {
  id: string;
  name: string;
  icon: IconName;
  color: string;
};

export type Question = {
  id: string;
  label: string;
  options: string[];
};

export type Service = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  avgPrice: [number, number];
  providerCount: number;
  questions: Question[];
};

export type Review = {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  serviceName: string;
};

export type Provider = {
  id: string;
  name: string;
  title: string;
  city: string;
  rating: number;
  completedJobs: number;
  memberSince: string;
  about: string;
  serviceIds: string[];
  verified: boolean;
  responseTime: string;
  reviews: Review[];
};

export type RequestStatus = 'open' | 'hired' | 'completed' | 'cancelled';

export type ServiceRequest = {
  id: string;
  serviceId: string;
  customerName: string;
  answers: Record<string, string>;
  note: string;
  city: string;
  district: string;
  date: string;
  createdAt: string;
  status: RequestStatus;
  hiredQuoteId?: string;
};

export type Quote = {
  id: string;
  requestId: string;
  providerId: string;
  price: number;
  message: string;
  createdAt: string;
};

export type Message = {
  id: string;
  fromMe: boolean;
  text: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  providerId: string;
  requestId: string;
  messages: Message[];
};

export type Role = 'customer' | 'provider';
