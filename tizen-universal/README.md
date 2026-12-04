# Samsung TV universale — alpha 0.1

Pacchetto indipendente dalla versione TV di casa, identificatore applicazione distinto. Configurazione HTTPS inserita da telecomando, nessun indirizzo predefinito. Può aprire la dashboard standard HA oppure quella universale in shared/web. La navigazione remota e l'autenticazione dipendono da firmware, browser Tizen, certificati e policy applicative: ancora da collaudare su TV reale. Non si installa come launcher di sistema.

`python3 tizen-universal/build.py` genera WGT **non firmato**. Per l'installazione occorrono Tizen Studio, certificato autore/distributore appropriato e modalità sviluppatore della TV. La pubblicazione Samsung richiede certificazione. L'accesso HTTPS a host configurabili è necessario per una app universale; la pagina di configurazione non raccoglie credenziali. Il logo definitivo e la verifica delle regole Tizen sono da completare.
