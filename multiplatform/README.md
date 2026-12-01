# Casa Di Mieri 3.0 — base multipiattaforma

Anteprima di sviluppo, separata da Tizen. Nessuna credenziale, IP personale o token incluso.

## Android TV
Progetto nativo Java con WebView (Android 8+). Configurare il collegamento HTTPS oppure HTTP verso un indirizzo IP privato IPv4 sulla propria LAN; per la prima prova si può utilizzare il percorso /local/casa-di-mieri-tv-v03/tv-230.html già usato su Samsung. Il server e la pagina devono essere realmente raggiungibili. Non aggirare errori TLS. Il launcher espone Casa, Indietro e Impostazioni con navigazione D-pad. Le API specifiche Tizen non vengono emulate. Non si presume funzionamento delle app TV, microfono, video o notifiche finché non collaudati.

Build: JDK 17, Gradle 8.9, Android SDK 35. Dalla directory android: gradle :app:assembleDebug. APK debug per test personale, non firmato per produzione.

## iPhone / iPad
Copiare il contenuto della cartella pwa in /config/www/cdm-mobile/ su Home Assistant, senza modificare i file Tizen. Aprire /local/cdm-mobile/ tramite HTTPS sullo stesso host Home Assistant (ad esempio Nabu Casa) e aggiungere alla schermata Home da Safari. L'app è un launcher touch configurabile verso percorsi dello stesso host: non implementa ancora le singole dashboard né le notifiche push. Impostare solo i percorsi effettivamente presenti. Le pagine HA conservano il proprio modello di autenticazione; il service worker memorizza esclusivamente i file statici del launcher e non dati di casa.

## Verifica
Il workflow di anteprima controlla i file JS e produce un APK debug. Il collaudo su iPhone e Android TV è separato. Non unire a main prima dei test. Nessun aggiornamento automatico della Samsung.
