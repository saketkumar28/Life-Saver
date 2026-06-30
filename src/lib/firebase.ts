import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'local_db.json');

// Initialize local database file with default empty collections if not exists
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Error loading local db file:', e);
  }
  return {
    users: {},
    tasks: {},
    events: {},
    agentLogs: {}
  };
}

function saveDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving local db file:', e);
  }
}

// Global db instance
export const db = {};

// Helper to generate a random ID
function generateId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function collection(dbRef: any, collectionName: string) {
  return { type: 'collection', collectionName };
}

export function doc(parentRef: any, collectionNameOrId?: string, docId?: string) {
  if (parentRef && parentRef.type === 'collection') {
    const id = collectionNameOrId!;
    return { type: 'doc', collectionName: parentRef.collectionName, docId: id };
  } else {
    const colName = collectionNameOrId!;
    const id = docId!;
    return { type: 'doc', collectionName: colName, docId: id };
  }
}

export async function getDoc(docRef: any) {
  const store = loadDb();
  const col = store[docRef.collectionName] || {};
  const docData = col[docRef.docId];
  return {
    exists: () => docData !== undefined,
    id: docRef.docId,
    data: () => docData ? { ...docData } : undefined
  };
}

export async function getDocs(queryRef: any) {
  const store = loadDb();
  let items: any[] = [];
  
  if (queryRef.type === 'collection') {
    const col = store[queryRef.collectionName] || {};
    items = Object.keys(col).map(id => ({ id, ...col[id] }));
  } else if (queryRef.type === 'query') {
    const col = store[queryRef.collectionName] || {};
    items = Object.keys(col).map(id => ({ id, ...col[id] }));
    
    // Apply constraints
    for (const c of queryRef.constraints) {
      if (c.type === 'where') {
        items = items.filter(item => {
          const val = item[c.field];
          if (c.op === '==') return val === c.value;
          if (c.op === '>=') return val >= c.value;
          if (c.op === '<=') return val <= c.value;
          return true;
        });
      }
    }
    
    // Apply sorting
    for (const c of queryRef.constraints) {
      if (c.type === 'orderBy') {
        items.sort((a, b) => {
          const valA = a[c.field];
          const valB = b[c.field];
          // Handle string or date comparisons safely
          if (valA < valB) return c.dir === 'asc' ? -1 : 1;
          if (valA > valB) return c.dir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }
    
    // Apply limit
    for (const c of queryRef.constraints) {
      if (c.type === 'limit') {
        items = items.slice(0, c.count);
      }
    }
  }

  const docs = items.map(item => {
    const { id, ...data } = item;
    return {
      exists: () => true,
      id,
      data: () => data
    };
  });

  return {
    empty: docs.length === 0,
    docs: docs
  };
}

export async function setDoc(docRef: any, data: any) {
  const store = loadDb();
  if (!store[docRef.collectionName]) {
    store[docRef.collectionName] = {};
  }
  store[docRef.collectionName][docRef.docId] = { ...data };
  saveDb(store);
  return { success: true };
}

export async function addDoc(collectionRef: any, data: any) {
  const store = loadDb();
  if (!store[collectionRef.collectionName]) {
    store[collectionRef.collectionName] = {};
  }
  const newId = generateId();
  store[collectionRef.collectionName][newId] = { ...data };
  saveDb(store);
  return {
    id: newId
  };
}

export async function updateDoc(docRef: any, data: any) {
  const store = loadDb();
  const col = store[docRef.collectionName] || {};
  const existingData = col[docRef.docId] || {};
  col[docRef.docId] = { ...existingData, ...data };
  store[docRef.collectionName] = col;
  saveDb(store);
  return { success: true };
}

export async function deleteDoc(docRef: any) {
  const store = loadDb();
  if (store[docRef.collectionName]) {
    delete store[docRef.collectionName][docRef.docId];
    saveDb(store);
  }
  return { success: true };
}

export function query(collectionRef: any, ...constraints: any[]) {
  return { 
    type: 'query', 
    collectionName: collectionRef.collectionName, 
    constraints 
  };
}

export function where(field: string, op: any, value: any) {
  return { type: 'where', field, op, value };
}

export function orderBy(field: string, dir: 'asc' | 'desc' = 'asc') {
  return { type: 'orderBy', field, dir };
}

export function limit(count: number) {
  return { type: 'limit', count };
}
