import { User, UserRole, SubscriptionPlan, TwinJob, TwinStatus, Background } from '../types';

// Initial Mock Data with Identity fields
export const MOCK_USER: User = {
  id: 'u_123',
  email: 'demo@aitwin.app',
  name: 'Alex Creator',
  role: UserRole.USER,
  plan: SubscriptionPlan.PRO,
  credits: 450,
  avatarUrl: 'https://picsum.photos/100/100',
  identityLocked: false,
  masterFaceUrl: undefined,
  referencePhotoUrl: undefined
};

// Internal mutable state for simulation
let sessionUser: User = { ...MOCK_USER };

export const BACKGROUNDS: Background[] = [
  { 
    id: 'bg_executive', 
    name: 'The Executive', 
    category: 'Studio', 
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=960&h=1440' 
  },
  { 
    id: 'bg_creator', 
    name: 'The Creator', 
    category: 'Office', 
    url: 'https://images.unsplash.com/photo-1598425237654-4fc758e50a93?auto=format&fit=crop&q=80&w=960&h=1440' 
  },
  { 
    id: 'bg_podcast', 
    name: 'The Podcast', 
    category: 'Studio', 
    url: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&q=80&w=960&h=1440' 
  },
];

export const PRICING_PLANS = [
  {
    id: SubscriptionPlan.FREE,
    name: 'Starter',
    price: 0,
    credits: 1,
    features: ['1 Video/mo', 'Standard Quality', 'Watermarked']
  },
  {
    id: SubscriptionPlan.PRO,
    name: 'Creator',
    price: 29,
    credits: 30,
    features: ['30 Videos/mo', 'HD 1080p', 'No Watermark', 'Commercial Rights']
  },
  {
    id: SubscriptionPlan.BUSINESS,
    name: 'Agency',
    price: 99,
    credits: 150,
    features: ['150 Videos/mo', '4K Ultra HD', 'Priority Processing', 'API Access']
  }
];

let jobs: TwinJob[] = [
  {
    id: 'job_1',
    userId: 'u_123',
    name: 'Welcome Series Ep.1',
    status: TwinStatus.COMPLETED,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    completedAt: new Date(Date.now() - 86000000).toISOString(),
    sourceImageUrl: 'https://picsum.photos/id/64/400/400',
    durationSeconds: 15,
    thumbnailUrl: 'https://picsum.photos/id/64/300/500',
    videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'
  }
];

// Mock API Methods
export const getCurrentUser = async (): Promise<User> => {
    return new Promise(resolve => setTimeout(() => resolve({ ...sessionUser }), 300));
};

/**
 * Identity Anchor Persistence Logic
 * Locks the user's face identity and saves master URLs.
 */
export const updateUserIdentity = async (userId: string, originalUrl: string, generatedUrl: string): Promise<User> => {
    if (sessionUser.id !== userId) {
        throw new Error("Unauthorized identity update");
    }

    sessionUser = {
        ...sessionUser,
        identityLocked: true,
        referencePhotoUrl: originalUrl,
        masterFaceUrl: generatedUrl
    };

    console.debug('Identity Anchor Locked:', sessionUser);
    return new Promise(resolve => setTimeout(() => resolve({ ...sessionUser }), 800));
};

export const getJobs = async (): Promise<TwinJob[]> => {
  return new Promise(resolve => setTimeout(() => resolve([...jobs]), 500));
};

export const createJob = async (job: Partial<TwinJob>): Promise<TwinJob> => {
  const newJob: TwinJob = {
    id: `job_${Date.now()}`,
    userId: sessionUser.id,
    name: job.name || 'Untitled Twin',
    status: TwinStatus.PROCESSING,
    createdAt: new Date().toISOString(),
    sourceImageUrl: job.sourceImageUrl || '',
    backgroundId: job.backgroundId,
    script: job.script,
    ...job,
  };
  jobs = [newJob, ...jobs];
  return new Promise(resolve => setTimeout(() => resolve(newJob), 800));
};

export const updateJobStatus = (id: string, status: TwinStatus, videoUrl?: string) => {
  jobs = jobs.map(j => j.id === id ? { ...j, status, videoUrl, completedAt: new Date().toISOString() } : j);
};