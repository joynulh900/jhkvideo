import { VideoItem, Settings, Profile } from '../types';

const DB_NAME = 'PrivateVideoVaultDB';
const DB_VERSION = 1;

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Database failed to open:', event);
      reject(new Error('IndexedDB initialization failed'));
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Object store for videos: keyPath is 'id'
      if (!db.objectStoreNames.contains('videos')) {
        db.createObjectStore('videos', { keyPath: 'id' });
      }

      // Object store for settings: simple key-value where key is 'config_id'
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings');
      }
    };
  });
}

// ------------------- Video Operations (with double LocalStorage & Persistence safeguards) -------------------

// Request the browser for persistent storage permission so it does not clear our IndexedDB
export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage && navigator.storage.persist) {
    try {
      const isPersisted = await navigator.storage.persist();
      console.log(`[Storage Persistence] Persistent storage status: ${isPersisted}`);
      return isPersisted;
    } catch (err) {
      console.error('[Storage Persistence] Error requesting persistence:', err);
    }
  }
  return false;
}

// Lightweight metadata backup save to localStorage
function syncMetadataBackup(videos: VideoItem[]) {
  try {
    // We strip the large blobs to prevent localStorage quota limitations, but keep all metadata, titles, notes & video source links.
    const backupData = videos.map(video => {
      const copy = { ...video };
      if (copy.blob) {
        delete copy.blob; // Do not store heavy blobs in localStorage
      }
      return copy;
    });
    localStorage.setItem('backup_video_metadata_v1', JSON.stringify(backupData));
  } catch (err) {
    console.error('[Backup Sync] LocalStorage metadata backup synced failed:', err);
  }
}

export async function saveVideo(video: VideoItem): Promise<void> {
  const db = await initDB();
  
  // 1. Save to IndexedDB (Persists the entire blob and state)
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('videos', 'readwrite');
    const store = transaction.objectStore('videos');
    
    const itemToSave = { ...video };
    if (video.type === 'file') {
      itemToSave.source = ''; // clear dynamic Object URL
    }

    const request = store.put(itemToSave);
    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

  // 2. Fetch all and synchronize to localStorage backup metadata
  try {
    const all = await getAllVideos();
    syncMetadataBackup(all);
  } catch (err) {
    console.warn('Sync failed on save:', err);
  }
}

export async function getAllVideos(): Promise<VideoItem[]> {
  const db = await initDB();
  let videos: VideoItem[] = [];

  try {
    videos = await new Promise<VideoItem[]>((resolve, reject) => {
      const transaction = db.transaction('videos', 'readonly');
      const store = transaction.objectStore('videos');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result as VideoItem[] || []);
      request.onerror = (e) => reject(e);
    });
  } catch (err) {
    console.error('Error fetching from IndexedDB:', err);
  }

  // 3. Dual Storage fallback check
  // If IndexedDB returned nothing but we have localStorage metadata, we restore metadata.
  if (videos.length === 0) {
    const rawBackup = localStorage.getItem('backup_video_metadata_v1');
    if (rawBackup) {
      try {
        const parsed = JSON.parse(rawBackup) as VideoItem[];
        if (parsed.length > 0) {
          console.log('[Restore Safetynet] Successfully restored web video playlists/metadata from LocalStorage.');
          videos = parsed;
        }
      } catch (err) {
        console.error('Error parsing backup metadata:', err);
      }
    }
  }

  // Generate dynamic runtime object URLs for local video files that have cached blobs
  const populatedVideos = videos.map((video) => {
    if (video.type === 'file') {
      if (video.blob) {
        try {
          video.source = URL.createObjectURL(video.blob);
        } catch (err) {
          console.error('Error generating object URL for video ID:', video.id, err);
          video.source = '';
        }
      } else {
        // If blob is lost or mock metadata-only was loaded
        video.source = '';
      }
    }
    return video;
  });

  return populatedVideos;
}

export async function deleteVideoFromDb(id: string): Promise<void> {
  const db = await initDB();
  
  // 1. Delete from IndexedDB
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('videos', 'readwrite');
    const store = transaction.objectStore('videos');
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

  // 2. Update localStorage backup
  try {
    const all = await getAllVideos();
    syncMetadataBackup(all);
  } catch (err) {
    console.warn('Sync failed on delete:', err);
  }
}

// ------------------- Settings / PIN Security -------------------

export async function saveAppSettings(settings: Settings): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    const request = store.put(settings, 'user_settings');

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });
}

export async function getAppSettings(): Promise<Settings | null> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readonly');
    const store = transaction.objectStore('settings');
    const request = store.get('user_settings');

    request.onsuccess = () => {
      resolve(request.result || null);
    };
    request.onerror = () => {
      resolve(null);
    };
  });
}

// ------------------- Profiles Operations -------------------

export async function saveProfiles(profiles: Profile[]): Promise<void> {
  const db = await initDB();
  
  // 1. Save to IndexedDB
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    const request = store.put(profiles, 'user_profiles');

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

  // 2. Synchronize metadata info for safety backup (excluding passcode PINs for safety)
  try {
    const safeProfiles = profiles.map(p => ({ id: p.id, name: p.name, avatarColor: p.avatarColor }));
    localStorage.setItem('backup_profiles_v1', JSON.stringify(safeProfiles));
  } catch (err) {
    console.warn('Backup profiles sync failed:', err);
  }
}

export async function getProfiles(): Promise<Profile[]> {
  const db = await initDB();
  
  let profiles: Profile[] = [];
  try {
    profiles = await new Promise<Profile[]>((resolve, reject) => {
      const transaction = db.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.get('user_profiles');

      request.onsuccess = () => resolve(request.result as Profile[] || []);
      request.onerror = () => resolve([]);
    });
  } catch (err) {
    console.warn('Profiles fetch error:', err);
  }

  // Backup fallback restore names/avatars if db fails (empty passcode will force setup PIN)
  if (profiles.length === 0) {
    const rawBackup = localStorage.getItem('backup_profiles_v1');
    if (rawBackup) {
      try {
        const parsed = JSON.parse(rawBackup) as { id: string, name: string, avatarColor: string }[];
        profiles = parsed.map(p => ({
          id: p.id,
          name: p.name,
          passcode: '', // will require resetting or setting PIN
          securityQuestion: '',
          securityAnswer: '',
          avatarColor: p.avatarColor,
          createdAt: Date.now()
        }));
      } catch (err) {
        console.error('Error parse profiles backup:', err);
      }
    }
  }

  return profiles;
}

