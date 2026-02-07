export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN'
}

export enum SubscriptionPlan {
  FREE = 'FREE',
  PRO = 'PRO',
  BUSINESS = 'BUSINESS'
}

export type ImageSize = '1K' | '2K' | '4K';

// Fix: Added missing ImageModel type definition
export type ImageModel = 'gemini-3-pro-image-preview' | 'gemini-2.5-flash-image';

// Fix: Added missing IMAGE_MODEL_OPTIONS constant
export const IMAGE_MODEL_OPTIONS: { id: ImageModel; name: string }[] = [
  { id: 'gemini-2.5-flash-image', name: 'Gemini Flash Image' },
  { id: 'gemini-3-pro-image-preview', name: 'Gemini Pro Image (Premium)' },
];

// Fix: Added missing GeneratedImage interface
export interface GeneratedImage {
  letter: string;
  image: string;
}

// Fix: Added missing HistoryItem interface
export interface HistoryItem {
  id: string;
  textPrompt: string;
  stylePrompt: string;
  imagesData: GeneratedImage[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  plan: SubscriptionPlan;
  credits: number;
  avatarUrl?: string;
  // Identity Anchor Fields - Blueprint Step 1
  identityLocked: boolean;
  masterFaceUrl?: string;
  referencePhotoUrl?: string;
  isolatedPhotoUrl?: string; // New field for background-removed image
}

export enum TwinStatus {
  DRAFT = 'DRAFT',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface Background {
  id: string;
  name: string;
  url: string;
  category: 'Studio' | 'Office' | 'Nature' | 'Abstract' | 'Festival';
}

export interface TwinJob {
  id: string;
  userId: string;
  name: string;
  status: TwinStatus;
  createdAt: string;
  completedAt?: string;
  sourceImageUrl: string;
  backgroundId?: string;
  script?: string;
  audioUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
}

export interface PricingTier {
  id: SubscriptionPlan;
  name: string;
  price: number;
  credits: number;
  features: string[];
}
