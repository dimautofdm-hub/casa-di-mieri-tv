# Mobile B10 – aggiornamenti HA nelle notifiche (337)

Nella sezione Notifiche compare il pannello "Aggiornamenti Home Assistant" quando ci sono update.* disponibili (letti via /api/template ogni 60 s). Si possono selezionare e installare con un solo comando: l app avvia script.aggiornamenti_installa, che li installa uno alla volta (Core/OS/Supervisor per ultimi) e manda l esito su Telegram. Il badge della campanella conta anche gli aggiornamenti.
