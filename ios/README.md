# Casa Di Mieri — iOS 0.1.0 (fondazione nativa)

Prima versione del contenitore nativo SwiftUI/WKWebView per iPhone e iPad, con la stessa interfaccia mobile già mantenuta sul server. La PWA e le app TV non vengono modificate.

## Build locale (macOS con Xcode)

```sh
brew install xcodegen
cd ios
bash prepare-assets.sh
xcodegen generate
open CasaDiMieri.xcodeproj
```

Per una compilazione non firmata del simulatore:

```sh
xcodebuild -project CasaDiMieri.xcodeproj -scheme CasaDiMieri -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath DerivedData CODE_SIGNING_ALLOWED=NO build
```

Per installare su iPhone, selezionare un proprio team di firma in Xcode, verificare la disponibilità del bundle identifier provvisorio `it.casadimieri.app` e scegliere il dispositivo. Una build per il simulatore non è installabile su iPhone. Non inserire certificati, profili, token o password nel repository.

## Primo avvio

Inserire l'indirizzo HTTPS completo della PWA Casa Di Mieri già in uso (su Home Assistant, non il link della dashboard generica). Autenticarsi come nella PWA: il contenitore usa lo store WebKit persistente. Le credenziali della PWA non sono automaticamente trasferite da Safari. L'indirizzo rimane locale al dispositivo; nessun indirizzo di casa o token è incluso nel sorgente. Le navigazioni principali sono limitate all'origine HTTPS configurata; i link HTTPS esterni espliciti aprono Safari. I permessi microfono e fotocamera richiedono consenso. Non vengono disabilitati i controlli TLS.

## Test prima dell'uso reale

- Apertura, login e persistenza sessione dopo chiusura completa.
- Rete cellulare/HTTPS remoto, ritorno in Wi-Fi, riconnessione dopo errori.
- Interfaccia mobile, video, comandi e voce sulla stessa installazione.
- Permessi microfono, fotocamera e autenticazione WebKit (la voce web può richiedere un bridge nativo in un aggiornamento successivo).
- iPhone e iPad: dimensioni, safe area, orientamento, lettura accessibile.
- Icona originale riutilizzata: verificare resa a 1024 px, sostituire con il master ad alta risoluzione per la distribuzione.

## CarPlay: fase successiva

La presenza di un target iOS non abilita automaticamente CarPlay. Consultare le categorie e gli entitlement aggiornati di Apple: https://developer.apple.com/carplay/ . Richiedere l'entitlement appropriato per l'esperienza vocale, usare template CarPlay autorizzati e implementare una scena e una sessione audio native dopo l'approvazione. Non mostrare la WebView o video di sorveglianza durante la guida. Non inserire entitlement non concessi.

Per ora nessuna scena CarPlay, nessuna autorizzazione speciale, nessun accesso push o Face ID e nessuna modifica al server. L'obiettivo di questa fase è compilare e provare il contenitore iOS senza compromettere l'app esistente.
