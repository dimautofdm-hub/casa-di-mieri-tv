# Profilo comune Casa Di Mieri

Formato JSON versione 1: nome della casa, preferiti e agente Assist. Non contiene server, token, password o immagini. Non è un servizio cloud e non è una sincronizzazione automatica.

Ogni dispositivo collega separatamente il proprio Home Assistant. Il profilo va importato soltanto su dispositivi che accedono alla stessa abitazione: gli identificativi delle entità possono rivelare informazioni personali e non sono necessariamente uguali su altri server. Il profilo resta sul dispositivo.

La dashboard universale è in `shared/web/`: può essere servita dallo stesso Home Assistant copiando i suoi tre file in `/config/www/cdm-universal/`. Aprire `https://<server>/local/cdm-universal/index.html`. Richiede HTTPS valido e un token dedicato per la beta, tenuto solo in memoria. Non richiede CORS né un backend condiviso. La dashboard ufficiale di Home Assistant resta sempre utilizzabile senza installare questo modulo.
