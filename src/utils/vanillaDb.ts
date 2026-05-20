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

      if (!db.objectStoreNames.contains('videos')) {
        db.createObjectStore('videos', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings');
      }
    };
  });
}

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

function syncMetadataBackup(videos: VideoItem[]) {
  try {
    const backupData = videos.map(video => {
      const copy = { ...video };
      if (copy.blob) {
        delete copy.blob;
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
  
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('videos', 'readwrite');
    const store = transaction.objectStore('videos');
    
    const itemToSave = { ...video };
    if (video.type === 'file') {
      itemToSave.source = '';
    }

    const request = store.put(itemToSave);
    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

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
        video.source = '';
      }
    }
    return video;
  });

  return populatedVideos;
}

export async function deleteVideoFromDb(id: string): Promise<void> {
  const db = await initDB();
  
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('videos', 'readwrite');
    const store = transaction.objectStore('videos');
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

  try {
    const all = await getAllVideos();
    syncMetadataBackup(all);
  } catch (err) {
    console.warn('Sync failed on delete:', err);
  }
}

export async function getAppSettings(): Promise<Settings> {
  const db = await initDB();
  return new Promise((resolve) => {
    const transaction = db.transaction('settings', 'readonly');
    const store = transaction.objectStore('settings');
    const request = store.get('app_settings');

    request.onsuccess = () => {
      const settings = request.result as Settings;
      if (settings) {
        resolve(settings);
      } else {
        const defaultSettings: Settings = {
          passcode: '',
          isLockEnabled: true,
        };
        resolve(defaultSettings);
      }
    };

    request.onerror = () => {
      const defaultSettings: Settings = {
        passcode: '',
        isLockEnabled: true,
      };
      resolve(defaultSettings);
    };
  });
}

export async function saveAppSettings(settings: Settings): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    const request = store.put(settings, 'app_settings');

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });
}

export async function saveProfiles(profiles: Profile[]): Promise<void> {
  const db = await initDB();
  
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    const request = store.put(profiles, 'user_profiles');

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e);
  });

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

  if (profiles.length === 0) {
    const rawBackup = localStorage.getItem('backup_profiles_v1');
    if (rawBackup) {
      try {
        const parsed = JSON.parse(rawBackup) as { id: string, name: string, avatarColor: string }[];
        profiles = parsed.map(p => ({
          id: p.id,
          name: p.name,
          passcode: '',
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

export async function clearAllDatabase(): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const list = Array.from(db.objectStoreNames);
    const transaction = db.transaction(list, 'readwrite');
    
    list.forEach(storeName => {
      transaction.objectStore(storeName).clear();
    });
    
    transaction.oncomplete = () => {
      localStorage.clear();
      resolve();
    };
    
    transaction.onerror = (err) => {
      reject(err);
    };
  });
}
