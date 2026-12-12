# Casa Di Mieri — app iPhone nativa

Guscio nativo in Swift che apre la web app mobile (`/local/cdm-mobile/`) servita da Home Assistant e aggiunge:

- **Face ID** all'apertura e dopo 60 secondi in background
- **Siri e Comandi**: "Ehi Siri, chiedi a Casa Di Mieri" → domanda all'agente conversazionale di Home Assistant
- impostazioni native (tieni premuto con **due dita** sulla schermata per riaprirle)

## Come si ottiene l'app

1. Ogni push su `ios/` nel branch `ios-app` avvia il workflow **App iPhone (IPA non firmata)** in GitHub Actions.
2. A fine build, scarica l'artifact **CasaDiMieri-ipa** e scompatta lo zip: dentro c'è `CasaDiMieri.ipa`.
3. Installa con **Sideloadly** su Windows (iPhone collegato via cavo, Apple ID gratuito).
4. Sull'iPhone: Impostazioni → Generali → VPN e gestione dispositivi → autorizza il tuo Apple ID.
   Su iOS 16+ serve anche Impostazioni → Privacy e sicurezza → **Modalità sviluppatore** attiva.

Con l'Apple ID gratuito l'app va reinstallata ogni 7 giorni (Sideloadly può farlo in automatico via WiFi).

## Primo avvio

- Inserisci l'indirizzo **https** di Home Assistant (lo stesso che usi fuori casa).
- Fai il login di Home Assistant nella pagina: la sessione viene copiata nel Portachiavi e usata da Siri.
- Prova Siri dalle impostazioni con il pulsante "Prova Siri".

## Limiti

- Niente notifiche push con l'Apple ID gratuito: le notifiche restano quelle dell'app Home Assistant.
- I widget arriveranno nella fase 2.
