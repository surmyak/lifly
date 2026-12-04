// Accounts and data for Lifly: Firebase on the free Spark plan.
// Sign-in by e-mail and password; each account keeps one Firestore record users/{uid} that holds the whole app state
// (programs, days, history, records, profile) as JSON. Firestore keeps a copy on the phone, so the app works offline
// and sends changes when the connection is back. Progress photos never go here: they stay on the device.
// The web config below is public by design; the data is protected by the Firestore rules (firestore.rules).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut, deleteUser }
  from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocFromCache, setDoc, deleteDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyBTvP0BzXtC0RAdYCUIdTwtdK8MtnNxsO0',
  authDomain: 'lifly-8e9fe.firebaseapp.com',
  projectId: 'lifly-8e9fe',
  storageBucket: 'lifly-8e9fe.firebasestorage.app',
  messagingSenderId: '607366120923',
  appId: '1:607366120923:web:bdeeb83fc1d1b83de453fe',
});
const auth = getAuth(app);
// after a new password or a confirmed address, the Lifly page (auth.html) offers to go back to the app
const LINK = { url: 'https://surmyak.online/lifly/login.html' };
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

const MSG = {
  uk: { badPass: 'Неправильна пошта або пароль', taken: 'Ця пошта вже зареєстрована. Увійдіть', weak: 'Пароль — щонайменше 6 символів',
    email: 'Перевірте адресу пошти', noPass: 'Введіть пароль', many: 'Забагато спроб. Спробуйте трохи згодом', net: 'Немає інтернету',
    fail: 'Не вдалося. Спробуйте ще раз', relogin: 'Щоб видалити акаунт, вийдіть, увійдіть знову і повторіть' },
  en: { badPass: 'Wrong e-mail or password', taken: 'This e-mail is already registered. Sign in', weak: 'Password: at least 6 characters',
    email: 'Check the e-mail address', noPass: 'Enter your password', many: 'Too many attempts. Try again a bit later', net: 'No internet connection',
    fail: 'Something went wrong. Try again', relogin: 'To delete the account, sign out, sign in again and repeat' },
};
const T = () => MSG[lang] || MSG.uk;
function why(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return T().badPass;
  if (c.includes('email-already-in-use')) return T().taken;
  if (c.includes('weak-password')) return T().weak;
  if (c.includes('invalid-email') || c.includes('missing-email')) return T().email;
  if (c.includes('missing-password')) return T().noPass;
  if (c.includes('too-many-requests')) return T().many;
  if (c.includes('network-request-failed')) return T().net;
  if (c.includes('requires-recent-login')) return T().relogin;
  console.warn('[cloud]', e); return T().fail;
}

// which field the mistake belongs to, so the form frames the right one in red
function fieldOf(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'both';
  if (/email/.test(c)) return 'email';
  if (/password/.test(c)) return 'pass';
  return '';
}

let ready = false, lastSaved = '', saveTimer = null, handling = false;
const ref = () => doc(db, 'users', auth.currentUser.uid);
const snapshot = () => { const s = { ...appState() }; delete s.at; return JSON.stringify(s); };

async function load() {
  let d = null;
  try { const s = await getDoc(ref()); d = s.exists() ? JSON.parse(s.data().data) : null; }
  catch { try { const s = await getDocFromCache(ref()); d = s.exists() ? JSON.parse(s.data().data) : null; } catch { d = null; } }
  PHOTOS.length = 0; // sample progress photos belong to the demo only
  applyState(d || { lang });
  lastSaved = snapshot(); ready = true;
  localStorage.setItem('lifly-signed', '1');
}
async function save() {
  clearTimeout(saveTimer);
  if (!ready || !auth.currentUser) return;
  const s = snapshot(); if (s === lastSaved) return;
  lastSaved = s;
  // offline the write waits in the local cache and goes out when the phone is back online
  setDoc(ref(), { data: s, at: serverTimestamp() }).catch(e => { lastSaved = ''; console.warn('[cloud] save', e); });
}
const later = () => { if (ready) { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); } };
['click', 'change', 'input', 'pointerup', 'keyup'].forEach(t => document.addEventListener(t, later, true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
window.addEventListener('pagehide', save);

function unboot() { document.documentElement.classList.remove('booting'); }
function go(id) {
  const a = document.querySelector('.app'); a.classList.add('instant');
  show(id); setTimeout(() => a.classList.remove('instant'), 60);
}

window.cloud = {
  user: () => auth.currentUser,
  async auth(mode, email, pass) {
    handling = true;
    try {
      if (mode === 'up') {
        const c = await createUserWithEmailAndPassword(auth, email, pass);
        // confirmation e-mail: nothing waits on it, it only makes the address safe for password resets
        auth.languageCode = lang; sendEmailVerification(c.user, LINK).catch(e => console.warn('[cloud] verify', e));
      } else await signInWithEmailAndPassword(auth, email, pass);
      await load();
      if (mode === 'up') save();
      return null;
    } catch (e) { return { msg: why(e), field: fieldOf(e) }; }
    finally { handling = false; }
  },
  async reset(email) {
    try { auth.languageCode = lang; await sendPasswordResetEmail(auth, email, LINK); return null; }
    catch (e) { return (e.code || '').includes('user-not-found') ? null : why(e); } // never tell whether an address has an account
  },
  async signOut() { await save(); ready = false; localStorage.removeItem('lifly-signed'); await signOut(auth); },
  async deleteAccount() {
    try { const r = ref(); ready = false; await deleteDoc(r); await deleteUser(auth.currentUser); localStorage.removeItem('lifly-signed'); return null; }
    catch (e) { ready = true; return why(e); }
  },
  saveNow: save,
};

// opening the app: a remembered account goes straight to its data, no welcome screen
onAuthStateChanged(auth, async user => {
  if (handling) return;
  if (!user) { ready = false; localStorage.removeItem('lifly-signed'); unboot(); return; }
  if (ready) return;
  await load();
  if (curScreen === 'welcome' || curScreen === 'auth') go(nameIn.value.trim() ? 'home' : 'name');
  unboot();
});
