import fs from 'fs';
import path from 'path';
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

let db: any;

try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    const app = initializeApp(firebaseConfig);
    db = firebaseConfig.firestoreDatabaseId 
      ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
      : getFirestore(app);
    console.log('Firebase initialized successfully with database:', firebaseConfig.firestoreDatabaseId || 'default');
  } else {
    console.warn('firebase-applet-config.json not found, skipping db initialization');
  }
} catch (error) {
  console.error('Error initializing Firebase:', error);
}

export { db };
