import {createPrivateReportQueue,preparePrivateReport} from './bilan-prive.mjs';
import {privateReportTransport} from './transport-prive.mjs';

export async function connectPrivateReport({getState, dateInput, reportType, login, preview, confirm, status}) {
  if (location.origin !== 'https://neo-os-qualification.firebaseapp.com') return;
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
  let candidate;
  let queue;
  let busy = false;
  function reset() {
    candidate = undefined;
    confirm.disabled = true;
  }
  sdk.onAuthStateChanged(auth, user => {
    reset();
    login.hidden = !!user;
    preview.disabled = !user;
    queue = user ? createPrivateReportQueue(localStorage,user.uid,
      privateReportTransport({project:config.projectId,owner:user.uid,token:()=>user.getIdToken()}).deliver) : null;
  });
  const action = (control, fn) => control.addEventListener('click',async () => {
    try { await fn(); }
    catch (error) {status.textContent = error.message;}
  });
  action(login, () => sdk.signInWithRedirect(auth,new sdk.GoogleAuthProvider()));
  dateInput.addEventListener('change',reset);
  reportType.addEventListener('change',reset);
  action(preview, () => {
    reset();
    if (busy) return;
    if (reportType.value !== 'day') throw Error('Sélectionne le résumé journalier.');
    candidate = preparePrivateReport(getState(), dateInput.value);
    const display = (value,unit) => value === null ? 'Non renseigné' : value+' '+unit;
    status.textContent = [candidate.date,display(candidate.kcal,'kcal'),
      display(candidate.protein,'g de protéines'),display(candidate.steps,'pas')].join(' · ');
    confirm.disabled = false;
  });
  action(confirm,async () => {
    if (!candidate || !queue || busy) return;
    busy = true;
    const proposal = candidate;
    const sender = queue;
    reset();
    try {
      const current = preparePrivateReport(getState(),dateInput.value);
      if (JSON.stringify(current) !== JSON.stringify(proposal)) {
        throw Error('Le bilan a changé. Vérifie le nouvel aperçu avant envoi.');
      }
      sender.stage({days:{[proposal.date]:proposal}},proposal.date);
      if (!(await sender.flush(proposal.date)).includes(proposal.date)) throw Error('Envoi non confirmé.');
      status.textContent = 'Bilan privé du '+proposal.date+' envoyé et relu.';
    } finally {busy = false;}
  });
}
