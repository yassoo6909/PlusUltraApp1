# PlusUltra — test personnel sur iPhone

Cette version iPhone conserve son identifiant et intègre Apple Santé. Le compagnon Apple Watch reste dans le projet complet.

## Apple Santé

Pour iLoader, télécharger **Artifacts → PlusUltra-HealthKit** et extraire `PlusUltra-HealthKit.ipa`. Le workflow inscrit la demande `com.apple.developer.healthkit` dans une signature locale sans identité et vérifie sa présence. Cela permet aux [outils qui lisent les droits du binaire](https://docs.rs/crate/isideload/1.0.2/source/src/sideload/sideloader.rs) de les demander lors de la signature. L’artefact `PlusUltra-unsigned` reste disponible pour les outils qui configurent séparément les droits.

Les deux paquets nécessitent une signature Apple pour l’installation. Utiliser le même compte, la même équipe et le même identifiant d’application pour mettre à jour l’app existante. Ne pas désinstaller l’app, ses données sont locales. Si l’iPhone signale encore un problème de signature, vérifier que le [profil et la signature finale](https://developer.apple.com/documentation/technotes/tn3125-inside-code-signing-provisioning-profiles) autorisent tous deux HealthKit. Sur Mac, activer HealthKit dans **Signing & Capabilities** sur la cible iPhone avec la signature automatique. Le [tableau Apple](https://developer.apple.com/help/account/reference/supported-capabilities-ios/) inclut HealthKit pour le développement personnel gratuit.

Sur l’iPhone, ouvrir Profil → Apple Santé → Autoriser dans Santé et accepter l’écriture des entraînements. Après la prochaine séance terminée, vérifier le statut dans Historique et l’entraînement dans Santé. Les séances antérieures à l’activation ne sont pas importées. Les poids, photos et notes ne sont pas transmis. PlusUltra ne demande aucune lecture de Santé.

## Vérification depuis Windows

Depuis la racine du dépôt, avec Node.js 24 et npm, vérifier une installation existante dans PowerShell.

```powershell
npx.cmd expo config --json
npx.cmd tsc --noEmit
```

Sur une copie fraîche sans dépendances, lancer d’abord `npm.cmd ci`. Cette commande remplace le dossier `node_modules` s’il existe. La configuration EAS du projet est déjà enregistrée dans `app.json` et `eas.json`.

## Contrôle macOS dans GitHub Actions

Une fois `.github/workflows/ios-build.yml` présent sur la branche par défaut, ouvrir **Actions → Contrôle iOS sur appareil → Run workflow**. Le lancement est manuel. Le runner `macos-15` utilise Xcode 26.3 pour le test de compatibilité. Pour une compilation respectant le minimum Xcode 26.4 d’[Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), sélectionner `macos-26` avec Xcode 26.6. Consulter les inventaires [macOS 15](https://github.com/actions/runner-images/blob/main/images/macos/macos-15-Readme.md) et [macOS 26](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-Readme.md) si GitHub change les versions disponibles.

Par défaut, `macos-26-intel` utilise Xcode 26.6 sur un Mac Intel. La cible reste un iPhone physique. Si GitHub ne trouve aucune machine disponible après plusieurs tentatives, lancer un nouveau workflow avec l’autre architecture (`macos-26` pour ARM64 ou `macos-26-intel` pour Intel). Relancer un ancien job reprend ses paramètres.

Avec GitHub CLI authentifié et les droits d’exécution des workflows, lancer une seule des commandes.

```powershell
gh workflow run ios-build.yml --ref main -f runner=macos-26-intel
gh workflow run ios-build.yml --ref main -f runner=macos-26
gh workflow run ios-build.yml --ref main -f runner=macos-15
```

Le job peut aussi être lancé en poussant sur `main` un commit dont le message contient `[build-ipa]`. Il installe les dépendances, vérifie Expo et TypeScript, génère le projet, installe les pods et compile pour iPhone en Release. Il vérifie le binaire arm64, l’identifiant, le bundle JavaScript, les ressources et l’intégrité du paquet.

Après réussite, ouvrir le résumé de l’exécution dans GitHub Actions et télécharger **Artifacts → PlusUltra-unsigned** avec un compte GitHub connecté. Extraire le ZIP une seule fois pour récupérer `PlusUltra-unsigned.ipa`. Cet artefact est partagé pendant sept jours avec les personnes ayant accès au dépôt. Le paquet doit être signé séparément pour l’installation sur iPhone. Le workflow ne reçoit aucun certificat Apple.

## Obtenir un IPA signé

Les trois profils iOS ciblent des appareils physiques. `development` est une compilation Debug classique sans client de développement Expo. Pour installer une version autonome sur un iPhone enregistré, utiliser `preview`. Pour TestFlight ou l’App Store, utiliser `production`.

**Prérequis de distribution** — accès à l’équipe Apple Developer Program, App ID correspondant à `com.yassine.plusultra.personal`, certificat Apple Distribution avec sa clé privée et profil de provisionnement compatible avec le mode de distribution. Vérifier la disponibilité de cet identifiant dans l’équipe Apple. Une utilisation antérieure dans une Personal Team peut nécessiter un autre identifiant. Ne jamais déposer de clés, certificats ou mots de passe dans Git.

### Avec EAS Build

Ces commandes transmettent le projet à Expo lors de la compilation. Vérifier les droits sur le projet Expo et les quotas avant de démarrer. Autoriser EAS à gérer la signature avec l’équipe Apple appropriée, ou utiliser des identifiants déjà configurés. Pour l’[installation ad hoc](https://docs.expo.dev/build/internal-distribution/), enregistrer l’UDID de l’iPhone avant de générer le profil. Sauter la commande d’enregistrement si l’appareil est déjà déclaré.

```powershell
npx.cmd eas-cli@28.5.0 login
npx.cmd eas-cli@28.5.0 device:create
npx.cmd eas-cli@28.5.0 build --platform ios --profile preview
```

Récupérer l’IPA et le lien d’installation sur la page du build. Pour TestFlight, lancer à la place `npx.cmd eas-cli@28.5.0 build --platform ios --profile production`. Prévoir une fiche App Store Connect et un envoi séparé du binaire. Les UDID ne sont pas requis pour TestFlight.

### Avec un job macOS de distribution distinct

Après les mêmes étapes de génération et d’installation des pods, importer le certificat et la clé privée dans un trousseau temporaire, installer le profil de provisionnement et préparer un `ExportOptions.plist` adapté à la version de Xcode, à la méthode de distribution et à l’équipe. Configurer la signature Release uniquement sur la cible PlusUltra générée, pour éviter d’imposer le profil de l’application aux pods. Le job protégé doit fournir `EXPORT_OPTIONS_PLIST` (chemin du fichier). Une fois la signature configurée, exécuter depuis la racine du dépôt les commandes suivantes.

```bash
xcodebuild -workspace ios/PlusUltra.xcworkspace -scheme PlusUltra \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$RUNNER_TEMP/PlusUltra.xcarchive" archive
xcodebuild -exportArchive -archivePath "$RUNNER_TEMP/PlusUltra.xcarchive" \
  -exportPath "$RUNNER_TEMP/export" -exportOptionsPlist "$EXPORT_OPTIONS_PLIST"
```

Le job de distribution doit conserver le fichier `.ipa` exporté avant la suppression du runner. Une installation ou une nouvelle signature avec un outil externe tel qu’iLoader reste séparée et exige une signature valide pour l’appareil.

## Test personnel sur Mac avec un compte Apple gratuit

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
