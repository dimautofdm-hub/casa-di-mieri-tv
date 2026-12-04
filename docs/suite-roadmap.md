# Casa Di Mieri Suite — alpha

- iPhone/iPad: client nativo REST con token Keychain, preferiti e Assist testuale, oppure modalità web personalizzata.
- Android e Android TV: primo contenitore nativo WebView HTTPS configurabile; dashboard HA standard senza componenti aggiuntivi, interfaccia comune opzionale.
- Samsung: pacchetto Tizen universale indipendente dal launcher della casa; indirizzo HTTPS configurabile e layout condiviso opzionale.
- Profilo JSON v1: nome, preferiti, agente. Import/export manuale su iOS e dashboard comune, utilizzabile via Android e Samsung. Nessun dato sensibile di autenticazione nel profilo. Sincronizzazione automatica ancora da progettare.
- Dashboard comune: modulo statico opzionale da ospitare su ciascun Home Assistant, REST sulla stessa origine, token solo in memoria, ricerca, luci e interruttori, Assist testuale.
- Pacchetti beta: IPA non firmato, APK debug, WGT non firmato e ZIP web. Workflow distinti, niente modifiche alle release correnti. Verificare build, compatibilità, installazione, accesso, controlli, telecomandi e disconnessione su dispositivi reali prima di pubblicare.
- Prossimo: OAuth, visualizzazione per aree, videocamere, gestione clima/energia, microfono e notifiche native, design TV con navigazione direzionale completa, sincronizzazione per abitazione. CarPlay/Android Auto soggetti alle rispettive regole.
