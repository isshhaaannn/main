'use client';
import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebaseConfig';
import { setSavedUser } from '@/lib/saved';

/** Joins the plants saved in this browser with the account's, on sign-in. Mounted once, in app/providers.jsx. */
export default function SavedSync() {
  useEffect(() => onAuthStateChanged(auth, (user) => {
    setSavedUser(user?.uid || null).catch((e) => console.error('Saved list:', e.message));
  }), []);
  return null;
}
