# HA SIP INTERCOM

Integrazione per videocitofoni SIP in Home Assistant.

Si registra come client SIP sul videocitofono (o su qualsiasi server SIP) e
permette di vedere, ascoltare e parlare con chi è alla porta dalla dashboard di
Home Assistant e dall'app Companion. Audio e video viaggiano dentro la connessione
di Home Assistant, quindi funziona in casa e da fuori con lo stesso indirizzo che
usi già.

> Basata su [hass-sip](https://github.com/eigger/hass-sip) di eigger (licenza
> MIT). Il dominio dell'integrazione è `sip`.

## Funzioni

- **Chiamate** in entrata e in uscita, con audio nei due sensi (G.722, PCMU, PCMA).
- **Video H.264** della chiamata, con passaggio automatico alle immagini JPEG sui
  browser che non lo supportano.
- **Anteprima video durante lo squillo**: vedi chi è alla porta prima di rispondere.
- **Notifiche sul telefono** con i pulsanti Rispondi e Rifiuta.
- **Apriporta** dalla card, da un pulsante o da un'automazione.
- **Registrazione automatica** delle chiamate, da rivedere direttamente nella card.
- **Non disturbare**: un interruttore che rifiuta subito le chiamate in arrivo,
  senza suoneria, notifica né registrazione.
- **Un dispositivo alla volta**: mentre qualcuno usa la linea, le altre card
  mostrano "Occupato".

## Requisiti

- Un account SIP sul videocitofono o sul server SIP.
- Home Assistant aperto in **HTTPS**, sia in casa sia da fuori: i browser permettono
  il microfono solo sulle pagine sicure.
- `default_config:` in `configuration.yaml` (c'è già, se non l'hai tolto): carica la
  libreria usata per registrare e per le immagini JPEG.

## Installazione

**Con HACS**

1. HACS → menu con i tre puntini → **Repository personalizzati**.
2. Aggiungi `https://github.com/odoricof/HA-SIP-INTERCOM`, tipo **Integrazione**.
3. Installa **HA SIP INTERCOM** e riavvia Home Assistant.

**A mano**: copia `custom_components/sip` nella cartella `custom_components` della
configurazione di Home Assistant e riavvia.

## Configurazione

In **Impostazioni → Dispositivi e servizi → Aggiungi integrazione** scegli
**HA SIP INTERCOM** e inserisci server SIP, nome utente e password dell'account.

Tutto il resto si imposta con il pulsante **Configura** dell'integrazione.

### Notifiche e audio

Puoi attivare le notifiche, scegliere la pagina che si apre toccando Rispondi ed
escludere singoli telefoni. Il codec audio va lasciato su **Automatico**: cambialo
solo se l'audio funziona in una sola direzione.

### Posto esterno

- **Utente SIP del posto esterno**: quello chiamato da **Attiva video** e a cui
  viene inviato il comando apriporta.
- **Nome del posto esterno**: mostrato al posto del numero nella card, nelle
  notifiche e nello storico, quando chi chiama è l'utente indicato sopra.

### Apriporta

Ci sono due metodi:

- **SIP MESSAGE (CUSTOM)**: per i videocitofoni BPT. Il videocitofono
  conferma di averlo ricevuto.
- **Chiamata+DTMF (Universale)**: per gli altri videocitofoni. Chiama il posto
  esterno e invia il **codice DTMF**. Non c'è conferma: "porta aperta" significa solo
  che il codice è stato inviato.

Se imposti un codice DTMF anche con il primo metodo, viene usato come riserva quando
il videocitofono rifiuta il messaggio o non risponde.

### Registrazioni

L'interruttore **Registra chiamate** accende e spegne la registrazione. Ogni chiamata
viene salvata in `.mp4` dal primo squillo alla fine, con o senza risposta, con il
video e la voce del visitatore (la tua non viene registrata).

I file finiscono nella cartella `intercom` di **Media** e vengono eliminati dopo 30
giorni. Puoi cambiare sia la cartella sia i giorni (`0` = conserva sempre). Gli altri
file presenti nella cartella non vengono toccati.

Se cambi cartella, scegline una dentro **Media**, altrimenti la card non può mostrare i
filmati. Sposta a mano quelli già registrati: nella vecchia cartella non si vedono più
nella card e non vengono eliminati alla scadenza.

## Card

Aggiungi **SIP WebRTC** dall'editor della dashboard, dove trovi tutte le opzioni. Con
un solo videocitofono non serve impostare nulla:

```yaml
type: custom:sip-webrtc-card
```

## Automazioni

- L'azione `sip.open_door` apre la porta con il metodo scelto.
- Gli eventi `sip_recording_started` (con il nome del file) e `sip_recording_stopped`
  segnalano l'inizio e la fine di una registrazione, per esempio per ricevere una
  notifica.

## Limiti noti

- Su Android l'audio della chiamata esce sempre dal vivavoce e i tasti del volume
  regolano la suoneria: una pagina web non può cambiarlo, serve il supporto dell'app
  Companion.

## Licenza

MIT, vedi [LICENSE](LICENSE).
