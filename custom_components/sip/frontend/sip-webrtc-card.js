/* Card "sip-webrtc-card": parla, ascolta e guarda una chiamata SIP dal browser.
 *
 * type: custom:sip-webrtc-card
 * media_player: media_player.xxx         (facoltativo: con un solo videocitofono la card lo trova da sola)
 * entry_id: <id della voce SIP>          (facoltativo: di norma la card lo ricava da sola dal media_player)
 * number: "100"                          (facoltativo: numero da comporre; se manca si usa il posto esterno impostato nelle opzioni dell'integrazione)
 * name: Videocitofono                    (facoltativo)
 * video: true                            (facoltativo, mostra il video della chiamata SIP; false per solo audio)
 * fps: 15                               (facoltativo: solo per il ripiego JPEG; in H.264 si usa il framerate del videocitofono)
 * video_mode: auto                      (facoltativo: auto = H.264 se il browser lo decodifica, altrimenti immagini; h264 o jpeg per forzare)
 * ring: true                             (facoltativo, suoneria nel browser sulle chiamate in arrivo; false per disattivarla)
 * popup: true                            (facoltativo, a chiamata in arrivo apre da sola la pagina con questa card; false per disattivarlo)
 * preview: true                          (facoltativo, mostra il video mentre squilla, prima di rispondere; false per disattivarlo)
 * auto_view: false                       (facoltativo, aprendo la card senza chiamate parte da sola l'autoinserimento; a fine chiamata torna nera)
 *                                         (l'apriporta e il suo metodo si impostano nelle opzioni dell'integrazione)
 * recorder: true                         (facoltativo, mostra in fondo il videoregistratore delle chiamate; false per nasconderlo)
 *                                         (la cartella si imposta nelle opzioni dell'integrazione)
 * width: 100                             (facoltativo, larghezza della card in percentuale: 100 = larga quanto la finestra video; valori piu' bassi scalano tutto, card e pulsanti, proporzionalmente)
 * align: center                          (facoltativo, allineamento quando width < 100: center, left, right)
 *
 * Tutte queste opzioni si possono impostare anche dall'editor visuale della card (non solo da YAML).
 *
 * Schermo video sempre visibile (nero senza chiamata), con angoli arrotondati.
 * Sotto, una riga di pulsanti "tile" (icona grande + etichetta): 2 pulsanti a
 * riposo e in conversazione, 3 quando c'e' il rosso centrale. Verde a sinistra,
 * rosso al centro (solo quando serve), apriporta sempre a destra (chiave):
 *   in attesa        -> Attiva video (occhio) | -- | Apriporta
 *   chiamata arrivo  -> Rispondi (cornetta su) | Rifiuta (cornetta giu) | Apriporta
 *   in conversazione -> Termina (cornetta giu) | -- | Apriporta
 * L'apriporta chiama l'azione sip.open_door: tutta la logica (comando OPEN_DOOR,
 * ripiego su chiamata+DTMF, indirizzi e codice) sta nell'integrazione.
 *
 * Audio e video viaggiano dentro il WebSocket di Home Assistant (niente WebRTC):
 * funzionano quindi anche da fuori casa, attraverso il tunnel.
 * Il microfono funziona solo se Home Assistant e' aperto in HTTPS.
 * Il video H.264 e' inoltrato cosi' com'e' e decodificato dal browser (fluido, leggero); se il browser
 * non lo sa fare la card passa da sola alle immagini JPEG (fps). Si vede a chiamata in corso e,
 * se il videocitofono lo manda, anche mentre squilla (anteprima, senza audio).
 */
const MIC_BLOCK_SECONDS = 0.04;
const POPUP_KEY = "sip-webrtc-card-page";
// Icone Material Design (24x24). La cornetta sollevata e' quella di "phone" ruotata
// per stare inclinata come sui videocitofoni (bassa a sinistra, alta a destra).
const MDI_PHONE =
  "M6.62,10.79C8.06,13.62 10.38,15.94 13.21,17.38L15.41,15.18C15.69,14.9 16.08,14.82 16.43,14.93C17.55,15.3 18.75,15.5 20,15.5A1,1 0 0,1 21,16.5V20A1,1 0 0,1 20,21A17,17 0 0,1 3,4A1,1 0 0,1 4,3H7.5A1,1 0 0,1 8.5,4C8.5,5.25 8.7,6.45 9.07,7.57C9.18,7.92 9.1,8.31 8.82,8.59L6.62,10.79Z";
const ICONS = {
  key: '<path d="M7,14A2,2 0 0,1 5,12A2,2 0 0,1 7,10A2,2 0 0,1 9,12A2,2 0 0,1 7,14M12.65,10C11.83,7.67 9.61,6 7,6A6,6 0 0,0 1,12A6,6 0 0,0 7,18C9.61,18 11.83,16.33 12.65,14H17V18H21V14H23V10H12.65Z"/>',
  eye: '<path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z"/>',
  answer: `<path transform="rotate(100 12 12)" d="${MDI_PHONE}"/>`,
  hangup: '<path d="M12,9C10.4,9 8.85,9.25 7.4,9.72V12.82C7.4,13.22 7.17,13.56 6.84,13.72C5.86,14.21 4.97,14.84 4.17,15.57C4,15.75 3.75,15.86 3.5,15.86C3.2,15.86 2.95,15.74 2.77,15.56L0.29,13.08C0.11,12.9 0,12.65 0,12.38C0,12.1 0.11,11.85 0.29,11.67C3.34,8.77 7.46,7 12,7C16.54,7 20.66,8.77 23.71,11.67C23.89,11.85 24,12.1 24,12.38C24,12.65 23.89,12.9 23.71,13.08L21.23,15.56C21.05,15.74 20.8,15.86 20.5,15.86C20.25,15.86 20,15.75 19.82,15.57C19.03,14.84 18.14,14.21 17.16,13.72C16.83,13.56 16.6,13.22 16.6,12.82V9.72C15.15,9.25 13.6,9 12,9Z"/>',
  rewind: '<path d="M11.5,12L20,18V6M11,18V6L2.5,12L11,18Z"/>',
  forward: '<path d="M13,6V18L21.5,12M4,18L12.5,12L4,6V18Z"/>',
  play: '<path d="M8,5.14V19.14L19,12.14L8,5.14Z"/>',
  stop: '<path d="M18,18H6V6H18V18Z"/>',
};

// Apertura automatica: il file della card viene caricato da Home Assistant su ogni pagina,
// quindi qui si controlla ogni secondo se c'e' una chiamata in arrivo e, se l'app e' in
// primo piano, si passa alla pagina dove sta la card (Rispondi/Rifiuta).
function sipIsDesktop() {
  return !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "");
}

function sipDesktopNotify(caller) {
  // Avviso del sistema operativo sul PC; serve il permesso dato dal pulsante della card.
  if (typeof Notification !== "function" || Notification.permission !== "granted") return;
  try {
    const n = new Notification("Videocitofono", {
      body: caller ? `Chiamata in arrivo da ${caller}` : "Chiamata in arrivo",
      tag: "sip-incoming-call",
      requireInteraction: true,
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    setTimeout(() => n.close(), 45000);
  } catch (err) {
    /* browser che non permette l'avviso: resta la sola apertura della pagina */
  }
}

function sipPopupWatcher() {
  if (window.__sipWebrtcWatcher) return;
  window.__sipWebrtcWatcher = true;
  let handled = false;
  setInterval(() => {
    try {
      const ha = document.querySelector("home-assistant");
      const states = ha && ha.hass && ha.hass.states;
      if (!states) return;
      const lineId = Object.keys(states).find(
        (id) =>
          id.startsWith("media_player.") &&
          states[id].state === "on" &&
          states[id].attributes.media_title === "Incoming call"
      );
      if (!lineId) {
        handled = false;
      } else if (!handled) {
        handled = true;
        const path = localStorage.getItem(POPUP_KEY);
        if (path && window.location.pathname !== path) {
          window.history.pushState(null, "", path);
          window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        }
        // Scheda del browser in secondo piano (tipicamente sul PC): avviso del sistema.
        if (path && document.visibilityState !== "visible") {
          sipDesktopNotify(states[lineId].attributes.media_artist || "");
        }
      }
    } catch (err) {
      /* si riprova al prossimo secondo */
    }
  }, 1000);
}
sipPopupWatcher();
const MIC_WORKLET = `
class SipMic extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("sip-mic", SipMic);
`;

class SipWebrtcCard extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._state = "idle";
    // L'autoinserimento automatico parte una volta per apertura della card.
    this._autoViewStarted = false;
    // Sessione corrente: true solo se nata rispondendo a una chiamata (Rispondi),
    // false per il "Guarda". Serve a decidere cosa fare quando la card si chiude.
    this._sessionIsCall = false;
    // Gettone che identifica chi tiene la "linea". E' legato al DISPOSITIVO
    // (browser), non alla singola finestra: cosi' due finestre dello stesso PC
    // si riconoscono e l'ultima aperta subentra, invece di vedersi "occupate".
    if (!this._owner) {
      this._owner = this._deviceOwner();
    }
    // Videoregistratore: elenco e selezione delle registrazioni.
    if (this._recList === undefined) {
      this._recList = [];
      this._recSel = -1;
      this._recFetched = false;
      this._recLoadedAt = 0;
      this._recPlaying = false;
    }
    this._rememberPage();
    this._render();
  }

  _canAskNotify() {
    return (
      this._config.popup !== false &&
      sipIsDesktop() &&
      typeof Notification === "function" &&
      Notification.permission === "default"
    );
  }

  _rememberPage() {
    // Ricorda la pagina dove sta la card: a chiamata in arrivo ci si va da soli.
    try {
      if (this._config.popup === false) localStorage.removeItem(POPUP_KEY);
      else localStorage.setItem(POPUP_KEY, window.location.pathname);
    } catch (err) {
      /* senza memoria locale niente apertura automatica */
    }
  }

  // Gettone del dispositivo (condiviso da tutte le finestre/schede dello stesso
  // browser tramite localStorage). Browser o dispositivi diversi -> gettoni
  // diversi -> restano "occupati" a vicenda, come deve essere.
  _deviceOwner() {
    const KEY = "sip_intercom_device_id";
    try {
      let v = window.localStorage.getItem(KEY);
      if (!v) {
        v = Math.random().toString(36).slice(2) + Date.now().toString(36);
        window.localStorage.setItem(KEY, v);
      }
      return v;
    } catch (e) {
      // localStorage non disponibile: ripiego su un gettone per-finestra.
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    this._resolveEntities(hass);
    const st = hass.states[this._config.media_player];
    const incoming = !!st && st.state === "on" && st.attributes.media_title === "Incoming call";
    const caller = incoming ? st.attributes.media_artist || "" : "";
    if (incoming !== this._incoming || caller !== this._caller) {
      this._incoming = incoming;
      this._caller = caller;
      if (incoming) {
        if (this._recPlaying) this._recStopPlayback();
        this._recSel = -1;
      }
      if (this._state === "idle") this._render();
    }
    // "Occupato": un altro dispositivo tiene la linea.
    const busyOther = this._busyOther();
    if (busyOther !== this._busy) {
      this._busy = busyOther;
      if (this._state === "idle") this._render();
    }
    // Stato online del server: se cambia, aggiorna il badge a riposo.
    const online = this._online();
    if (online !== this._onlineState) {
      this._onlineState = online;
      if (this._state === "idle") this._render();
    }
    this._syncPreview();
    this._maybeAutoView();
  }

  // Vero se la linea del videocitofono e' tenuta da un'altra card (non questa).
  _busyOther() {
    const c = this._config;
    const st = c && c.media_player && this._hass && this._hass.states[c.media_player];
    const a = st && st.attributes;
    return !!(a && a.line_in_use && a.line_owner && a.line_owner !== this._owner);
  }

  // Stato online del videocitofono/server (registrazione SIP). Se l'integrazione
  // non espone ancora "registered", ripiega sulla disponibilita' dell'entita'.
  _online() {
    const c = this._config;
    const st = c && c.media_player && this._hass && this._hass.states[c.media_player];
    if (!st || st.state === "unavailable") return false;
    const reg = st.attributes ? st.attributes.registered : undefined;
    return reg === undefined ? true : !!reg;
  }

  // Mostra un badge temporaneo (es. "Porta aperta") per 2 secondi, poi torna
  // allo stato normale (Live o Online).
  _flashBadge(label, cls) {
    this._flashLabel = label;
    this._flashCls = cls || "green";
    this._flashUntil = Date.now() + 2000;
    if (this._flashTimer) clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      this._flashTimer = null;
      this._flashUntil = 0;
      this._render();
    }, 2000);
    this._render();
  }

  // Autoinserimento automatico all'apertura della card (opzione auto_view).
  // Parte una sola volta per apertura, solo se non c'e' una chiamata, la card
  // e' visibile e non e' gia' attiva. A fine chiamata resta nera (non ri-parte).
  _maybeAutoView() {
    const c = this._config;
    if (
      !c.auto_view ||
      this._autoViewStarted ||
      this._state !== "idle" ||
      this._incoming ||
      this._busyOther() ||
      !c.media_player ||
      !c.entry_id ||
      (typeof document !== "undefined" && document.visibilityState === "hidden")
    ) {
      return;
    }
    this._autoViewStarted = true;
    this._connect(false);
  }

  // La card trova da sola il media_player (l'unico del videocitofono) e l'entry_id,
  // cosi' nel YAML non serve indicarli. Si possono comunque forzare.
  _resolveEntities(hass) {
    const c = this._config;
    if (!c.media_player) {
      const found = Object.keys(hass.states).filter(
        (id) =>
          id.startsWith("media_player.") &&
          hass.states[id].attributes &&
          hass.states[id].attributes.sip_state !== undefined
      );
      if (found.length === 1) c.media_player = found[0];
    }
    const st = c.media_player && hass.states[c.media_player];
    if (!c.entry_id && st && st.attributes && st.attributes.entry_id) {
      c.entry_id = st.attributes.entry_id;
    }
  }

  // -- anteprima: video mentre squilla, prima di rispondere -----------------
  _previewWanted() {
    const c = this._config;
    return (
      !!this._incoming && !!c.entry_id && this._state === "idle" &&
      c.video !== false && c.preview !== false
    );
  }

  _syncPreview() {
    // Un solo tentativo per ogni chiamata in arrivo.
    if (!this._incoming) this._previewTried = false;
    if (this._previewWanted()) {
      if (!this._previewUnsub && !this._previewStarting && !this._previewTried) this._startPreview();
    } else if (this._state === "idle" && (this._previewUnsub || this._previewStarting || this._inPreview)) {
      // Ha smesso di squillare (rifiutata, risposta altrove o chiusa): via l'anteprima.
      this._stopPreview(true);
    }
  }

  _resetVideoState() {
    this._vmode = "";
    this._h264Ok = false;
    this._needKey = true;
    // Con il decodificatore ancora aperto i tempi continuano a crescere.
    if (!this._decoder) this._ts = 0;
  }

  async _startPreview() {
    const c = this._config;
    this._previewTried = true;
    this._previewStarting = true;
    const token = (this._previewToken = (this._previewToken || 0) + 1);
    this._resetVideoState();
    this._inPreview = true;
    try {
      const unsub = await this._hass.connection.subscribeMessage((ev) => this._onPreviewEvent(ev), {
        type: "sip/stream",
        entry_id: c.entry_id,
        video: true,
        ...(c.fps ? { fps: Math.min(25, Math.max(1, Number(c.fps))) } : {}),
        video_mode: this._wantedMode(),
        wait_for_call: 8,
        preview: true,
      });
      if (token !== this._previewToken) {
        // Nel frattempo l'anteprima non serve piu'.
        try {
          unsub();
        } catch (err) {
          /* gia' chiusa */
        }
        return;
      }
      this._previewUnsub = unsub;
    } catch (err) {
      // Nessuna anteprima (il videocitofono non la manda): resta la sola suoneria.
      if (token === this._previewToken) this._inPreview = false;
    } finally {
      if (token === this._previewToken) this._previewStarting = false;
    }
  }

  _stopPreview(hide) {
    this._previewToken = (this._previewToken || 0) + 1;
    this._previewStarting = false;
    this._inPreview = false;
    if (this._previewUnsub) {
      try {
        this._previewUnsub();
      } catch (err) {
        /* gia' chiusa */
      }
      this._previewUnsub = null;
    }
    if (hide) this._hideVideo();
  }

  _onPreviewEvent(ev) {
    if (!this._inPreview) return;
    if (ev.s) {
      this._vmode = ev.s.vm || "jpeg";
    } else if (ev.h) {
      this._onH264(ev);
    } else if (ev.v) {
      this._showFrame(ev.v);
    } else if (ev.e) {
      // Fine anteprima dal server: se si sta rispondendo il video resta finche' arriva quello della chiamata.
      this._previewUnsub = null;
      this._stopPreview(this._state === "idle");
    }
  }

  getCardSize() {
    return this._config && this._config.video === false ? 3 : 6;
  }

  _ensureSkeleton() {
    if (this._root) return;
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>
        .body { padding: 16px; }
        /* Titolo gestito dalla card (invece dell'header di ha-card, che ha
           un'interlinea alta): cosi' controlliamo la distanza dalla pillola. */
        .title { font-size: 24px; font-weight: 400; line-height: 1.2;
                 letter-spacing: -0.012em; margin: 0 0 10px;
                 color: var(--ha-card-header-color, var(--primary-text-color, #e7e8ea)); }
        /* Schermo video sempre visibile, nero (formato 4:3), inserito con un margine e angoli arrotondati. */
        #video { overflow: hidden; background: #000; aspect-ratio: 4 / 3; max-height: 70vh;
                 border-radius: 12px; margin-bottom: 14px; }
        #video canvas, #video img { display: block; width: 100%; height: 100%; object-fit: contain; background: #000; }
        /* Riga di pulsanti "tile": 2 colonne a riposo, 3 quando c'e' il rosso centrale. */
        .buttons { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        .btn { display: flex; flex-direction: column; align-items: center; justify-content: center;
               gap: 6px; width: 100%; height: 66px; padding: 0; border: 0; border-radius: 14px;
               cursor: pointer; color: var(--primary-text-color, #e7e8ea);
               -webkit-tap-highlight-color: transparent; }
        .btn svg { width: 26px; height: 26px; fill: currentColor; }
        .btn .lbl { font-size: 12px; line-height: 1; white-space: nowrap; }
        .btn:active { filter: brightness(1.18); }
        .btn:disabled { opacity: .5; cursor: default; }
        /* Pulsanti colorati in stile tile: sfondo tenue tinto, icona a colori, etichetta chiara. */
        .door { background: color-mix(in srgb, var(--primary-text-color, #e7e8ea) 8%, transparent); }
        .green { background: color-mix(in srgb, var(--success-color, #43a047) 22%, transparent); }
        .green svg { fill: var(--success-color, #43a047); }
        .red { background: color-mix(in srgb, var(--error-color, #db4437) 22%, transparent); }
        .red svg { fill: var(--error-color, #db4437); }
        /* Badge di stato: FUORI dallo schermo, in alto a sinistra, sopra il bordo. */
        /* ~1 mm tra pillola e schermo; ~3 mm (10px) tra titolo e pillola. */
        .badgebar { display: flex; align-items: center; margin-bottom: 4px; min-height: 0; }
        .badge { display: none; align-items: center; gap: 8px; max-width: 100%; box-sizing: border-box;
                 padding: 5px 12px; border-radius: 15px; background: rgba(255,255,255,0.06);
                 border: 1px solid rgba(255,255,255,0.14); color: var(--primary-text-color, #e7e8ea);
                 font-size: 13px; font-weight: 600; line-height: 1.2; }
        .badge.show { display: inline-flex; }
        .badge .dot { width: 9px; height: 9px; border-radius: 50%; background: #9aa0a6; flex: 0 0 auto; }
        .badge .lbl { overflow-wrap: anywhere; }
        .badge.green .dot { background: var(--success-color, #4caf50); }
        .badge.amber .dot { background: #ffb74d; }
        .badge.blue  .dot { background: var(--primary-color, #03a9f4); }
        .badge.red   .dot { background: var(--error-color, #f44336); }
        .badge.grey  .dot { background: #9aa0a6; }
        .link { display: block; margin: 8px auto 0; padding: 4px 8px; border: 0; background: none;
                color: var(--primary-color); cursor: pointer; font-size: .9rem; }
        /* Videoregistratore: cornice sottile (come la pillola) in fondo alla card. */
        .recgroup { margin-top: 12px; border: 1px solid rgba(255,255,255,0.14);
                    border-radius: 12px; padding: 8px 10px 10px; }
        .rechead { display: flex; align-items: center; margin-bottom: 8px; }
        .reclabel { flex: 1; margin-left: 2px; color: var(--secondary-text-color); font-size: 12px; }
        /* Data e ora della registrazione: in alto a destra, sulla riga del badge. */
        .rectime { margin-left: auto; color: var(--primary-text-color); font-size: 13px;
                   font-variant-numeric: tabular-nums; white-space: nowrap; }
        .recrow { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
      </style>
      <ha-card>
        <div class="body">
          <div class="title" id="title"></div>
          <div class="badgebar"><span class="badge" id="badge"><span class="dot"></span><span class="lbl" id="badgelbl"></span></span><span class="rectime" id="rectime"></span></div>
          <div id="video"></div>
          <div class="buttons" id="controls"></div>
          <div id="extra"></div>
          <div class="recgroup" id="recgroup" style="display:none">
            <div class="rechead">
              <span class="reclabel">Videoregistratore</span>
            </div>
            <div class="recrow" id="recrow"></div>
          </div>
        </div>
      </ha-card>`;
  }

  _button(id, cls, icon, label, disabled) {
    return `<button class="btn ${cls}" id="${id}" title="${label}" aria-label="${label}" ${
      disabled ? "disabled" : ""
    }><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg><span class="lbl">${label}</span></button>`;
  }

  // Aggiorna il badge di stato in alto a sinistra (vuoto = nascosto).
  _setBadge(label, cls) {
    const badge = this._root && this._root.getElementById("badge");
    if (!badge) return;
    if (label) {
      this._root.getElementById("badgelbl").textContent = label;
      badge.className = "badge show " + (cls || "grey");
    } else {
      badge.className = "badge";
    }
  }

  // Larghezza della card in percentuale della finestra (100 = piena), centrata
  // o allineata secondo "align". I pulsanti e il video seguono questa larghezza.
  _applySize() {
    const ha = this._root && this._root.querySelector("ha-card");
    if (!ha) return;
    const w = Number(this._config.width);
    const scale = w >= 10 && w <= 100 ? w / 100 : 1;
    // "100%" = larghezza naturale della finestra video (il video e' limitato a
    // 70vh d'altezza, quindi 4/3 di quella in larghezza; +32px del padding della
    // card). Cosi' i pulsanti non superano mai la finestra del video. La
    // percentuale piu' bassa scala tutto (video + pulsanti) proporzionalmente.
    const full = "min(100%, 70vh * 4 / 3 + 32px)";
    ha.style.width = scale < 1 ? `calc(${full} * ${scale})` : full;
    ha.style.maxWidth = "100%";
    const a = this._config.align || "center";
    ha.style.marginLeft = a === "left" ? "0" : "auto";
    ha.style.marginRight = a === "right" ? "0" : "auto";
  }

  _render(message) {
    this._ensureSkeleton();
    this._applySize();
    const c = this._config;
    if (!c.media_player) {
      // Nessun videocitofono trovato da solo (nessuno o piu' di uno): va indicato.
      this._root.getElementById("title").textContent = c.name || "Videocitofono";
      this._root.getElementById("controls").innerHTML = "";
      this._root.getElementById("video").style.display = "none";
      this._setBadge("Nessun videocitofono: indica 'media_player'", "red");
      return;
    }
    const busy = this._state === "connecting";
    const live = this._state === "live";
    const ringing = this._state === "idle" && !!this._incoming;
    // Un altro dispositivo tiene la linea: qui tutto bloccato ("Occupato").
    const occupied = this._state === "idle" && !ringing && this._busyOther();
    this._root.getElementById("title").textContent = c.name || "Videocitofono";
    // Riga di pulsanti: verde a sinistra, rosso al centro (solo quando serve),
    // apriporta sempre a destra.
    let left = "";
    let center = "";
    const right = this._button("door", "door", "key", "Apri porta", this._doorBusy || occupied);
    if (occupied) {
      // Occupato da un'altra card: pulsanti visibili ma disattivati.
      left = this._button("start", "green", "eye", "Attiva video", true);
    } else if (live || busy) {
      // In conversazione il rosso (Termina) va a sinistra.
      left = this._button("stop", "red", "hangup", "Termina");
    } else if (ringing) {
      left = this._button("answer", "green", "answer", "Rispondi", this._doorBusy);
      center = this._button("decline", "red", "hangup", "Rifiuta", this._doorBusy);
    } else {
      left = this._button("start", "green", "eye", "Attiva video", this._doorBusy);
    }
    const buttons = left + center + right;
    // Badge di stato (fuori dallo schermo, in alto a sinistra): solo info utili,
    // niente messaggi tecnici (richiesta microfono, collegamento audio...).
    const msg = (message || "").trim();
    const flashActive = this._flashUntil && Date.now() < this._flashUntil;
    let badgeLabel = "";
    let badgeCls = "grey";
    if (flashActive) { badgeLabel = this._flashLabel; badgeCls = this._flashCls; }
    else if (this._recPlaying) { badgeLabel = "Riproduzione"; badgeCls = "blue"; }
    else if (occupied) { badgeLabel = "Occupato"; badgeCls = "grey"; }
    else if (live) { badgeLabel = "Live"; badgeCls = "green"; }
    else if (busy) { badgeLabel = "Connessione\u2026"; badgeCls = "amber"; }
    else if (ringing) { badgeLabel = `Chiamata in arrivo${this._caller ? " \u00b7 " + this._caller : ""}`; badgeCls = "blue"; }
    else if (msg) { badgeLabel = msg; badgeCls = /errore|bloccat|non disponibile|non ricevut|nessun|https/i.test(msg) ? "red" : "grey"; }
    else { const on = this._online(); badgeLabel = on ? "Online" : "Offline"; badgeCls = on ? "green" : "grey"; }
    const controls = this._root.getElementById("controls");
    // 2 colonne a riposo/in conversazione, 3 quando c'e' anche il rosso centrale (chiamata in arrivo).
    controls.style.gridTemplateColumns = `repeat(${center ? 3 : 2}, 1fr)`;
    controls.innerHTML = buttons;
    this._root.getElementById("video").style.display = c.video === false ? "none" : "";
    this._setBadge(badgeLabel, badgeCls);
    const extra = this._root.getElementById("extra");
    extra.innerHTML =
      !live && !busy && this._canAskNotify()
        ? `<button class="link" id="notif">Attiva avvisi sul PC</button>`
        : "";
    const start = this._root.getElementById("start");
    const answer = this._root.getElementById("answer");
    const decline = this._root.getElementById("decline");
    const stop = this._root.getElementById("stop");
    const door = this._root.getElementById("door");
    const notif = this._root.getElementById("notif");
    if (notif) {
      notif.onclick = () => {
        Notification.requestPermission().then(() => this._render());
      };
    }
    if (door) door.onclick = () => this._openDoor();
    if (start) start.onclick = () => this._connect(false);
    if (answer) answer.onclick = () => this._connect(true);
    if (decline) decline.onclick = () => this._decline();
    if (stop) stop.onclick = () => this._stop();
    this._updateRing();
    this._renderRecorder();
    this._startClock();
    this._updateClock();
  }

  // -- apriporta --------------------------------------------------------------
  async _openDoor() {
    const c = this._config;
    if (this._doorBusy) return;
    if (this._busyOther()) {
      this._render();
      return;
    }
    // Tutta la logica (comando OPEN_DOOR, eventuale ripiego su chiamata+DTMF)
    // sta nell'integrazione: la card chiama l'azione e aspetta l'esito reale.
    this._doorBusy = true;
    // Niente badge "apertura" durante l'invio (sarebbe un lampo): disabilita solo
    // i pulsanti. La conferma compare quando arriva la risposta e resta 2 secondi.
    this._render();
    let ok = true;
    let errMsg = "";
    try {
      await this._hass.callService("sip", "open_door", { owner: this._owner }, { entity_id: c.media_player });
    } catch (err) {
      ok = false;
      errMsg = `Errore apriporta: ${(err && (err.message || err.error)) || err}`;
    }
    this._doorBusy = false;
    if (ok) this._flashBadge("Porta aperta", "green");
    else this._flashBadge(errMsg, "red");
  }

  _showFrame(b64) {
    if (this._state === "idle" && !this._inPreview) return;
    // L'immagine sta fuori dalla grafica che si ridisegna e compare solo quando
    // arriva il primo fotogramma (finche' non arriva, il riquadro resta nascosto).
    if (!this._videoEl) {
      this._videoEl = document.createElement("img");
      this._videoEl.alt = "";
    }
    this._videoEl.src = `data:image/jpeg;base64,${b64}`;
    const box = this._root && this._root.getElementById("video");
    if (box && !box.contains(this._videoEl)) box.replaceChildren(this._videoEl);
  }

  _b64(text) {
    const bin = atob(text);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  _wantedMode() {
    const m = this._config.video_mode;
    if (m === "jpeg") return "jpeg";
    const ok = typeof window.VideoDecoder === "function" && typeof window.EncodedVideoChunk === "function";
    return ok ? "h264" : "jpeg";
  }

  _askServer(extra) {
    try {
      const preview = this._inPreview && this._state !== "live";
      this._hass.connection.sendMessage({
        type: "sip/stream_video",
        entry_id: this._config.entry_id,
        ...(preview ? { preview: true } : {}),
        ...extra,
      });
    } catch (err) {
      /* collegamento caduto: lo gestisce la chiusura della chiamata */
    }
  }

  _fallbackJpeg() {
    // Il browser non sa decodificare questo video: si passa alle immagini JPEG.
    if (this._vmode !== "h264" || (this._state === "idle" && !this._inPreview)) return;
    this._closeDecoder();
    this._vmode = "jpeg";
    this._askServer({ mode: "jpeg", keyframe: true });
  }

  _closeDecoder() {
    const dec = this._decoder;
    this._decoder = null;
    this._decKey = null;
    if (dec && dec.state !== "closed") {
      try {
        dec.close();
      } catch (err) {
        /* gia' chiuso */
      }
    }
  }

  _onH264(ev) {
    if (this._vmode !== "h264") return;
    if (ev.c && this._decKey !== ev.d) {
      this._closeDecoder();
      try {
        const dec = new VideoDecoder({
          output: (frame) => this._draw(frame),
          error: () => {
            if (this._decoder !== dec) return;
            if (!this._h264Ok) {
              this._fallbackJpeg();
            } else {
              // errore in mezzo al flusso: si riparte dal prossimo fotogramma completo
              this._closeDecoder();
              this._needKey = true;
              this._askServer({ keyframe: true });
            }
          },
        });
        dec.configure({
          codec: ev.c,
          description: this._b64(ev.d),
          optimizeForLatency: true,
        });
        this._decoder = dec;
        this._decKey = ev.d;
        this._needKey = true;
      } catch (err) {
        this._fallbackJpeg();
        return;
      }
    }
    const dec = this._decoder;
    if (!dec || dec.state !== "configured") return;
    if (this._needKey && !ev.k) return; // si parte sempre da un fotogramma completo
    if (dec.decodeQueueSize > 10) {
      // il browser non regge: si salta fino al prossimo fotogramma completo
      this._needKey = true;
      this._askServer({ keyframe: true });
      return;
    }
    if (ev.k) this._needKey = false;
    try {
      dec.decode(
        new EncodedVideoChunk({
          type: ev.k ? "key" : "delta",
          timestamp: this._ts,
          data: this._b64(ev.h),
        })
      );
      this._ts += 40000;
    } catch (err) {
      this._needKey = true;
      this._askServer({ keyframe: true });
    }
  }

  _draw(frame) {
    try {
      if (this._state === "idle" && !this._inPreview) return;
      const box = this._root && this._root.getElementById("video");
      if (!box) return;
      if (!this._canvas) this._canvas = document.createElement("canvas");
      const cv = this._canvas;
      const w = frame.displayWidth || frame.codedWidth;
      const h = frame.displayHeight || frame.codedHeight;
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      cv.getContext("2d").drawImage(frame, 0, 0);
      this._h264Ok = true;
      if (!box.contains(cv)) box.replaceChildren(cv);
    } finally {
      frame.close();
    }
  }

  _hideVideo() {
    this._closeDecoder();
    this._canvas = null;
    this._h264Ok = false;
    this._needKey = true;
    this._ts = 0;
    this._vmode = "";
    if (this._videoEl) {
      this._videoEl.removeAttribute("src");
      this._videoEl = null;
    }
    const box = this._root && this._root.getElementById("video");
    if (box) box.replaceChildren();
  }

  _updateRing() {
    const want = !!this._incoming && this._state === "idle" && this._config.ring !== false;
    if (want && !this._ringTimer) {
      this._beep();
      this._ringTimer = setInterval(() => this._beep(), 3000);
    } else if (!want && this._ringTimer) {
      clearInterval(this._ringTimer);
      this._ringTimer = null;
    }
  }

  _audioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this._ctx) this._ctx = new Ctx();
    if (this._ctx.state === "suspended") this._ctx.resume();
    return this._ctx;
  }

  _beep() {
    // Suoneria semplice: due squilli. Il browser puo' bloccarla se la pagina non e' mai stata toccata.
    try {
      const ctx = this._audioContext();
      if (!ctx) return;
      [0, 0.6].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + offset;
        osc.frequency.value = 425;
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.setValueAtTime(0, t + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    } catch (err) {
      /* senza suoneria si va avanti lo stesso */
    }
  }

  _withTimeout(promise, ms, message) {
    let timer;
    const limit = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
  }

  async _connect(answering) {
    const c = this._config;
    if (!c.entry_id) {
      this._render("entry_id non disponibile: aggiorna l'integrazione o indicalo nella card");
      return;
    }
    if (this._busyOther()) {
      this._render("Occupato \u00b7 in uso su un altro dispositivo");
      return;
    }
    // Una registrazione in riproduzione lascia il posto alla chiamata/video,
    // e la selezione si azzera (mentre si guarda dal vivo parte l'orologio).
    this._recStopPlayback();
    this._recSel = -1;
    let called = false;
    // Ricorda se questa sessione e' una chiamata (Rispondi) o solo un "Guarda":
    // una chiamata resta attiva anche a card chiusa, il Guarda invece si chiude.
    this._sessionIsCall = !!answering;
    this._state = "connecting";
    this._render();
    try {
      // L'audio va attivato subito, dentro il gesto dell'utente, altrimenti il browser lo blocca.
      const ctx = this._audioContext();
      const media = navigator.mediaDevices;
      if (!ctx) throw new Error("audio non supportato da questo browser");
      if (!media || !media.getUserMedia) {
        throw new Error(
          window.isSecureContext
            ? "microfono non disponibile su questo dispositivo"
            : "microfono bloccato perche' la pagina non e' HTTPS. Apri Home Assistant con un indirizzo https://"
        );
      }
      this._stream = await this._withTimeout(
        media.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }),
        20000,
        "permesso del microfono non ricevuto. Controlla i permessi dell'app nelle impostazioni del telefono"
      );
      this._render();
      if (answering) {
        await this._hass.callService("sip", "answer", { owner: this._owner }, { entity_id: c.media_player });
        called = true;
      } else {
        // Numero dalla card se presente, altrimenti il posto esterno delle opzioni.
        const data = c.number
          ? { number: String(c.number), owner: this._owner }
          : { owner: this._owner };
        await this._hass.callService("sip", "dial", data, { entity_id: c.media_player });
        called = true;
      }
      this._rate = 0;
      // Con l'anteprima attiva il video continua: lo stato del decodificatore resta com'e'.
      if (!this._inPreview) this._resetVideoState();
      this._nextPlay = 0;
      this._micChunks = [];
      this._micLength = 0;
      this._render();
      // Audio e video della chiamata arrivano come messaggi dentro il WebSocket di Home Assistant.
      this._unsub = await this._withTimeout(
        this._hass.connection.subscribeMessage((ev) => this._onEvent(ev), {
          type: "sip/stream",
          entry_id: c.entry_id,
          owner: this._owner,
          video: c.video !== false,
          ...(c.fps ? { fps: Math.min(25, Math.max(1, Number(c.fps))) } : {}),
          video_mode: this._wantedMode(),
          wait_for_call: 15,
        }),
        40000,
        "nessuna risposta da Home Assistant"
      );
    } catch (err) {
      if (called) {
        try {
          await this._hass.callService("sip", "hangup", {}, { entity_id: c.media_player });
        } catch (e) {
          /* ignora */
        }
      }
      const code = String((err && err.code) || "");
      const em = String((err && (err.message || err.code)) || err);
      let shown;
      if (code === "line_busy" || /line_busy/i.test(em)) {
        // Linea tenuta da un'altra nostra card/dispositivo.
        shown = "Occupato \u00b7 in uso su un altro dispositivo";
      } else if (code === "call_failed") {
        // Il videocitofono ha rifiutato (603) o la chiamata e' finita prima di
        // connettersi: tipicamente e' occupato con un altro client SIP.
        if (em === "ring_timeout") shown = "Nessuna risposta";
        else shown = "Occupato";
      } else if (code === "not_in_call") {
        shown = "Videocitofono non raggiungibile";
      } else {
        shown = `Errore: ${em}`;
      }
      this._cleanup(shown);
    }
  }

  _onEvent(ev) {
    if (this._state === "idle") return;
    if (ev.s) {
      this._rate = Number(ev.s.rate) || 8000;
      const mode = ev.s.vm || "jpeg";
      if (this._inPreview) {
        // Arriva il video della chiamata: l'anteprima non serve piu' (il riquadro resta).
        this._stopPreview(false);
        if (mode !== this._vmode) this._closeDecoder();
      }
      this._vmode = mode;
      this._startMic();
      this._state = "live";
      this._render();
    } else if (ev.a) {
      this._play(ev.a);
    } else if (ev.h) {
      this._onH264(ev);
    } else if (ev.v) {
      this._showFrame(ev.v);
    } else if (ev.e) {
      this._cleanup("Chiamata terminata");
    }
  }

  _resample(input, from, to) {
    if (from === to) return input;
    const n = Math.max(1, Math.round((input.length * to) / from));
    const out = new Float32Array(n);
    const step = from / to;
    for (let i = 0; i < n; i++) {
      const pos = i * step;
      const k = Math.floor(pos);
      const frac = pos - k;
      const a = input[Math.min(k, input.length - 1)];
      const b = input[Math.min(k + 1, input.length - 1)];
      out[i] = a + (b - a) * frac;
    }
    return out;
  }

  _play(b64) {
    const ctx = this._ctx;
    if (!ctx || !this._rate) return;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
    const raw = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) raw[i] = pcm[i] / 32768;
    const samples = this._resample(raw, this._rate, ctx.sampleRate);
    const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buf.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    const now = ctx.currentTime;
    if (this._nextPlay < now + 0.02) {
      this._nextPlay = now + 0.12; // si e' svuotato il buffer: ne ricostruisce un poco
    } else if (this._nextPlay > now + 0.8) {
      return; // troppo in ritardo: scarta per riallinearsi
    }
    src.start(this._nextPlay);
    this._nextPlay += buf.duration;
  }

  async _startMic() {
    const ctx = this._ctx;
    if (!ctx || !this._stream || this._micNode) return;
    const source = ctx.createMediaStreamSource(this._stream);
    const mute = ctx.createGain();
    mute.gain.value = 0;
    mute.connect(ctx.destination);
    let node = null;
    try {
      if (ctx.audioWorklet && window.AudioWorkletNode) {
        const url = URL.createObjectURL(new Blob([MIC_WORKLET], { type: "application/javascript" }));
        await ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        node = new AudioWorkletNode(ctx, "sip-mic");
        node.port.onmessage = (e) => this._onMic(e.data);
      }
    } catch (err) {
      node = null;
    }
    if (!node) {
      // Browser vecchi: metodo piu' datato ma equivalente.
      node = ctx.createScriptProcessor(2048, 1, 1);
      node.onaudioprocess = (e) => this._onMic(new Float32Array(e.inputBuffer.getChannelData(0)));
    }
    if (this._state === "idle") return;
    source.connect(node);
    node.connect(mute);
    this._micSource = source;
    this._micNode = node;
  }

  _onMic(chunk) {
    if (this._state !== "live" || !this._rate) return;
    this._micChunks.push(chunk);
    this._micLength += chunk.length;
    const ctx = this._ctx;
    if (!ctx || this._micLength < ctx.sampleRate * MIC_BLOCK_SECONDS) return;
    const all = new Float32Array(this._micLength);
    let pos = 0;
    this._micChunks.forEach((part) => {
      all.set(part, pos);
      pos += part.length;
    });
    this._micChunks = [];
    this._micLength = 0;
    const low = this._resample(all, ctx.sampleRate, this._rate);
    const pcm = new Int16Array(low.length);
    for (let i = 0; i < low.length; i++) {
      pcm[i] = Math.max(-32768, Math.min(32767, Math.round(low[i] * 32767)));
    }
    const bytes = new Uint8Array(pcm.buffer);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    try {
      this._hass.connection.sendMessage({
        type: "sip/stream_audio",
        entry_id: this._config.entry_id,
        audio: btoa(bin),
      });
    } catch (err) {
      /* collegamento caduto: lo gestisce la chiusura della chiamata */
    }
  }

  async _decline() {
    this._stopPreview(true);
    try {
      await this._hass.callService("sip", "hangup", {}, { entity_id: this._config.media_player });
    } catch (err) {
      this._render(`Errore: ${err.message || err}`);
      return;
    }
    this._incoming = false;
    this._render("Chiamata rifiutata");
    this._clearStatusLater();
  }

  async _stop() {
    const c = this._config;
    try {
      await this._hass.callService("sip", "hangup", {}, { entity_id: c.media_player });
      await this._hass.callWS({ type: "sip/stream_close", entry_id: c.entry_id });
    } catch (err) {
      /* si chiude comunque */
    }
    this._cleanup("Chiamata terminata");
  }

  _clearStatusLater() {
    if (this._statusTimer) clearTimeout(this._statusTimer);
    this._statusTimer = setTimeout(() => {
      this._statusTimer = null;
      if (this._state === "idle" && !this._incoming && !this._doorBusy) {
        this._render("");
      }
    }, 2000);
  }

  _cleanup(message) {
    if (this._closeTimer) {
      clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
    this._sessionIsCall = false;
    this._stopPreview(false);
    if (this._unsub) {
      try {
        this._unsub();
      } catch (err) {
        /* gia' chiuso */
      }
      this._unsub = null;
    }
    if (this._micNode) {
      try {
        this._micNode.disconnect();
        if (this._micSource) this._micSource.disconnect();
      } catch (err) {
        /* gia' scollegato */
      }
      this._micNode.onaudioprocess = null;
      if (this._micNode.port) this._micNode.port.onmessage = null;
    }
    if (this._stream) this._stream.getTracks().forEach((t) => t.stop());
    this._micNode = null;
    this._micSource = null;
    this._stream = null;
    this._rate = 0;
    this._state = "idle";
    // Dopo una chiamata l'autoinserimento non riparte da solo (si riapre la card).
    this._autoViewStarted = true;
    // Videoregistratore: dopo una chiamata rileggi l'elenco, riparti dal piu' recente.
    if (!this._recPlaying) { this._recSel = -1; this._recFetched = false; }
    this._render(message);
    this._hideVideo();
    if (message) this._clearStatusLater();
  }

  // -- videoregistratore ------------------------------------------------------
  // Mostra/aggiorna la sezione in fondo. Visibile solo a riposo (niente
  // chiamata/anteprima/occupato) e solo se la card mostra il video.
  _renderRecorder() {
    const c = this._config;
    const grp = this._root && this._root.getElementById("recgroup");
    if (!grp) return;
    const show =
      c.recorder !== false && !!c.media_player && c.video !== false &&
      !this._incoming && !this._busyOther() && !this._sessionIsCall;
    grp.style.display = show ? "" : "none";
    if (!show) return;
    if (this._recNeedsRefresh()) this._recFetchList(); // non blocca il disegno
    const rew = this._button("rew", "door", "rewind", "Indietro", !this._recCanOlder());
    const play = this._recPlaying
      ? this._button("recplay", "green", "stop", "Stop", false)
      : this._button("recplay", "door", "play", "Play", false);
    const fw = this._button("recfw", "door", "forward", "Avanti", !this._recCanNewer());
    this._root.getElementById("recrow").innerHTML = rew + play + fw;
    const bRew = this._root.getElementById("rew");
    const bPlay = this._root.getElementById("recplay");
    const bFw = this._root.getElementById("recfw");
    if (bRew) bRew.onclick = () => this._recSelect(true);
    if (bPlay) bPlay.onclick = () => this._recToggle();
    if (bFw) bFw.onclick = () => this._recSelect(false);
  }

  _recNeedsRefresh() {
    return (
      !this._recFetched ||
      Date.now() - this._recLoadedAt > 30000 ||
      this._recFolderId() !== this._recLoadedFrom
    );
  }

  // Cartella scelta nelle opzioni dell'integrazione, letta dal media_player:
  // "" = cartella fuori da Media, undefined = dato non (ancora) disponibile.
  _recFolderId() {
    const st = this._hass && this._hass.states[this._config.media_player];
    return st && st.attributes ? st.attributes.recordings_media_id : undefined;
  }

  _recEmptyText() {
    return this._recFolderId() === "" ? "Cartella fuori da Media" : "Nessuna registrazione";
  }

  // Elenco delle registrazioni dalla cartella media dell'integrazione.
  _recFetchList() {
    if (this._recFetchPromise) return this._recFetchPromise;
    const folderId = this._recFolderId();
    if (folderId === undefined) return Promise.resolve();
    this._recFetchPromise = (async () => {
      try {
        const res = folderId
          ? await this._hass.callWS({
              type: "media_source/browse_media",
              media_content_id: folderId,
            })
          : null;
        const prevId = this._recList[this._recSel] && this._recList[this._recSel].id;
        const list = ((res && res.children) || [])
          .filter((ch) => ch && ch.can_play && ch.media_content_id)
          .map((ch) => ({
            id: ch.media_content_id,
            name: ch.title || "",
            start: this._recStartOf(ch.title || ""),
          }))
          // il nome inizia con data e ora: il piu' recente per primo
          .sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
        this._recList = list;
        this._recLoadedFrom = folderId;
        this._recFetched = true;
        this._recLoadedAt = Date.now();
        this._recSel = prevId ? list.findIndex((r) => r.id === prevId) : -1;
        this._renderRecorder();
      } catch (err) {
        // Non martellare in caso di errore (cartella sbagliata, niente permessi...).
        this._recList = [];
        this._recLoadedFrom = folderId;
        this._recFetched = true;
        this._recLoadedAt = Date.now();
        this._renderRecorder();
      }
    })().finally(() => {
      this._recFetchPromise = null;
    });
    return this._recFetchPromise;
  }

  _recCanOlder() {
    return this._recList.length === 0 || this._recSel < this._recList.length - 1;
  }

  _recCanNewer() {
    return this._recSel > 0;
  }

  _recCurrent() {
    if (this._recList.length === 0) return null;
    if (this._recSel < 0) this._recSel = 0;
    return this._recList[this._recSel];
  }

  // Indietro (piu' vecchia) / Avanti (piu' recente). Se sta gia' riproducendo,
  // passa subito al file scelto; altrimenti ne mostra solo data e ora.
  async _recSelect(older) {
    if (this._recNeedsRefresh()) await this._recFetchList();
    if (this._recList.length === 0) {
      this._flashBadge(this._recEmptyText(), "grey");
      return;
    }
    const wasPlaying = this._recPlaying;
    if (older) this._recSel = this._recSel < 0 ? 0 : Math.min(this._recSel + 1, this._recList.length - 1);
    else this._recSel = this._recSel < 0 ? 0 : Math.max(this._recSel - 1, 0);
    if (wasPlaying) {
      this._recPlay();
    } else {
      this._renderRecorder();
      this._updateClock();
    }
  }

  // Play: riproduce il file scelto (o il piu' recente). Se sta andando, ferma.
  async _recToggle() {
    if (this._recPlaying) {
      this._recStopPlayback();
      return;
    }
    if (this._recNeedsRefresh()) await this._recFetchList();
    if (this._recList.length === 0) {
      this._flashBadge(this._recEmptyText(), "grey");
      return;
    }
    this._recPlay();
  }

  async _recPlay() {
    const rec = this._recCurrent();
    if (!rec) {
      this._flashBadge(this._recEmptyText(), "grey");
      return;
    }
    // La registrazione ha la precedenza su "Attiva video": chiude il video live.
    if (this._state !== "idle") {
      this._recPlaying = true; // evita che _cleanup azzeri la selezione
      await this._stopWatchForPlayback();
    }
    try {
      const res = await this._hass.callWS({
        type: "media_source/resolve_media",
        media_content_id: rec.id,
        expires: 3600,
      });
      const url = res && res.url;
      if (!url) throw new Error("no_url");
      const video = this._recEnsureVideoEl();
      video.src = url;
      this._recPlaying = true;
      const play = video.play();
      if (play && play.catch) play.catch(() => {});
      this._updateClock();
      this._render();
    } catch (err) {
      this._recStopPlayback();
      this._flashBadge("Registrazione non disponibile", "red");
    }
  }

  _recEnsureVideoEl() {
    if (!this._recVideoEl) {
      const v = document.createElement("video");
      v.setAttribute("playsinline", "");
      v.playsInline = true;
      v.autoplay = true;
      v.controls = false;
      v.style.width = "100%";
      v.style.height = "100%";
      v.style.objectFit = "contain";
      v.style.background = "#000";
      v.onended = () => this._recOnFinished();
      this._recVideoEl = v;
    }
    const box = this._root && this._root.getElementById("video");
    if (box && !box.contains(this._recVideoEl)) box.replaceChildren(this._recVideoEl);
    return this._recVideoEl;
  }

  // Fine di un file: passa al successivo (piu' recente) fino all'ultimo.
  _recOnFinished() {
    if (this._recCanNewer()) {
      this._recSel = Math.max(this._recSel - 1, 0);
      this._recPlay();
    } else {
      this._recStopPlayback();
    }
  }

  _recStopPlayback() {
    const box = this._root && this._root.getElementById("video");
    if (this._recVideoEl) {
      try {
        this._recVideoEl.pause();
      } catch (e) {
        /* niente */
      }
      this._recVideoEl.removeAttribute("src");
      try {
        this._recVideoEl.load();
      } catch (e) {
        /* niente */
      }
      if (box && box.contains(this._recVideoEl)) box.replaceChildren();
    }
    const was = this._recPlaying;
    this._recPlaying = false;
    if (was) this._render();
  }

  // Chiude il video live ("Attiva video") senza badge, per lasciare il posto
  // alla registrazione. La selezione del videoregistratore resta.
  async _stopWatchForPlayback() {
    const c = this._config;
    try {
      await this._hass.callService("sip", "hangup", {}, { entity_id: c.media_player });
      await this._hass.callWS({ type: "sip/stream_close", entry_id: c.entry_id });
    } catch (e) {
      /* si chiude comunque */
    }
    this._cleanup("");
  }

  // Riga oraria in alto a destra:
  //  - in riproduzione o con una registrazione selezionata (Indietro/Avanti):
  //    data/ora del filmato (in riproduzione avanza col video);
  //  - mentre si guarda la telecamera (chiamata in arrivo, connessione o video
  //    dal vivo) senza una registrazione scelta: data e ora correnti al secondo;
  //  - a riposo senza selezione: vuota.
  _updateClock() {
    const t = this._root && this._root.getElementById("rectime");
    if (!t) return;
    if (this._recPlaying || this._recSel >= 0) {
      t.textContent = this._recDisplayLabel() || "";
      return;
    }
    const viewing =
      this._state === "live" || this._state === "connecting" || !!this._incoming;
    t.textContent = viewing ? this._recFormat(Date.now()) : "";
  }

  _startClock() {
    if (this._clockTimer) return;
    this._clockTimer = setInterval(() => this._updateClock(), 1000);
    this._updateClock();
  }

  _stopClock() {
    if (this._clockTimer) {
      clearInterval(this._clockTimer);
      this._clockTimer = null;
    }
  }

  // Data e ora del file scelto; in riproduzione l'orario avanza col video.
  _recDisplayLabel() {
    const rec = this._recList[this._recSel];
    if (!rec) return null;
    if (rec.start == null) return rec.name.replace(/\.[^.]+$/, "");
    const pos =
      this._recPlaying && this._recVideoEl
        ? Math.floor((this._recVideoEl.currentTime || 0) * 1000)
        : 0;
    return this._recFormat(rec.start + pos);
  }

  // "2026-12-12_18-30-05_..." -> istante d'inizio (ora locale), o null.
  _recStartOf(name) {
    const m = /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})/.exec(name);
    if (!m) return null;
    const t = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
    return isNaN(t) ? null : t;
  }

  // Istante -> "12/12/26 18:30:05".
  _recFormat(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return (
      `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)} ` +
      `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
    );
  }

  connectedCallback() {
    // La card e' tornata: se era in corso un conto alla rovescia per chiudere il
    // "Guarda" (sparizione momentanea dovuta a uno scorrimento o a un singhiozzo
    // della dashboard), annullalo: stai ancora guardando.
    if (this._closeTimer) {
      clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
    this._startClock();
  }

  disconnectedCallback() {
    this._stopClock();
    if (this._ringTimer) {
      clearInterval(this._ringTimer);
      this._ringTimer = null;
    }
    const active = this._unsub || this._stream;
    // Chiamata a cui hai risposto: resta attiva anche con la card chiusa
    // (puoi continuare a parlare; la chiudi tu con Termina quando torni).
    if (active && this._sessionIsCall) return;
    if (active) {
      // "Guarda": chiudi, ma solo se la card non ricompare entro un paio di
      // secondi. Cosi' uno scorrimento o un cambio scheda la chiudono davvero,
      // mentre lo stacca-e-riattacca istantaneo della dashboard non la tocca.
      if (this._closeTimer) clearTimeout(this._closeTimer);
      this._closeTimer = setTimeout(() => {
        this._closeTimer = null;
        // Chiudi davvero la chiamata al videocitofono (riaggancio + stop stream),
        // non solo il video sul browser: cosi' la telecamera non resta attiva.
        if (!this.isConnected) this._stop();
      }, 2000);
      return;
    }
    this._stopPreview(true);
  }

  static getConfigElement() {
    return document.createElement("sip-webrtc-card-editor");
  }

  static getStubConfig() {
    return {};
  }
}
customElements.define("sip-webrtc-card", SipWebrtcCard);
// -- editor visuale della card (impostazioni dall'interfaccia di Lovelace) ------
const EDITOR_SCHEMA = [
  { name: "media_player", selector: { entity: { domain: "media_player" } } },
  { name: "name", selector: { text: {} } },
  { name: "width", selector: { number: { min: 10, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
  { name: "align", selector: { select: { mode: "dropdown", options: [
    { value: "center", label: "Centrata" },
    { value: "left", label: "A sinistra" },
    { value: "right", label: "A destra" },
  ] } } },
  { name: "video", selector: { boolean: {} } },
  { name: "preview", selector: { boolean: {} } },
  { name: "ring", selector: { boolean: {} } },
  { name: "popup", selector: { boolean: {} } },
  { name: "auto_view", selector: { boolean: {} } },
  { name: "recorder", selector: { boolean: {} } },
  { name: "video_mode", selector: { select: { mode: "dropdown", options: [
    { value: "auto", label: "Automatico" },
    { value: "h264", label: "H.264" },
    { value: "jpeg", label: "JPEG" },
  ] } } },
  { name: "fps", selector: { number: { min: 1, max: 25, step: 1, mode: "box" } } },
  { name: "number", selector: { text: {} } },
  { name: "entry_id", selector: { text: {} } },
];

const EDITOR_LABELS = {
  media_player: "Videocitofono (media_player)",
  name: "Titolo",
  width: "Larghezza (% della finestra)",
  align: "Allineamento",
  video: "Mostra il video",
  preview: "Anteprima mentre squilla",
  ring: "Suoneria nel browser",
  popup: "Apri la pagina a chiamata in arrivo",
  auto_view: "Attiva video all'apertura",
  recorder: "Mostra il videoregistratore",
  video_mode: "Modo video",
  fps: "FPS (solo ripiego JPEG)",
  number: "Numero da comporre (facoltativo)",
  entry_id: "entry_id (di norma automatico)",
};

// Valori predefiniti mostrati nell'editor (riflettono i default della card).
const EDITOR_DEFAULTS = {
  width: 100,
  align: "center",
  video: true,
  preview: true,
  ring: true,
  popup: true,
  auto_view: false,
  recorder: true,
  video_mode: "auto",
};

class SipWebrtcCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  _update() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (schema) => EDITOR_LABELS[schema.name] || schema.name;
      this._form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this.dispatchEvent(
          new CustomEvent("config-changed", {
            detail: { config: e.detail.value },
            bubbles: true,
            composed: true,
          })
        );
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    this._form.schema = EDITOR_SCHEMA;
    this._form.data = { ...EDITOR_DEFAULTS, ...this._config };
  }
}
customElements.define("sip-webrtc-card-editor", SipWebrtcCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "sip-webrtc-card",
  name: "SIP WebRTC",
  description: "Parla, ascolta e guarda una chiamata SIP dal browser, anche in arrivo",
  preview: true,
});
