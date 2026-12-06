# Néo dans LifeTrack quotidien

Origine vérifiée : https://svanoc-ai.github.io. L’intégration est limitée à /LifeTack---Test/ et conserve la clé de stockage locale de LifeTrack. Le projet Firebase cible est neo-os-qualification. Le connecteur s’active dans Bilans & Données, après connexion Google et choix explicite sur l’appareil.

Avant publication, vérifier la sauvegarde de la journée locale et le domaine autorisé dans Firebase Authentication. La connexion Google par popup est à qualifier depuis Safari et depuis le raccourci iPhone utilisé au quotidien. Tester la connexion avec l’envoi désactivé. L’usage d’un bilan réel suppose ensuite une autorisation d’écriture et de lecture bornée et un accord explicite de l’utilisateur. Le réglage local d’envoi et les autorisations Firestore se révoquent séparément.

Un échec d’envoi se reprend depuis le bouton d’envoi du résumé journalier. Un nouvel envoi après correction remplace la version de la date, avec vérification par relecture.
