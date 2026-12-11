import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from './firebase';

const LOCAL_KEY = '@journal_entries';

// ── Local (AsyncStorage) ──────────────────────────────────────────────────────

async function getLocalEntries() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveLocalEntries(entries) {
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(entries));
}

// ── Firestore helpers ─────────────────────────────────────────────────────────

function userCol() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  return collection(db, 'users', uid, 'journal');
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function addEntry(entry) {
  if (auth.currentUser) {
    const ref = await addDoc(userCol(), {
      ...entry,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } else {
    const entries = await getLocalEntries();
    const id = Date.now().toString();
    entries.unshift({ ...entry, id, createdAt: new Date().toISOString() });
    await saveLocalEntries(entries);
    return id;
  }
}

export async function getEntries() {
  if (auth.currentUser) {
    const q = query(userCol(), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } else {
    return getLocalEntries();
  }
}

export async function deleteEntry(id) {
  if (auth.currentUser) {
    await deleteDoc(doc(userCol(), id));
  } else {
    const entries = await getLocalEntries();
    await saveLocalEntries(entries.filter(e => e.id !== id));
  }
}

// Upload local entries to Firestore after sign-in
export async function syncLocalToCloud() {
  if (!auth.currentUser) return;
  const local = await getLocalEntries();
  if (!local.length) return;
  for (const entry of local) {
    const { id, ...rest } = entry;
    await addDoc(userCol(), { ...rest, createdAt: serverTimestamp() });
  }
  await AsyncStorage.removeItem(LOCAL_KEY);
}
