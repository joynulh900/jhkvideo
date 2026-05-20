export type VideoType = 'file' | 'link';

export interface VideoItem {
  id: string;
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

export interface Settings {
  passcode: string; // Optional Lock screen passcode (hashed or plain saved securely)
  securityQuestion?: string;
  securityAnswer?: string;
  isLockEnabled: boolean;
}
