# Android / Android TV — alpha 0.1

Progetto Android nativo Java con WebView per smartphone, tablet e Android TV (icona nel launcher Leanback). Nessuna dipendenza dalla rete della casa di riferimento. Selezionare un indirizzo HTTPS valido: la dashboard ufficiale Home Assistant funziona senza componenti aggiuntivi, oppure utilizzare la dashboard universale ospitata sul proprio HA come indicato in shared/README.md. Le funzioni D-pad della dashboard condivisa usano controlli HTML focalizzabili; la navigazione sul televisore è ancora da provare.

La WebView usa storage persistente, rifiuta traffico HTTP, non espone bridge JavaScript e non ignora errori TLS. Il cambio di origine o lo scollegamento elimina i dati WebView dell'app. L'alpha non ha push, voce nativa, live video nativo, discovery locale o Android Auto. Le pagine web possono fornire alcune di queste funzioni, ma vanno collaudate. Non sostituisce il launcher di sistema.

Build: JDK 17, Android SDK 35, Gradle 8.9, eseguire `gradle -p android :app:assembleDebug`. Il debug APK è per test; per distribuzione stabile occorre una chiave di firma propria e verificare requisiti Android correnti. Non pubblicare chiavi nel repository.
