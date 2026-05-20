export type VideoType = 'file' | 'link';

export interface VideoItem {
  id: string;
  profileId?: string; // Links this video to a specific profile ID
  title: string;
  description: string;
  category: string;
  type: VideoType;
  source: string; // Dynamic Object URL for files, raw URL string for links
  blob?: Blob;   // Saved directly in IndexedDB for offline video file persistence
  createdAt: number;
  duration?: string;
  isFavorite: boolean;
  size?: number; // Size in bytes
}

export interface Category {
  id: string;
  name: string; // English
  nameBn: string; // Bengali
  color: string; // Tailwind color classes
}

export interface AppLanguage {
  current: 'en' | 'bn';
}

export interface Profile {
  id: string;
  name: string;
  passcode: string; // 4-digit PIN
  securityQuestion: string;
  securityAnswer: string;
  avatarColor: string; // e.g. "bg-indigo-500"
  createdAt: number;
}

export interface Settings {
  passcode: string; // Default main admin passcode
  securityQuestion?: string;
  securityAnswer?: string;
  isLockEnabled: boolean;
  activeProfileId?: string; // Current authenticated user ID
}
