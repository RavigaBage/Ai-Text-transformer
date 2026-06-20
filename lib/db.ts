import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { v4 as uuidv4 } from 'uuid';

export interface VFile {
  id: string;
  name: string;
  type: string; // extension e.g., 'pdf', 'docx', 'pptx', 'xlsx', 'txt', 'etc'
  categoryId: string | null;
  sourceHandleRef: FileSystemHandle | null; // For live mode
  createdAt: number;
  lastModifiedAt: number;
  sizeBytes: number;
  importedBlob?: Blob; // For imported fallback mode
}

export interface VCategory {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface VHistory {
  id: string;
  type: 'created' | 'moved' | 'renamed' | 'deleted' | 'imported';
  fileId: string;
  fileNameSnapshot: string;
  fromCategoryId: string | null;
  toCategoryId: string | null;
  timestamp: number;
}

export interface VAchievement {
  id: string;
  key: string;
  earnedAt: number;
}

interface VaultKeepDB extends DBSchema {
  files: {
    key: string;
    value: VFile;
    indexes: {
      categoryId: string;
      createdAt: number;
    };
  };
  categories: {
    key: string;
    value: VCategory;
    indexes: {
      createdAt: number;
    };
  };
  history: {
    key: string;
    value: VHistory;
    indexes: {
      timestamp: number;
    };
  };
  achievements: {
    key: string;
    value: VAchievement;
  };
  settings: {
    key: string;
    value: any;
  }
}

let dbPromise: Promise<IDBPDatabase<VaultKeepDB>> | null = null;

export const initDB = () => {
  if (typeof window === 'undefined') return null as any;

  if (!dbPromise) {
    dbPromise = openDB<VaultKeepDB>('VaultKeepDB', 1, {
      upgrade(db) {
        const fileStore = db.createObjectStore('files', { keyPath: 'id' });
        fileStore.createIndex('categoryId', 'categoryId');
        fileStore.createIndex('createdAt', 'createdAt');

        const catStore = db.createObjectStore('categories', { keyPath: 'id' });
        catStore.createIndex('createdAt', 'createdAt');

        const histStore = db.createObjectStore('history', { keyPath: 'id' });
        histStore.createIndex('timestamp', 'timestamp');

        db.createObjectStore('achievements', { keyPath: 'id' });
        db.createObjectStore('settings'); 
      },
    });
  }
  return dbPromise;
};

export const dbAPI = {
  // --- Files ---
  async getFiles() {
    const db = await initDB();
    return db.getAllFromIndex('files', 'createdAt');
  },
  async getFilesByCategory(categoryId: string) {
    const db = await initDB();
    return db.getAllFromIndex('files', 'categoryId', categoryId);
  },
  async addFile(file: Omit<VFile, 'id'>) {
    const db = await initDB();
    const newFile: VFile = { ...file, id: uuidv4() };
    await db.put('files', newFile);
    return newFile;
  },
  async updateFile(file: VFile) {
    const db = await initDB();
    await db.put('files', file);
    return file;
  },
  async deleteFile(id: string) {
    const db = await initDB();
    await db.delete('files', id);
  },
  
  // --- Categories ---
  async getCategories() {
    const db = await initDB();
    return db.getAllFromIndex('categories', 'createdAt');
  },
  async addCategory(cat: Omit<VCategory, 'id'>) {
    const db = await initDB();
    const newCat: VCategory = { ...cat, id: uuidv4() };
    await db.put('categories', newCat);
    return newCat;
  },
  async deleteCategory(id: string) {
    const db = await initDB();
    await db.delete('categories', id);
    // Also move files to unassigned? 
    const files = await this.getFilesByCategory(id);
    for (const file of files) {
      await this.updateFile({ ...file, categoryId: null });
    }
  },

  // --- History ---
  async getHistory() {
    const db = await initDB();
    const all = await db.getAllFromIndex('history', 'timestamp');
    return all.reverse(); // Newest first
  },
  async addHistory(event: Omit<VHistory, 'id' | 'timestamp'>) {
    const db = await initDB();
    const newEv: VHistory = { ...event, id: uuidv4(), timestamp: Date.now() };
    await db.put('history', newEv);
    return newEv;
  },
  async removeHistory(id: string) {
    const db = await initDB();
    await db.delete('history', id);
  },

  // --- Achievements ---
  async getAchievements() {
    const db = await initDB();
    return db.getAll('achievements');
  },
  async addAchievement(key: string) {
    const db = await initDB();
    const ex = await db.getAll('achievements');
    if (ex.find((a: VAchievement) => a.key === key)) return false; // Already earned
    await db.put('achievements', { id: uuidv4(), key, earnedAt: Date.now() });
    return true; // Newly earned
  },

  // --- Settings (e.g. dir picker handle) ---
  async getSetting(key: string) {
    const db = await initDB();
    return db.get('settings', key);
  },
  async setSetting(key: string, value: any) {
    const db = await initDB();
    await db.put('settings', value, key);
  }
};
