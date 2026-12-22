# PlusUltra — test personnel sur iPhone

Ce dossier contient le code source et les ressources de la version de test. Il ne contient ni identifiants, ni historique de séances, ni photos personnelles. La version de test est isolée de la version complète par son identifiant iOS. Apple Santé et Apple Watch sont laissés de côté dans cette copie pour simplifier la signature gratuite. Le projet original conserve les deux intégrations.

## Sur le Mac

1. Installer Xcode avec le SDK iOS, Node.js 24 et CocoaPods. Ouvrir Xcode une première fois et connecter son compte Apple dans Xcode → Settings → Accounts.
2. Décompresser cette archive. Dans Terminal, taper cd suivi d’une espace, glisser le dossier décompressé dans le Terminal et valider.
3. Exécuter ces commandes dans ce dossier.

    npm ci
    npx expo prebuild --platform ios
    open ios/*.xcworkspace

Ces commandes téléchargent les dépendances et génèrent le projet iOS sur le Mac. Aucun compte Expo ni envoi du projet à un service de compilation ne sont nécessaires.

4. Connecter l’iPhone au Mac, accepter la relation de confiance et activer le mode développeur sur l’iPhone si demandé.
5. Dans Xcode, sélectionner la cible PlusUltra. Dans Signing & Capabilities, cocher Automatically manage signing puis sélectionner son Personal Team. En cas de conflit, choisir un identifiant unique dans app.json avant la génération ou dans les réglages de la cible.
6. Sélectionner l’iPhone comme destination. Dans Product → Scheme → Edit Scheme → Run → Info, choisir Release pour embarquer le code de l’application sans serveur Metro.
7. Lancer Product → Run (⌘R). Si iOS le demande, autoriser le développeur dans Réglages → Général → VPN et gestion de l’appareil.

La signature personnelle est temporaire. Relancer depuis Xcode pour la renouveler. Ce processus installe une application personnelle sur l’iPhone et ne produit pas de fichier destiné à la distribution.
Les illustrations sont incluses pour une utilisation hors ligne. Les sources et licences figurent dans assets/exercises/CREDITS.md et dans la vue agrandie des exercices.
