import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBysZxoKxLXQ8_JCDiWxctan1Og4GxorVw',
  authDomain: 'reset-sos.firebaseapp.com',
  projectId: 'reset-sos',
  storageBucket: 'reset-sos.firebasestorage.app',
  messagingSenderId: '1096548016059',
  appId: '1:1096548016059:web:93b55256a21ce1fa5fee9e',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
