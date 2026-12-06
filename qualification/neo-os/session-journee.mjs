import {createFixtureSender} from './journee-complete.mjs';
import {createFirestoreFixtureDelivery} from './envoi-firestore.mjs';

export async function connectFixtureQueue({dateInput, login, status}) {
  if (location.origin !== 'https://neo-os-qualification.firebaseapp.com') return async () => {};
  const [{initializeApp}, sdk, response] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
    fetch('/__/firebase/init.json',{cache:'no-store'}),
  ]);
  if (!response.ok) throw Error('Configuration Firebase indisponible.');
  const config = await response.json();
  if (config.projectId !== 'neo-os-qualification') throw Error('Projet de recette inattendu.');
  const auth = sdk.getAuth(initializeApp({...config,authDomain:location.host}));
  await sdk.getRedirectResult(auth);
  let flush;
  const retry = async (date = dateInput.value) => {
    if (!flush) return;
    try {
      if (await flush(date)) status.textContent = 'Bilan fictif du '+date+' envoyé et relu.';
    } catch (error) {
      status.textContent = 'Envoi en attente · '+error.message;
    }
  };
  login.addEventListener('click', () => sdk.signInWithRedirect(auth,new sdk.GoogleAuthProvider())
    .catch(error => {status.textContent = error.message;}));
  sdk.onAuthStateChanged(auth, user => {
    login.hidden = !!user;
    flush = user ? createFixtureSender(localStorage,createFirestoreFixtureDelivery({
      uid:user.uid,token:()=>user.getIdToken(),
    })) : undefined;
    if (user) void retry();
  });
  window.addEventListener('online', () => void retry());
  dateInput.addEventListener('change', () => void retry());
  return retry;
}
