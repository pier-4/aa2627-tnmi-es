// E3. Audio visualizzazione
//
// Audio: Spencer_YK, "Little Slime's Adventure"
//   https://pixabay.com/it/music/video-giochi-little-slimex27s-adventure-151007/
// Licenza: Pixabay Content License
// Visualizzazione (consigliata): lo spettro in decibel, letto con p5.FFT e
//   raggruppato in 40 bande logaritmiche fra 60 e 8000 Hz, dà il profilo
//   della superficie dell'acqua: ogni colonna alza o abbassa la cresta
//   secondo la banda corrispondente, smussata con salita rapida e discesa
//   lenta. L'ampiezza globale (p5.Amplitude), molto smussata, regola la
//   densità della pioggia, che cade più fitta dove le bande sono più
//   energetiche. Ogni goccia che tocca l'acqua produce una piccola
//   increspatura. La timeline del brano cambia i look (colori, caratteri,
//   vento, scie, forma dell'onda) e li sfuma l'uno nell'altro.
//
// Obiettivo: sviluppare una sperimentazione audio-visuale sinestetica basata
// su un procedimento generativo guidato da un brano audio a scelta.
//
// Vincoli (dalle specifiche della consegna,
// https://codestesie.it/aa2627/tnmi/attivita/es3/):
// - tela grande quanto la finestra, creata con windowWidth e windowHeight e
//   ridimensionata con resizeCanvas() in windowResized(); il contenuto
//   principale resta entro 800x600 pixel
// - origine delle coordinate al centro della tela, con
//   translate(width / 2, height / 2) all'inizio di draw()
// - audio di pubblico dominio o con licenza Creative Commons, niente brani
//   musicali commerciali
// - file audio in formato MP3, WAV o OGG (niente MIDI) salvato nella cartella
//   dello sketch e caricato con await loadSound() dentro async function
//   setup(), senza preload(), che p5.js 2 non usa più
// - p5.sound.js nella versione 0.4.1, caricata nell'index.html subito dopo
//   p5.js:
//   https://cdn.jsdelivr.net/npm/p5.sound@0.4.1/dist/p5.sound.min.js
// - codice audio scritto per la versione 0.4.1 secondo la guida
//   https://codestesie.it/guide/p5sound-p5js2/: niente metodi che non
//   esistono più, come getEnergy(), currentTime() e addCue(), né setInput()
//   con il brano caricato
// - dati dell'audio in esecuzione letti con le classi di p5.sound.js
//   collegate al brano con connect(), e usati per impostare i parametri
//   geometrici e cromatici della visualizzazione
// - audio avviato da un'azione dell'utente, con play() in mousePressed()
// - commento iniziale con i dati dell'audio, secondo lo schema della consegna
// - anteprima "preview.png" con un fotogramma rappresentativo del risultato

// ============================================================
// GRIGLIA E AREA
// ============================================================
const COLONNE = 80;
const RIGHE = 40;
const CELLA_LARGHEZZA = 10;
const CELLA_ALTEZZA = 15;
const AREA_LARGHEZZA = COLONNE * CELLA_LARGHEZZA; // 800 pixel
const AREA_ALTEZZA = RIGHE * CELLA_ALTEZZA; // 600 pixel
const ORIGINE_AREA_X = -AREA_LARGHEZZA / 2;
const ORIGINE_AREA_Y = -AREA_ALTEZZA / 2;
const DIMENSIONE_CARATTERE = 13;
const DIMENSIONE_AVVISO = 16;

// ============================================================
// SPETTRO
// ============================================================
const BANDE_FFT = 1024; // risoluzione dell'analisi
const NUM_BANDE = 40; // bande in cui si raggruppa lo spettro
const FREQ_MIN = 60; // Hz, inizio della scala logaritmica
const FREQ_MAX = 8000; // Hz, fine della scala logaritmica
const DB_MIN = -100; // decibel che valgono 0 nel disegno
const DB_MAX = -30; // decibel che valgono 1 nel disegno
const RAPPORTO_BANDE = Math.pow(FREQ_MAX / FREQ_MIN, 1 / NUM_BANDE);
const TEMPO_SALITA = 0.08; // secondi, la banda sale in fretta
const TEMPO_DISCESA = 0.45; // secondi, la banda scende piano
const NUM_BANDE_BASSO = 6; // bande basse che gonfiano la superficie
const TEMPO_BASSO_SALITA = 0.4; // secondi
const TEMPO_BASSO_DISCESA = 2.5; // secondi
const AMPIEZZA_PIENA = 0.12; // valore di getLevel() considerato pieno
const SMUSSAMENTO_AMPIEZZA = 0.9; // smussatura interna di p5.Amplitude
const TEMPO_AMPIEZZA_SALITA = 0.8; // secondi
const TEMPO_AMPIEZZA_DISCESA = 1.6; // secondi

// ============================================================
// SUPERFICIE DELL'ACQUA
// ============================================================
const RIGA_ACQUA = 33; // riga della superficie in silenzio
const ALTEZZA_SPETTRO = 6; // righe di escursione dovute allo spettro
const ALTEZZA_BASSO = 2; // righe di gonfiore dovute ai bassi
const RIGA_MINIMA = 8; // la cresta non sale oltre questa riga
const RIGA_MASSIMA = RIGHE - 2; // la cresta non scende oltre questa riga

// ============================================================
// PIOGGIA
// ============================================================
const LARGHEZZA_ZONA = AREA_LARGHEZZA / NUM_BANDE; // ogni banda ha la sua zona
const PROBABILITA_MIN = 0.05; // gocce al secondo per zona in silenzio
const PROBABILITA_MAX = 0.8; // gocce al secondo per zona a banda piena
const FATTORE_AMPIEZZA_MIN = 0.4; // densità minima dell'ampiezza globale
const VELOCITA_PIOGGIA_MIN = 75; // pixel al secondo
const VELOCITA_PIOGGIA_MAX = 105; // pixel al secondo
const MAX_GOCCE = 160;
const GOCCE_INIZIALI = 40;
const INTERVALLO_SCIA = 0.03; // secondi fra due campioni della scia
const PASSI_SCIA = 9; // toni della scia, dal fondo al colore della goccia

// ============================================================
// INCRESPATURE
// ============================================================
const FORZA_INCRESPATURA = 0.8; // righe di spostamento verso l'alto
const RAGGIO_INCRESPATURA = 2; // colonne coinvolte
const TEMPO_DECADIMENTO = 0.1; // secondi, il colpetto svanisce in fretta
const DURATA_INCRESPATURA = 0.45; // secondi
const MAX_INCRESPATURE = 200;

// ============================================================
// COLORI DI BASE
// ============================================================
const COLORE_SFONDO = "#050a12"; // blu notte quasi nero
const COLORE_AVVISO = "#8fa8bb";
const PASSI_COLORE_PIOGGIA = 4; // varianti di colore delle gocce
const PASSI_CRESTA = 12; // varianti di luminosità della cresta
const PASSI_CORPO = 8; // varianti di colore della massa d'acqua

// ============================================================
// LOOK E TIMELINE
// ============================================================
const TRANSIZIONE = 1.5; // secondi di passaggio sfumato fra due look

// ============================================================
// TREMOLE ALL'INGRESSO DI OGNI LOOK
// ============================================================
const TREMOLE_AMPIEZZA = 3.0; // righe, prima della riduzione dovuta al cambio d'onda
const TREMOLE_SMARZIMENTO = 0.2; // secondi, dopo tre volte è quasi finito
const TREMOLE_FREQUENZA = 25; // radianti al secondo
const TREMOLE_SFASAMENTO = 0.45; // radianti per colonna

// ============================================================
// EVOLUZIONE DI PIANO_BASSO (31.55 - 56.9 s)
// ============================================================
const PB_ONDA_GRAVE = 0.9; // righe, all'inizio della salita
const PB_ONDA_ACUTA = 4.0; // righe, quando il suono è molto alto
const PB_PICCO_GRAVE = 1; // moltiplicatore dei picchi dello spettro
const PB_PICCO_ACUTO = 2.9; // picchi più alti nella parte acuta
const PB_LUNGHEZZA_GRAVE = 2; // caratteri per goccia
const PB_LUNGHEZZA_ACUTA = 1;
const PB_PASSO_ACQUA_GRAVE = 2; // una riga di punti ogni 2 celle
const PB_PASSO_ACQUA_ACUTO = 4; // una ogni 4: corpo più sottile
const PB_CARATTERI_ACUTI = ["'", ".", "`"];

// ============================================================
// INTENSITÀ DELLE SEZIONI (MEDIO_ALTO finale = 100%)
// ============================================================
const INTENSITA_INIZIO = 0.5;
const INTENSITA_MEDIO_ALTO = 0.7;
const INTENSITA_FANTASMA = 0.5;
const INTENSITA_CAMPANELLO = 0.5;

function ondaPerIntensita(frazione) {
  return PB_ONDA_ACUTA * frazione;
}

function piccoPerIntensita(frazione) {
  return PB_PICCO_ACUTO * frazione;
}

// I sei look sono riutilizzabili: la timeline li richiama per nome, così
// quando uno ritorna è identico a com'era la volta prima. Ogni look tiene
// colori, caratteri, vento, moltiplicatori e forma dell'onda.
const LOOK = {
  INIZIO: {
    nome: "INIZIO",
    pioggiaScuro: "#36495c",
    pioggiaChiaro: "#5a7288",
    crestaScura: "#5c8fa2",
    crestaChiara: "#d8f7ff",
    corpoSuperficie: "#2a5a70",
    corpoFondo: "#0a1a26",
    caratteriPioggia: ["'", ".", "|"],
    densita: 1, // moltiplicatore delle gocce al secondo
    velocita: 1, // moltiplicatore della velocità di caduta
    lunghezzaBase: 1, // caratteri di ogni goccia
    lunghezzaBanda: 1, // caratteri in più dove la banda è piena
    vento: 0, // pixel al secondo verso destra
    ventoOscillazione: 0, // ampiezza dell'oscillazione del vento
    ventoVelocita: 1, // velocità dell'oscillazione, in radianti al secondo
    scia: 0, // campioni di scia lasciati dalla goccia
    passoCorpo: 2, // una riga di punti ogni 2 celle
    evoluzione: 0,
    piccoAltezza: piccoPerIntensita(INTENSITA_INIZIO),
    ondaAltezza: ondaPerIntensita(INTENSITA_INIZIO), // righe di ondulazione della superficie
    ondaLarghezza: 0.22, // radianti per colonna
    ondaVelocita: 0.6, // radianti al secondo
    tremolio: 0, // quanto pesa la seconda armonica dell'onda
    luccichio: 0, // variazione lenta della luminosità della cresta
  },
  MEDIO_ALTO: {
    nome: "MEDIO_ALTO",
    pioggiaScuro: "#41677f",
    pioggiaChiaro: "#7ea6bd",
    crestaScura: "#69a1b4",
    crestaChiara: "#e6fbff",
    corpoSuperficie: "#28627a",
    corpoFondo: "#091d2a",
    caratteriPioggia: ["'", ".", ":", "|"],
    densita: 1.3,
    velocita: 1.15,
    lunghezzaBase: 1,
    lunghezzaBanda: 1,
    vento: 12, // circa 7 gradi rispetto alla verticale
    ventoOscillazione: 0,
    ventoVelocita: 1,
    scia: 0,
    passoCorpo: 2,
    evoluzione: 0,
    piccoAltezza: piccoPerIntensita(INTENSITA_MEDIO_ALTO),
    ondaAltezza: ondaPerIntensita(INTENSITA_MEDIO_ALTO),
    ondaLarghezza: 0.24,
    ondaVelocita: 0.85,
    tremolio: 0.15,
    luccichio: 0.15,
  },
  FANTASMA: {
    nome: "FANTASMA",
    pioggiaScuro: "#6e6a86", // viola spento
    pioggiaChiaro: "#a9c4b8", // acqua verde pallido
    crestaScura: "#7f9c94",
    crestaChiara: "#d6ece4",
    corpoSuperficie: "#3b5c5e",
    corpoFondo: "#0b1719",
    caratteriPioggia: [":", ";", "~"],
    densita: 1.1,
    velocita: 0.85,
    lunghezzaBase: 1,
    lunghezzaBanda: 1,
    vento: 0,
    ventoOscillazione: 16, // il vento va piano a destra e a sinistra
    ventoVelocita: 0.8,
    scia: 26, // immagine residua lunga e molto sfumata
    passoCorpo: 2,
    evoluzione: 0,
    piccoAltezza: piccoPerIntensita(INTENSITA_FANTASMA),
    ondaAltezza: ondaPerIntensita(INTENSITA_FANTASMA),
    ondaLarghezza: 0.33,
    ondaVelocita: 0.9,
    tremolio: 0.8,
    luccichio: 0.2,
  },
  PIANO_BASSO: {
    nome: "PIANO_BASSO",
    pioggiaScuro: "#2e3e5c",
    pioggiaChiaro: "#587aa0",
    crestaScura: "#456c86",
    crestaChiara: "#a3d7e0", // ciano molto tenue
    corpoSuperficie: "#1d3850",
    corpoFondo: "#070f19",
    caratteriPioggia: ["|", "!", "l"],
    densita: 0.7,
    velocita: 0.7,
    lunghezzaBase: PB_LUNGHEZZA_GRAVE, // gocce pesanti, lunghe
    lunghezzaBanda: 1,
    vento: 0, // cade dritta
    ventoOscillazione: 0,
    ventoVelocita: 1,
    scia: 0,
    passoCorpo: PB_PASSO_ACQUA_GRAVE,
    evoluzione: 0,
    piccoAltezza: 1,
    ondaAltezza: PB_ONDA_GRAVE, // onda ampia e lenta
    ondaLarghezza: 0.14,
    ondaVelocita: 0.4,
    tremolio: 0.05,
    luccichio: 0,
  },
  CAMPANELLO: {
    nome: "CAMPANELLO",
    pioggiaScuro: "#8fd1e4",
    pioggiaChiaro: "#f4feff",
    crestaScura: "#a9e6f2",
    crestaChiara: "#ffffff",
    corpoSuperficie: "#3d7c93",
    corpoFondo: "#0b1e26",
    caratteriPioggia: ["*", "°", "+", "."],
    densita: 1.6,
    velocita: 1.4,
    lunghezzaBase: 1,
    lunghezzaBanda: 1,
    vento: 0,
    ventoOscillazione: 0,
    ventoVelocita: 1,
    scia: 0,
    passoCorpo: 2,
    evoluzione: 0,
    piccoAltezza: piccoPerIntensita(INTENSITA_CAMPANELLO),
    ondaAltezza: ondaPerIntensita(INTENSITA_CAMPANELLO), // frequente, ma ora più alta
    ondaLarghezza: 0.8,
    ondaVelocita: 2,
    tremolio: 0.3,
    luccichio: 1,
  },
  FINALE: {
    nome: "FINALE",
    pioggiaScuro: "#2a3852",
    pioggiaChiaro: "#465d7c",
    crestaScura: "#3d5c76",
    crestaChiara: "#7fa7b8",
    corpoSuperficie: "#183044",
    corpoFondo: "#050c14",
    caratteriPioggia: ["|", "!", "."],
    densita: 0.45,
    velocita: 0.55,
    lunghezzaBase: 1,
    lunghezzaBanda: 0,
    vento: 0,
    ventoOscillazione: 0,
    ventoVelocita: 1,
    scia: 0,
    passoCorpo: 2,
    evoluzione: 0,
    piccoAltezza: 1,
    ondaAltezza: 0.12, // acqua calma
    ondaLarghezza: 0.12,
    ondaVelocita: 0.3,
    tremolio: 0,
    luccichio: 0,
  },
};

// La timeline richiama i look per nome. I secondi si possono correggere qui;
// evolviFino segna la fine dell'evoluzione interna al look PIANO_BASSO;
// override vale solo per quella sezione, senza cambiare il look condiviso.
const TIMELINE = [
  { inizio: 0.0, look: "INIZIO" },
  { inizio: 6.3, look: "MEDIO_ALTO" },
  { inizio: 18.9, look: "FANTASMA" },
  { inizio: 31.55, look: "PIANO_BASSO", evolviFino: 56.9 },
  { inizio: 56.9, look: "CAMPANELLO" },
  { inizio: 63.1, look: "PIANO_BASSO" },
  { inizio: 68.55, look: "CAMPANELLO" },
  {
    inizio: 75.75,
    look: "MEDIO_ALTO",
    override: {
      ondaAltezza: PB_ONDA_ACUTA,
      piccoAltezza: PB_PICCO_ACUTO,
    },
  },
  { inizio: 99.5, look: "FINALE" },
];

// ============================================================
// STATI E FINALE
// ============================================================
const STATO = {
  INIZIO: "INIZIO",
  IN_RIPRODUZIONE: "IN_RIPRODUZIONE",
  PAUSA: "PAUSA",
  FINITO: "FINITO",
};

const SECONDI_FINALE = 3.5; // durata del decadimento finale, dal 99.5 s
const ATTESA_DOPO_FINE = 1.0; // secondi di acqua ferma dopo il brano
const DISSOLVENZA_FINE = 1.5; // secondi di comparsa della schermata FINE
const DIMENSIONE_FINE = 36;
const DIMENSIONE_FINE_TESTO = 13;
const Y_FINE = -55;
const Y_RICOMINCIA = 10;
const Y_TITOLO = 62;
const Y_AUTORE = 82;

// ============================================================
// DEBUG
// ============================================================
const DEBUG = false; // true: dati, barre ASCII e tasti di salto
const LOG_CAMBI_LOOK = false; // true: un console.log per ogni passaggio della timeline
const BANDE_DEBUG = 8; // quante bande mostrare
const LARGHEZZA_BARRA = 12; // caratteri di ogni barra
const DIMENSIONE_DEBUG = 10;
const ALTEZZA_RIGA_DEBUG = 12;
const COLORE_DEBUG = "#7f97a8";

// ============================================================
// VARIABILI
// ============================================================
let brano; // il file audio
let fft; // analisi delle frequenze
let ampiezza; // analisi del volume

let spettro = []; // valori in decibel, uno per banda di analisi
let bande = []; // valori 0-1 già smussati, uno per banda del disegno
let bassoSmussato = 0; // energia media delle bande basse, smussata
let ampiezzaSmussata = 0; // ampiezza globale filtrata, da 0 a 1
let tempo = 0; // tempo accumulato con deltaTime, in secondi
let ultimoIndiceLook = -1; // indice dell'ultimo cambio di look loggato

let superficie = []; // riga della cresta per ogni colonna
let spostamenti = []; // increspature sommate, in righe, per colonna

let gocce = [];
let increspature = [];

let stato = STATO.INIZIO;
let inizioBrano = 0; // istante d'avvio sull'orologio dell'audio
let posizionePausa = 0; // posizione tenuta ferma durante la pausa
let tempoDopoFine = 0; // secondi passati dalla fine del brano

// tavolozze precalcolate: nessun colore nuovo creato a ogni fotogramma
let chiaveTavolozza = "";
let coloriPioggia = [];
let coloriCresta = [];
let coloriCorpo = [];
let coloriScie = [];

let coloreFondo;
let coloreAvviso;
let coloreDebug;

// ============================================================
// SETUP  -  una volta sola, all'avvio
// ============================================================
async function setup() {
  createCanvas(windowWidth, windowHeight);

  // serve a capire se il browser ha ricaricato il file modificato
  if (LOG_CAMBI_LOOK) console.log("E3: sketch caricato");

  textFont("monospace");
  textAlign(CENTER, CENTER);
  noStroke();

  coloreFondo = color(COLORE_SFONDO);
  coloreAvviso = color(COLORE_AVVISO);
  coloreDebug = color(COLORE_DEBUG);

  brano = await loadSound("brano.mp3");
  // niente loop(): il brano deve finire per far comparire la schermata FINE

  fft = new p5.FFT(BANDE_FFT);
  fft.analyzer.normalRange = false; // analyze() restituisce decibel
  brano.connect(fft); // senza connect() l'analisi resta a zero

  ampiezza = new p5.Amplitude();
  ampiezza.smooth(SMUSSAMENTO_AMPIEZZA);
  brano.connect(ampiezza); // anche l'ampiezza va collegata al brano

  bande = new Array(NUM_BANDE).fill(0);
  superficie = new Array(COLONNE).fill(RIGA_ACQUA);
  spostamenti = new Array(COLONNE).fill(0);

  preparaTavolozze(LOOK.INIZIO);
  popolaPioggia(LOOK.INIZIO);
}

// ============================================================
// DRAW  -  richiamato a ogni fotogramma
// ============================================================
function draw() {
  // deltaTime in secondi, limitato per non saltare dopo una sospensione
  const dt = Math.min(deltaTime / 1000, 0.05);
  tempo += dt;

  if (stato === STATO.FINITO) tempoDopoFine += dt;

  const posizione = posizioneBrano();
  const attivo = lookAttivo(posizione);
  aggiornaTavolozze(attivo);

  translate(width / 2, height / 2); // origine al centro del canvas
  background(COLORE_SFONDO);

  aggiornaAudio(dt);
  aggiornaIncrespature(dt);
  calcolaSuperficie(dt, attivo);
  aggiornaPioggia(dt, attivo.look);
  controllaFineBrano();

  disegnaAcqua(attivo.look);
  disegnaPioggia();

  disegnaAvviso();
  disegnaFine();
  disegnaDebug(posizione, attivo);
}

// ============================================================
// AUDIO  -  lettura e smoothing
// ============================================================
function aggiornaAudio(dt) {
  const suona = stato === STATO.IN_RIPRODUZIONE;

  // una sola lettura per fotogramma, solo mentre il brano suona
  if (suona) spettro = fft.analyze();

  // ogni banda va al suo obiettivo piano, senza scatti; in pausa va a zero
  for (let i = 0; i < NUM_BANDE; i++) {
    const obiettivo = suona && spettro.length > 0 ? valoreBanda(i) : 0;
    bande[i] = smussa(bande[i], obiettivo, dt, TEMPO_SALITA, TEMPO_DISCESA);
  }

  const livello = suona ? ampiezza.getLevel() : 0;
  const obiettivoAmpiezza = constrain(
    map(livello, 0, AMPIEZZA_PIENA, 0, 1, true),
    0,
    1,
  );

  ampiezzaSmussata = smussa(
    ampiezzaSmussata,
    obiettivoAmpiezza,
    dt,
    TEMPO_AMPIEZZA_SALITA,
    TEMPO_AMPIEZZA_DISCESA,
  );
}

// salita rapida e discesa lenta: due tempi diversi, applicati con deltaTime
function smussa(attuale, obiettivo, dt, tempoSalita, tempoDiscesa) {
  const tempoReazione = obiettivo > attuale ? tempoSalita : tempoDiscesa;
  const k = 1 - Math.exp(-dt / tempoReazione);

  return lerp(attuale, obiettivo, k);
}

// valore 0-1 di una banda: media in decibel delle sue frequenze
function valoreBanda(i) {
  const primo = indiceFrequenza(FREQ_MIN * Math.pow(RAPPORTO_BANDE, i));
  const ultimo = indiceFrequenza(FREQ_MIN * Math.pow(RAPPORTO_BANDE, i + 1));
  const fine = Math.max(primo, ultimo - 1);

  let somma = 0;
  let quante = 0;

  for (let b = primo; b <= fine; b++) {
    const decibel = spettro[b];

    if (isFinite(decibel)) {
      somma += decibel;
      quante++;
    }
  }

  // con clamp true -Infinity e i valori sotto DB_MIN diventano 0
  if (quante === 0) return 0;

  return map(somma / quante, DB_MIN, DB_MAX, 0, 1, true);
}

// indice dello spettro che corrisponde a una frequenza, come nella guida
function indiceFrequenza(frequenza) {
  const nyquist = getAudioContext().sampleRate / 2;

  return constrain(
    round((frequenza / nyquist) * spettro.length),
    0,
    spettro.length - 1,
  );
}

// ============================================================
// POSIZIONE, STATI E TIMELINE
// ============================================================
// La libreria non espone la posizione del brano: si ricava dall'orologio
// dell'audio, come spiega il capitolo 7 della guida. Dopo play() il suono
// parte circa un decimo di secondo più tardi.
function posizioneBrano() {
  if (!brano) return 0;

  if (stato === STATO.IN_RIPRODUZIONE) {
    const trascorso = Math.max(0, getAudioContext().currentTime - inizioBrano);

    return Math.min(trascorso, brano.duration());
  }

  if (stato === STATO.FINITO) return brano.duration();

  // in pausa, all'inizio e fermo la posizione resta quella memorizzata
  return posizionePausa;
}

function controllaFineBrano() {
  if (stato !== STATO.IN_RIPRODUZIONE) return;

  const trascorso = getAudioContext().currentTime - inizioBrano;

  if (trascorso >= brano.duration()) concludiBrano();
}

function concludiBrano() {
  stato = STATO.FINITO;
  tempoDopoFine = 0;
  posizionePausa = brano.duration();
  gocce = []; // da qui l'acqua resta ferma: niente più gocce in volo
}

// indice della sezione della timeline che contiene la posizione
function indiceSegmento(posizione) {
  let indice = 0;

  for (let i = 0; i < TIMELINE.length; i++) {
    if (posizione >= TIMELINE[i].inizio) indice = i;
    else break;
  }

  return indice;
}

// quanto è avanzata l'evoluzione interna a una sezione, da 0 a 1
function evoluzioneSegmento(segmento, posizione) {
  if (!segmento.evolviFino) return 0;

  return constrain(
    (posizione - segmento.inizio) / (segmento.evolviFino - segmento.inizio),
    0,
    1,
  );
}

function lookConEvoluzione(nome, evoluzione, override = {}) {
  // solo PIANO_BASSO cambia dentro la sua sezione: il registro sale verso
  // l'acuto. Cambia l'ampiezza dell'onda, non la sua velocità, così la fase
  // non scorre e non ricompare il terremoto delle transizioni.
  // override serve alle singole sezioni: il MEDIO_ALTO finale eredita
  // l'altezza acuta senza cambiare il look usato all'inizio del brano.
  if (nome !== "PIANO_BASSO") return { ...LOOK[nome], ...override };

  return {
    ...LOOK.PIANO_BASSO,
    evoluzione: evoluzione,
    ondaAltezza: lerp(PB_ONDA_GRAVE, PB_ONDA_ACUTA, evoluzione),
    piccoAltezza: lerp(PB_PICCO_GRAVE, PB_PICCO_ACUTO, evoluzione),
    lunghezzaBase: round(
      lerp(PB_LUNGHEZZA_GRAVE, PB_LUNGHEZZA_ACUTA, evoluzione),
    ),
    passoCorpo: round(
      lerp(PB_PASSO_ACQUA_GRAVE, PB_PASSO_ACQUA_ACUTO, evoluzione),
    ),
    ...override,
  };
}

// look del momento, già fuso con quello precedente durante la transizione
function lookAttivo(posizione) {
  const indice = indiceSegmento(posizione);
  const segmento = TIMELINE[indice];

  // un solo messaggio per passaggio, con il tempo letto dall'audio
  if (LOG_CAMBI_LOOK && indice !== ultimoIndiceLook) {
    ultimoIndiceLook = indice;

    console.log(
      "look " +
        segmento.look +
        " a " +
        posizione.toFixed(2) +
        " s" +
        " (inizio timeline " +
        segmento.inizio.toFixed(2) +
        " s)",
    );
  }

  const evoluzione = evoluzioneSegmento(segmento, posizione);
  const look = lookConEvoluzione(segmento.look, evoluzione, segmento.override);

  // all'inizio non c'è un look precedente da sfumare
  const mescolanza =
    indice === 0
      ? 1
      : constrain((posizione - segmento.inizio) / TRANSIZIONE, 0, 1);

  if (mescolanza >= 1) {
    return {
      look: look,
      nome: segmento.look,
      evoluzione: evoluzione,
      chiave: indice + "|1.00|" + evoluzione.toFixed(2) + "|0.00",
      ondaAttuale: look,
      ondaPrecedente: null,
      mescolanzaOnda: 1,
    };
  }

  // il look precedente resta fermo com'era alla fine della sua sezione
  const segmentoPrecedente = TIMELINE[indice - 1];
  const evoluzionePrecedente = evoluzioneSegmento(
    segmentoPrecedente,
    segmento.inizio,
  );
  const precedente = lookConEvoluzione(
    segmentoPrecedente.look,
    evoluzionePrecedente,
    segmentoPrecedente.override,
  );

  return {
    look: mescolaLook(precedente, look, mescolanza),
    nome: segmento.look,
    evoluzione: evoluzione,
    chiave:
      indice +
      "|" +
      mescolanza.toFixed(2) +
      "|" +
      evoluzione.toFixed(2) +
      "|" +
      evoluzionePrecedente.toFixed(2),
    ondaAttuale: look,
    ondaPrecedente: precedente,
    mescolanzaOnda: mescolanza,
  };
}

// i numeri si interpolano, i caratteri cambiano a metà transizione
function mescolaLook(da, a, t) {
  return {
    nome: a.nome,
    pioggiaScuro: lerpColor(colore(da.pioggiaScuro), colore(a.pioggiaScuro), t),
    pioggiaChiaro: lerpColor(
      colore(da.pioggiaChiaro),
      colore(a.pioggiaChiaro),
      t,
    ),
    crestaScura: lerpColor(colore(da.crestaScura), colore(a.crestaScura), t),
    crestaChiara: lerpColor(colore(da.crestaChiara), colore(a.crestaChiara), t),
    corpoSuperficie: lerpColor(
      colore(da.corpoSuperficie),
      colore(a.corpoSuperficie),
      t,
    ),
    corpoFondo: lerpColor(colore(da.corpoFondo), colore(a.corpoFondo), t),
    caratteriPioggia: t < 0.5 ? da.caratteriPioggia : a.caratteriPioggia,
    densita: lerp(da.densita, a.densita, t),
    velocita: lerp(da.velocita, a.velocita, t),
    lunghezzaBase: round(lerp(da.lunghezzaBase, a.lunghezzaBase, t)),
    lunghezzaBanda: round(lerp(da.lunghezzaBanda, a.lunghezzaBanda, t)),
    vento: lerp(da.vento, a.vento, t),
    ventoOscillazione: lerp(da.ventoOscillazione, a.ventoOscillazione, t),
    ventoVelocita: lerp(da.ventoVelocita, a.ventoVelocita, t),
    scia: round(lerp(da.scia, a.scia, t)),
    passoCorpo: round(lerp(da.passoCorpo, a.passoCorpo, t)),
    evoluzione: lerp(da.evoluzione, a.evoluzione, t),
    piccoAltezza: lerp(da.piccoAltezza, a.piccoAltezza, t),
    // ondaAltezza, ondaLarghezza, ondaVelocita e tremolio non si interpolano:
    // le due forme d'onda si fondono in calcolaSuperficie, ognuna con la sua fase
    luccichio: lerp(da.luccichio, a.luccichio, t),
  };
}

// ============================================================
// SUPERFICIE  -  lo spettro diventa il profilo dell'acqua
// ============================================================
function calcolaSuperficie(dt, attivo) {
  // i bassi gonfiano lentamente tutta la superficie
  let sommaBassi = 0;

  for (let i = 0; i < NUM_BANDE_BASSO; i++) {
    sommaBassi += bande[i];
  }

  const mediaBassi = sommaBassi / NUM_BANDE_BASSO;

  bassoSmussato = smussa(
    bassoSmussato,
    mediaBassi,
    dt,
    TEMPO_BASSO_SALITA,
    TEMPO_BASSO_DISCESA,
  );

  // il tremore si accende all'ingresso del look e si smorza da solo;
  // è tanto più debole quanto meno cambia l'altezza dell'onda
  let ampiezzaTremore = 0;

  if (attivo.ondaPrecedente) {
    const tempoDallIngresso = attivo.mescolanzaOnda * TRANSIZIONE;
    // il limite evita che l'onda evoluta renda il tremore spropositato
    const cambioOnda = Math.min(
      1,
      Math.abs(
        attivo.ondaAttuale.ondaAltezza - attivo.ondaPrecedente.ondaAltezza,
      ),
    );

    ampiezzaTremore =
      TREMOLE_AMPIEZZA *
      cambioOnda *
      Math.exp(-tempoDallIngresso / TREMOLE_SMARZIMENTO);
  }

  const faseTremore = attivo.mescolanzaOnda * TRANSIZIONE * TREMOLE_FREQUENZA;

  for (let c = 0; c < COLONNE; c++) {
    const valore = valoreColonna(c);

    // ogni onda conserva la sua fase: si mescolano i valori, non la larghezza
    // e la velocità, così non c'è più lo scorrimento che sembrava un terremoto
    const ondaAttuale = ondulazioneColonna(c, attivo.ondaAttuale);
    const ondaPrecedente = attivo.ondaPrecedente
      ? ondulazioneColonna(c, attivo.ondaPrecedente)
      : ondaAttuale;
    const ondulazione = lerp(
      ondaPrecedente,
      ondaAttuale,
      attivo.mescolanzaOnda,
    );

    // la fase dipende dal tempo del brano: in pausa il tremore si ferma
    const tremore = ampiezzaTremore * sin(faseTremore + c * TREMOLE_SFASAMENTO);

    const riga =
      RIGA_ACQUA -
      valore * ALTEZZA_SPETTRO * attivo.look.piccoAltezza -
      bassoSmussato * ALTEZZA_BASSO +
      ondulazione +
      tremore +
      spostamenti[c];

    superficie[c] = constrain(riga, RIGA_MINIMA, RIGA_MASSIMA);
  }
}

// onda del look, con una seconda armonica più o meno marcata;
// anche nel silenzio la superficie resta viva
function ondulazioneColonna(colonna, look) {
  return (
    sin(colonna * look.ondaLarghezza + tempo * look.ondaVelocita) *
      look.ondaAltezza +
    sin(colonna * look.ondaLarghezza * 2.7 - tempo * look.ondaVelocita * 1.6) *
      look.ondaAltezza *
      look.tremolio
  );
}

// valore interpolato fra due bande vicine: la curva resta morbida
function valoreColonna(colonna) {
  const posizione = (colonna / (COLONNE - 1)) * (NUM_BANDE - 1);
  const prima = floor(posizione);
  const seconda = Math.min(prima + 1, NUM_BANDE - 1);
  const frazione = posizione - prima;

  return lerp(bande[prima], bande[seconda], frazione);
}

// ============================================================
// INCRESPATURE  -  sommate alla cresta, poi dimenticate
// ============================================================
function aggiornaIncrespature(dt) {
  spostamenti.fill(0);

  for (let i = increspature.length - 1; i >= 0; i--) {
    const increspatura = increspature[i];
    increspatura.tempo += dt;

    if (increspatura.tempo >= DURATA_INCRESPATURA) {
      increspature.splice(i, 1);
      continue;
    }

    const ampiezza =
      increspatura.forza * Math.exp(-increspatura.tempo / TEMPO_DECADIMENTO);

    const prima = Math.max(0, increspatura.colonna - RAGGIO_INCRESPATURA);
    const ultima = Math.min(
      COLONNE - 1,
      increspatura.colonna + RAGGIO_INCRESPATURA,
    );

    for (let c = prima; c <= ultima; c++) {
      const distanza =
        Math.abs(c - increspatura.colonna) / (RAGGIO_INCRESPATURA + 1);
      const peso = (1 - distanza) * (1 - distanza);

      spostamenti[c] -= ampiezza * peso;
    }
  }
}

// ============================================================
// PIOGGIA
// ============================================================
function popolaPioggia(look) {
  // qualche goccia già in volo, così piove fin dal primo fotogramma
  for (let i = 0; i < GOCCE_INIZIALI; i++) {
    creaGoccia(
      floor(random(NUM_BANDE)),
      random(0, RIGA_ACQUA * CELLA_ALTEZZA),
      look,
    );
  }
}

function aggiornaPioggia(dt, look) {
  // l'ampiezza globale e il look decidono quanto piove in ogni zona
  const fattoreAmpiezza = lerp(FATTORE_AMPIEZZA_MIN, 1, ampiezzaSmussata);
  const puoPiovere = stato !== STATO.FINITO;

  if (puoPiovere) {
    for (let b = 0; b < NUM_BANDE; b++) {
      const probabilita =
        lerp(PROBABILITA_MIN, PROBABILITA_MAX, bande[b]) *
        look.densita *
        fattoreAmpiezza;

      if (random() < probabilita * dt) creaGoccia(b, undefined, look);
    }
  }

  // il vento del look vale per tutte le gocce, comprese quelle già in volo
  const vento =
    look.vento + sin(tempo * look.ventoVelocita) * look.ventoOscillazione;

  for (let i = gocce.length - 1; i >= 0; i--) {
    const goccia = gocce[i];
    goccia.y += goccia.velocita * dt;
    goccia.x += vento * dt;

    // la scia si costruisce a intervalli regolari, come un'immagine residua
    if (look.scia > 0) {
      goccia.tempoScia += dt;

      if (goccia.tempoScia >= INTERVALLO_SCIA) {
        goccia.tempoScia -= INTERVALLO_SCIA;
        goccia.scia.push({ x: goccia.x, y: goccia.y });

        while (goccia.scia.length > look.scia) goccia.scia.shift();
      }
    } else if (goccia.scia.length > 0) {
      goccia.scia.length = 0;
    }

    // portata via dal vento oltre un lato: la goccia è persa
    if (
      goccia.x < -CELLA_LARGHEZZA ||
      goccia.x > AREA_LARGHEZZA + CELLA_LARGHEZZA
    ) {
      gocce.splice(i, 1);
      continue;
    }

    const colonna = constrain(
      floor(goccia.x / CELLA_LARGHEZZA),
      0,
      COLONNE - 1,
    );

    // toccata l'acqua, la goccia sparisce e lascia un colpetto alla cresta
    if (goccia.y >= superficie[colonna] * CELLA_ALTEZZA) {
      if (increspature.length < MAX_INCRESPATURE) {
        increspature.push({
          colonna: colonna,
          forza: FORZA_INCRESPATURA,
          tempo: 0,
        });
      }

      gocce.splice(i, 1);
    }
  }
}

function creaGoccia(banda, yIniziale, look) {
  if (gocce.length >= MAX_GOCCE) return;

  const valore = bande[banda];

  // nel PIANO_BASSO che sale, sempre più gocce usano i caratteri sottili
  const caratteri =
    random() < look.evoluzione ? PB_CARATTERI_ACUTI : look.caratteriPioggia;

  // posizione, carattere, velocità, lunghezza e tono scelti una volta sola
  gocce.push({
    x: (banda + random()) * LARGHEZZA_ZONA,
    y: yIniziale === undefined ? -CELLA_ALTEZZA : yIniziale,
    velocita:
      random(VELOCITA_PIOGGIA_MIN, VELOCITA_PIOGGIA_MAX) * look.velocita,
    carattere: random(caratteri),
    lunghezza:
      look.lunghezzaBase +
      (valore > 0.5 ? 1 : 0) +
      (valore > 0.8 ? look.lunghezzaBanda : 0),
    indiceColore: floor(random(coloriPioggia.length)),
    scia: [],
    tempoScia: 0,
  });
}

// ============================================================
// DISEGNO
// ============================================================
function disegnaAcqua(look) {
  textSize(DIMENSIONE_CARATTERE);

  for (let c = 0; c < COLONNE; c++) {
    const x = ORIGINE_AREA_X + (c + 0.5) * CELLA_LARGHEZZA;
    const riga = superficie[c];
    const valore = valoreColonna(c);

    // cresta: la luminosità segue la banda, con un luccichio lento nei look
    // che lo prevedono (mai un flash)
    const luccichio = sin(tempo * 0.9 + c * 0.35) * look.luccichio * 0.25;
    let indiceCresta = floor(
      constrain(valore + luccichio, 0, 1) * (PASSI_CRESTA - 1),
    );
    indiceCresta = constrain(indiceCresta, 0, PASSI_CRESTA - 1);

    fill(coloriCresta[indiceCresta]);
    text("~", x, ORIGINE_AREA_Y + (riga + 0.5) * CELLA_ALTEZZA);

    // corpo: due righe di raccordo, poi una rampa di punti sempre più rada
    for (let r = floor(riga) + 1; r < RIGHE; r++) {
      const profondita = r - riga;
      let carattere = "";

      if (profondita < 1.5) {
        carattere = "-";
      } else if (profondita < 2.5) {
        carattere = "=";
      } else if (profondita < 4 || (r + c) % look.passoCorpo === 0) {
        carattere = ".";
      } else {
        continue;
      }

      let indiceCorpo = floor(
        (profondita / (RIGHE - riga)) * (PASSI_CORPO - 1),
      );
      indiceCorpo = constrain(indiceCorpo, 0, PASSI_CORPO - 1);

      fill(coloriCorpo[indiceCorpo]);
      text(carattere, x, ORIGINE_AREA_Y + (r + 0.5) * CELLA_ALTEZZA);
    }
  }
}

function disegnaPioggia() {
  textSize(DIMENSIONE_CARATTERE);

  for (const goccia of gocce) {
    // la scia usa toni sempre più vicini al fondo: nessuna trasparenza
    for (let k = 0; k < goccia.scia.length; k++) {
      const indice = floor((k / goccia.scia.length) * (PASSI_SCIA - 1));

      fill(coloriScie[indice]);
      text(
        goccia.carattere,
        ORIGINE_AREA_X + goccia.scia[k].x,
        ORIGINE_AREA_Y + goccia.scia[k].y,
      );
    }

    fill(coloriPioggia[goccia.indiceColore]);

    for (let k = 0; k < goccia.lunghezza; k++) {
      const y = goccia.y - k * CELLA_ALTEZZA;

      if (y < 0) continue;

      text(goccia.carattere, ORIGINE_AREA_X + goccia.x, ORIGINE_AREA_Y + y);
    }
  }
}

// ============================================================
// AVVISI E SCHERMATA FINALE
// ============================================================
function disegnaAvviso() {
  if (stato === STATO.IN_RIPRODUZIONE || stato === STATO.FINITO) return;

  textSize(DIMENSIONE_AVVISO);
  fill(coloreAvviso);
  text(
    stato === STATO.INIZIO ? "CLICCA PER AVVIARE" : "CLICCA PER RIPRENDERE",
    0,
    0,
  );
}

function disegnaFine() {
  if (stato !== STATO.FINITO) return;
  if (tempoDopoFine < ATTESA_DOPO_FINE) return;

  const alfa = constrain(
    (tempoDopoFine - ATTESA_DOPO_FINE) / DISSOLVENZA_FINE,
    0,
    1,
  );

  // velo scuro sopra l'acqua ferma, poi le scritte che affiorano piano
  fill(red(coloreFondo), green(coloreFondo), blue(coloreFondo), 220 * alfa);
  rect(ORIGINE_AREA_X, ORIGINE_AREA_Y, AREA_LARGHEZZA, AREA_ALTEZZA);

  fill(red(coloreAvviso), green(coloreAvviso), blue(coloreAvviso), 255 * alfa);

  textSize(DIMENSIONE_FINE);
  text("FINE", 0, Y_FINE);

  textSize(DIMENSIONE_AVVISO);
  text("clicca per ricominciare", 0, Y_RICOMINCIA);

  textSize(DIMENSIONE_FINE_TESTO);
  text("Little Slime's Adventure", 0, Y_TITOLO);
  text("Spencer_YK", 0, Y_AUTORE);
}

// ============================================================
// DEBUG  -  dati, barre ASCII e tasti di salto
// ============================================================
function disegnaDebug(posizione, attivo) {
  if (!DEBUG) return;

  textAlign(LEFT, TOP);
  textSize(DIMENSIONE_DEBUG);
  fill(coloreDebug);

  const x = ORIGINE_AREA_X + 8;
  let y = ORIGINE_AREA_Y + 8;

  text("tempo " + posizione.toFixed(2) + " s", x, y);
  y += ALTEZZA_RIGA_DEBUG;

  text("look " + attivo.nome, x, y);
  y += ALTEZZA_RIGA_DEBUG;

  text("evoluzione PIANO_BASSO " + attivo.evoluzione.toFixed(2), x, y);
  y += ALTEZZA_RIGA_DEBUG;

  text("stato " + stato, x, y);
  y += ALTEZZA_RIGA_DEBUG;

  text("-> +10s  <- -10s  F finale  N sezione", x, y);
  y += ALTEZZA_RIGA_DEBUG + 4;

  for (let i = 0; i < BANDE_DEBUG; i++) {
    text(barra(bande[i]) + " " + bande[i].toFixed(2), x, y);
    y += ALTEZZA_RIGA_DEBUG;
  }

  textAlign(CENTER, CENTER);
}

function barra(valore) {
  const pieni = round(constrain(valore, 0, 1) * LARGHEZZA_BARRA);

  return "#".repeat(pieni) + "-".repeat(LARGHEZZA_BARRA - pieni);
}

// ============================================================
// TAVOLOZZE PRECALCOLATE
// ============================================================
function aggiornaTavolozze(attivo) {
  if (attivo.chiave === chiaveTavolozza) return;

  chiaveTavolozza = attivo.chiave;
  preparaTavolozze(attivo.look);
}

function preparaTavolozze(look) {
  const pioggiaScuro = colore(look.pioggiaScuro);
  const pioggiaChiaro = colore(look.pioggiaChiaro);
  const crestaScura = colore(look.crestaScura);
  const crestaChiara = colore(look.crestaChiara);
  const corpoSuperficie = colore(look.corpoSuperficie);
  const corpoFondo = colore(look.corpoFondo);

  coloriPioggia = [];

  for (let i = 0; i < PASSI_COLORE_PIOGGIA; i++) {
    coloriPioggia.push(
      lerpColor(pioggiaScuro, pioggiaChiaro, i / (PASSI_COLORE_PIOGGIA - 1)),
    );
  }

  coloriCresta = [];

  for (let i = 0; i < PASSI_CRESTA; i++) {
    coloriCresta.push(
      lerpColor(crestaScura, crestaChiara, i / (PASSI_CRESTA - 1)),
    );
  }

  coloriCorpo = [];

  for (let i = 0; i < PASSI_CORPO; i++) {
    coloriCorpo.push(
      lerpColor(corpoSuperficie, corpoFondo, i / (PASSI_CORPO - 1)),
    );
  }

  // la scia va dal colore della goccia fino al fondo: più vecchia, più spenta
  coloriScie = [];

  for (let i = 0; i < PASSI_SCIA; i++) {
    coloriScie.push(
      lerpColor(pioggiaScuro, coloreFondo, 1 - i / (PASSI_SCIA - 1)),
    );
  }
}

// i colori dei look sono stringhe; quelli fusi sono già oggetti p5.Color
function colore(valore) {
  return typeof valore === "string" ? color(valore) : valore;
}

// ============================================================
// INTERAZIONE E FINESTRA
// ============================================================
async function mousePressed() {
  if (!brano) return;

  // il contesto audio si sblocca in modo asincrono: play() deve attendere
  // che sia davvero attivo, altrimenti il primo clic resta senza suono
  await userStartAudio();

  if (stato === STATO.INIZIO) {
    avvia();
  } else if (stato === STATO.IN_RIPRODUZIONE) {
    mettiInPausa();
  } else if (stato === STATO.PAUSA) {
    riprendi();
  } else if (stato === STATO.FINITO && tempoDopoFine >= ATTESA_DOPO_FINE) {
    riavvia();
  }
}

function avvia() {
  brano.play();
  inizioBrano = getAudioContext().currentTime + 0.1;
  posizionePausa = 0;
  stato = STATO.IN_RIPRODUZIONE;
}

function mettiInPausa() {
  posizionePausa = posizioneBrano();
  brano.pause();
  stato = STATO.PAUSA;
}

function riprendi() {
  brano.play();
  inizioBrano = getAudioContext().currentTime + 0.1 - posizionePausa;
  stato = STATO.IN_RIPRODUZIONE;
}

function riavvia() {
  azzeraTutto();
  brano.play(); // a brano finito play() lo fa ripartire dall'inizio
  inizioBrano = getAudioContext().currentTime + 0.1;
  posizionePausa = 0;
  tempoDopoFine = 0;
  stato = STATO.IN_RIPRODUZIONE;
}

function azzeraTutto() {
  gocce = [];
  increspature = [];
  superficie = new Array(COLONNE).fill(RIGA_ACQUA);
  spostamenti = new Array(COLONNE).fill(0);
  bande.fill(0);
  spettro = [];
  bassoSmussato = 0;
  ampiezzaSmussata = 0;
  tempo = 0;
  ultimoIndiceLook = -1;
  chiaveTavolozza = "";
  popolaPioggia(LOOK.INIZIO);
}

// i tasti di salto esistono solo con DEBUG: servono a provare le sezioni
function keyPressed() {
  if (!DEBUG || stato !== STATO.IN_RIPRODUZIONE) return;

  if (keyCode === RIGHT_ARROW) {
    saltaA(posizioneBrano() + 10);
    return false;
  }

  if (keyCode === LEFT_ARROW) {
    saltaA(posizioneBrano() - 10);
    return false;
  }

  if (key === "f" || key === "F") {
    saltaA(inizioFinale() - 5);
    return false;
  }

  if (key === "n" || key === "N") {
    saltaASezioneSuccessiva();
    return false;
  }
}

function saltaA(secondi) {
  if (stato !== STATO.IN_RIPRODUZIONE) return;

  const destinazione = constrain(secondi, 0, brano.duration() - 0.05);

  brano.jump(destinazione);

  // riallinea l'orologio: la posizione riparte dal punto raggiunto
  inizioBrano = getAudioContext().currentTime + 0.1 - destinazione;
}

function saltaASezioneSuccessiva() {
  const posizione = posizioneBrano();

  for (const sezione of TIMELINE) {
    if (sezione.inizio > posizione + 0.05) {
      saltaA(sezione.inizio);
      return;
    }
  }
}

function inizioFinale() {
  for (const sezione of TIMELINE) {
    if (sezione.look === "FINALE") return sezione.inizio;
  }

  return 0;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  // le posizioni sono relative all'area 800x600: non serve altro
}
