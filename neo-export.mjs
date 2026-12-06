import {privateReportTransport} from './neo-transport.mjs';

const project = 'neo-os-qualification';
const authDomain = 'neo-os-qualification.firebaseapp.com';
const consentKey = 'lifetrack-neo-export-consent-v1:' + project;

export async function mountNeoExport({section,dateInput,reportType,hasDay,dayReport}) {
  if (!section || !dateInput || !reportType || location.protocol !== 'https:'
    || !['/LifeTack---Test/','/LifeTack---Test/index.html'].includes(location.pathname)) return;
  let config;
  try {
    const response = await fetch(new URL('./neo-lifetrack-config.json',import.meta.url),{cache:'no-store'});
    if (!response.ok) return;
    config = await response.json();
    if (config.projectId !== project || config.authDomain !== authDomain
      || config.lifeTrackOrigin !== location.origin || !config.apiKey || !config.appId) return;
  } catch {
    return;
  }
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <h3>Bilan privé pour Néo</h3>
    <p>En activant l’envoi, tu autorises LifeTrack à transférer le bilan journalier complet, commentaires inclus, vers Firestore pour le briefing de Néo.</p>
    <button type="button" data-neo="account" disabled>Connecter le compte Firebase</button>
    <label><input type="checkbox" data-neo="enable" disabled> Envoyer le bilan complet à la validation du rituel du soir</label>
    <button type="button" data-neo="send" disabled>Envoyer le résumé journalier sélectionné</button>
    <p data-neo="status" role="status">Initialisation de la connexion…</p>`;
  section.append(panel);
  const control = name => panel.querySelector('[data-neo="'+name+'"]');
  const account = control('account');
  const enabled = control('enable');
  const send = control('send');
  const status = control('status');
  try {
    const [app,sdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')
    ]);
    const {apiKey,appId} = config;
    const auth = sdk.getAuth(app.initializeApp({apiKey,appId,projectId:project,authDomain},'lifetrack-neo'));
    await sdk.setPersistence(auth,sdk.browserLocalPersistence);
    let allowedUid = localStorage.getItem(consentKey);
    let busy = false;

    function render() {
      const user = auth.currentUser;
      account.disabled = busy;
      account.textContent = user ? 'Déconnecter '+(user.email || 'le compte Firebase') : 'Connecter le compte Firebase';
      enabled.disabled = busy || !user;
      enabled.checked = !!user && allowedUid === user.uid;
      send.disabled = busy || !enabled.checked || reportType.value !== 'day';
    }
    sdk.onAuthStateChanged(auth,() => {
      render();
      status.textContent = auth.currentUser ? 'Compte connecté.' : 'Connexion Firebase requise.';
    });
    reportType.addEventListener('change',render);
    enabled.addEventListener('change',() => {
      const uid = enabled.checked ? auth.currentUser?.uid : null;
      allowedUid = uid ?? null;
      try {
        if (allowedUid) localStorage.setItem(consentKey,allowedUid);
        else localStorage.removeItem(consentKey);
      } catch {
        allowedUid = null;
        status.textContent = 'Impossible d’enregistrer le réglage de partage sur cet appareil.';
      }
      render();
    });
    account.addEventListener('click',async () => {
      try {
        if (auth.currentUser) {
          allowedUid = null;
          localStorage.removeItem(consentKey);
          await sdk.signOut(auth);
        } else {
          await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());
        }
      } catch (error) {
        status.textContent = 'Connexion Firebase : '+error.message;
      } finally {
        render();
      }
    });
    async function deliver(date) {
      const user = auth.currentUser;
      if (!user || allowedUid !== user.uid || busy) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !hasDay(date)) {
        status.textContent = 'Aucun résumé journalier enregistré pour cette date.';
        return;
      }
      busy = true;
      render();
      status.textContent = 'Envoi et relecture du '+date+'…';
      try {
        const exportText = dayReport(date);
        const transport = privateReportTransport({project,owner:user.uid,token:()=>user.getIdToken(),full:true});
        await transport.deliver(user.uid,{version:2,date,exportText});
        status.textContent = 'Bilan complet du '+date+' envoyé et relu.';
      } catch (error) {
        status.textContent = 'Bilan du '+date+' à réessayer depuis Bilans & Données. '+error.message;
      } finally {
        busy = false;
        render();
      }
    }
    send.addEventListener('click',() => {
      if (reportType.value === 'day') void deliver(dateInput.value);
    });
    window.addEventListener('lifetrack-ritual-validated',event => void deliver(event.detail));
  } catch (error) {
    status.textContent = 'Initialisation Firebase impossible. '+error.message;
  }
}
