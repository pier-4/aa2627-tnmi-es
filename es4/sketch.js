// E4. Data art audiovisiva
//
// Dati: tredici settimane di allenamento e alimentazione, dal 27 agosto al
//   25 novembre 2026; una riga per settimana, con peso medio settimanale,
//   kcal e passi medi giornalieri, km corsi, minuti in bici e palestra.
// Fonte: i miei dati personali di allenamento e alimentazione, tenuti in un
//   foglio di calcolo e salvati in dati.csv nella cartella dello sketch.
//   Sono pubblicati deliberatamente: non identificano altre persone.
// Suono: passi → grado della scala pentatonica su due ottave; corsa → nota
//   facoltativa una quinta sopra, con volume proporzionale ai km; bici →
//   durata della nota; kcal → frequenza del filtro passa-basso; peso →
//   frequenza del drone di fondo.
// Parte visiva: passi → diametro del cerchio; palestra → puntini attorno;
//   corsa → linea a sinistra; bici → linea a destra; kcal → colore del
//   cerchio; peso → inclinazione del glifo.
// Crediti: nessun campione, fotografia o font esterno: segni e suoni sono
//   generati dallo sketch.
//
// Obiettivo: trasformare un insieme di dati in un artefatto audiovisivo
// dinamico, in cui gli stessi dati guidino il suono e almeno un medium
// visivo, con corrispondenze motivate dalla loro natura.
//
// Vincoli (dalle specifiche della consegna,
// https://codestesie.it/aa2627/tnmi/attivita/es4/):
// - canvas grande quanto la finestra, creato con windowWidth e windowHeight e
//   ridimensionato con resizeCanvas() in windowResized(); il contenuto
//   principale resta entro 800x600 pixel
// - dati letti con await loadTable("dati.csv", ",", "header") dentro
//   async function setup(), senza preload(), che p5.js 2 non usa più; il
//   secondo parametro è il separatore, non "csv"
// - suono e parte visiva guidati dagli stessi dati
// - p5.sound.js 0.4 caricato subito dopo p5.js dall'indirizzo
//   https://cdn.jsdelivr.net/npm/p5.sound@0.4/dist/p5.sound.min.js
// - codice audio scritto per la versione 0.4 secondo la guida
//   https://codestesie.it/guide/p5sound-p5js2/ (capitolo 11 per la sintesi),
//   che vale più degli esempi trovati online: niente sintetizzatori pronti,
//   nessuna conversione MIDI pronta, frequenza calcolata a mano
// - audio avviato da un'azione dell'utente, con userStartAudio() in
//   mousePressed(); fino al clic compare un invito
// - risultato dinamico, con una settimana ogni due secondi misurata con
//   millis(), poi interattivo con il mouse e la barra spaziatrice
// - casualità solo se legata ai dati: il tremolio delle linee prende
//   l'ampiezza dalle kcal
// - niente assi né scale graduate; la legenda è senza numeri
// - una classe Settimana, con le proprietà inizializzate nel costruttore e i
//   metodi suona() e disegna(), una per ogni riga del CSV
// - i puntini piccoli usano circle(), non point()
// - niente dati che identificano altre persone
// - anteprima "preview.png" con un fotogramma rappresentativo del risultato

// AREA E COMPOSIZIONE
const AREA_LARGHEZZA = 800;
const AREA_ALTEZZA = 600;
const CARD_LARGHEZZA = 96;
const CARD_ALTEZZA = 124;
const CARD_RAGGIO = 3;
const CORDA_ALTEZZA = 12;
const X_MIN = -330;
const X_MAX = 330;
const Y_RIGA_ALTA = -110;
const Y_RIGA_BASSA = 110;
const NUMERO_PRIMA_RIGA = 7;

// SEGNI
const CERCHIO_MIN = 8;
const CERCHIO_MAX = 26;
const LINEA_MAX = 34;
const PUNTINO_DIAMETRO = 2.6;
const PUNTINO_DISTANZA = 8;
const INCLINAZIONE_MAX = (4 * Math.PI) / 180; // 4 gradi: qui p5 non è ancora pronto
const TREMOLO_FORZA_MIN = 0.4;
const TREMOLO_FORZA_MAX = 2.2;
const PASSI_TREMOLO = 8;

// NOTE E SUONO
const GRADO_MIN = 0;
const GRADO_MAX = 9;
const NOTA_BASE = 55; // sol3: due ottave della scala pentatonica
const SCALA_PENTATONICA = [0, 2, 4, 7, 9];
const INTERVALLO_QUINTA = 7;
const DRONE_MIN = 110;
const DRONE_MAX = 165;
const FILTRO_MIN = 450;
const FILTRO_MAX = 2600;
const DURATA_NOTA_MIN = 0.25;
const DURATA_NOTA_MAX = 1.35;
const ATTACCO = 0.02;
const DECADIMENTO = 0.1;
const SOSTEGNO = 0.55;
const RILASCIO = 0.12;
const VOLUME_PRINCIPALE = 0.16;
const VOLUME_QUINTA_MAX = 0.08;
const VOLUME_DRONE = 0.035;

// TEMPI
const INTERVALLO_NOTA = 2000;
const RITARDO_IMMAGINE = 100; // il suono arriva circa un decimo più tardi
const TEMPO_PULSAZIONE = 650;
const TEMPO_FADE_DRONE = 1600;

// COLORI
const COLORE_SFONDO = "#f6f2e8";
const COLORE_INCHIOSTRO = "#3d3a35";
const COLORE_LEGENDA = "#7b756a";
// dal più freddo al più caldo: blu polvere, verde salvia, rosa, ocra
const COLORI_KCAL = ["#8496a8", "#9cae94", "#d3a3a0", "#c08a3e"];

let tabella;
let settimane = [];
let estremi;
let coloriKcal = [];

let oscPrincipale;
let filtroPrincipale;
let inviluppoPrincipale;
let oscQuinta;
let inviluppoQuinta;
let oscDrone;

let audioPronto = false;
let avviato = false;
let inizioSequenza = 0;
let ultimoIndiceSonato = -1;
let indiceVisibile = -1;
let sequenzaFinita = false;
let droneInFade = false;

let notaPrincipaleAttiva = false;
let notaQuintaAttiva = false;
let fineNotaPrincipale = 0;
let fineNotaQuinta = 0;

let istanteNota = 0;
let istanteHoverNota = 0;
let indiceHover = -1;
let ultimoHover = -1;

async function setup() {
  createCanvas(windowWidth, windowHeight);
  textAlign(CENTER, CENTER);
  textSize(13);
  strokeCap(ROUND);

  coloriKcal = COLORI_KCAL.map((colore) => color(colore));

  tabella = await loadTable("dati.csv", ",", "header");
  estremi = calcolaEstremi(tabella);

  settimane = [];
  const righe = tabella.getRows();
  for (let i = 0; i < righe.length; i++) {
    settimane.push(new Settimana(righe[i], i, estremi, righe.length));
  }

  creaAudio();
}

function draw() {
  background(COLORE_SFONDO);

  if (audioPronto) aggiornaInviluppi();

  translate(width / 2, height / 2);

  if (!avviato) {
    disegnaInvito();
    disegnaLegenda();
    return;
  }

  aggiornaSequenza();

  const pulsazioneSequenza = pulsazionePer(istanteNota + RITARDO_IMMAGINE);

  for (let i = 0; i <= indiceVisibile && i < settimane.length; i++) {
    const inEsecuzione = i === indiceVisibile && !sequenzaFinita;
    const pulsazione = inEsecuzione ? pulsazioneSequenza : 0;
    const pulsazioneHover =
      sequenzaFinita && i === indiceHover
        ? pulsazionePer(istanteHoverNota)
        : 0;

    settimane[i].disegna(inEsecuzione, max(pulsazione, pulsazioneHover));
  }

  disegnaLegenda();
}

class Settimana {
  constructor(riga, indice, estremi, totale) {
    this.indice = indice;
    this.inizio = riga.getString("inizio");
    this.fine = riga.getString("fine");
    this.passi = riga.getNum("passi");
    this.sedute = riga.getNum("sedute");
    this.corsa = riga.getNum("corsa_km");
    this.bici = riga.getNum("bici_min");
    this.kcal = riga.getNum("kcal");
    this.peso = riga.getNum("peso");

    const posizione = posizioneCartolina(indice, totale);
    this.x = posizione.x;
    this.y = posizione.y;

    const fPassi = frazione(this.passi, estremi.passiMin, estremi.passiMax);
    this.grado = round(lerp(GRADO_MIN, GRADO_MAX, fPassi));
    this.midi =
      NOTA_BASE +
      12 * floor(this.grado / SCALA_PENTATONICA.length) +
      SCALA_PENTATONICA[this.grado % SCALA_PENTATONICA.length];
    this.diametro = lerp(CERCHIO_MIN, CERCHIO_MAX, fPassi);

    this.numeroPuntini = round(this.sedute);
    this.lunghezzaCorsa =
      this.corsa > 0
        ? lerp(
            0,
            LINEA_MAX,
            frazione(this.corsa, estremi.corsaMin, estremi.corsaMax),
          )
        : 0;
    this.lunghezzaBici =
      this.bici > 0
        ? lerp(
            0,
            LINEA_MAX,
            frazione(this.bici, estremi.biciMin, estremi.biciMax),
          )
        : 0;

    this.durataNota = lerp(
      DURATA_NOTA_MIN,
      DURATA_NOTA_MAX,
      frazione(this.bici, estremi.biciMin, estremi.biciMax),
    );
    this.frequenzaFiltro = lerp(
      FILTRO_MIN,
      FILTRO_MAX,
      frazione(this.kcal, estremi.kcalMin, estremi.kcalMax),
    );
    const fPeso = frazione(this.peso, estremi.pesoMin, estremi.pesoMax);
    this.frequenzaDrone = lerp(DRONE_MIN, DRONE_MAX, fPeso);
    this.inclinazione = lerp(-INCLINAZIONE_MAX, INCLINAZIONE_MAX, fPeso);
    this.colore = colorePerKcal(this.kcal, estremi);
    this.forzaTremolio = lerp(
      TREMOLO_FORZA_MIN,
      TREMOLO_FORZA_MAX,
      frazione(this.kcal, estremi.kcalMin, estremi.kcalMax),
    );
  }

  suona() {
    // una nota alla volta: un solo oscillatore principale con il suo inviluppo
    oscPrincipale.freq(frequenzaNota(this.midi));
    filtroPrincipale.freq(this.frequenzaFiltro);
    inviluppoPrincipale.triggerAttack();
    fineNotaPrincipale = millis() + this.durataNota * 1000;
    notaPrincipaleAttiva = true;

    if (this.corsa > 0) {
      const volume =
        VOLUME_QUINTA_MAX *
        frazione(this.corsa, estremi.corsaMin, estremi.corsaMax);
      oscQuinta.freq(frequenzaNota(this.midi + INTERVALLO_QUINTA));
      oscQuinta.amp(volume, 0.02);
      inviluppoQuinta.triggerAttack();
      fineNotaQuinta = millis() + this.durataNota * 1000 * 0.8;
      notaQuintaAttiva = true;
    } else if (notaQuintaAttiva) {
      inviluppoQuinta.triggerRelease();
      notaQuintaAttiva = false;
    }

    // il drone cambia frequenza dolcemente, seguendo il peso della settimana
    oscDrone.freq(this.frequenzaDrone, 0.6);
  }

  disegna(inEsecuzione, pulsazione) {
    push();
    translate(this.x, this.y);
    rotate(this.inclinazione);

    stroke(COLORE_INCHIOSTRO);
    strokeWeight(1);
    noFill();
    disegnaLineaTremolante(
      0,
      -CARD_ALTEZZA / 2 - CORDA_ALTEZZA,
      0,
      -CARD_ALTEZZA / 2,
      this.forzaTremolio * 0.5,
      this.indice * 3,
    );

    rectMode(CENTER);
    rect(0, 0, CARD_LARGHEZZA, CARD_ALTEZZA, CARD_RAGGIO);

    strokeWeight(inEsecuzione ? 1.6 : 1);

    if (this.lunghezzaCorsa > 0) {
      const x = -this.diametro / 2 - 3;
      disegnaLineaTremolante(
        x,
        4,
        x - this.lunghezzaCorsa,
        4,
        this.forzaTremolio,
        this.indice * 5,
      );
    }

    if (this.lunghezzaBici > 0) {
      const x = this.diametro / 2 + 3;
      disegnaLineaTremolante(
        x,
        -4,
        x + this.lunghezzaBici,
        -4,
        this.forzaTremolio,
        this.indice * 7,
      );
    }

    stroke(COLORE_INCHIOSTRO);
    strokeWeight(1);
    fill(this.colore);
    circle(0, 0, this.diametro * (1 + pulsazione));

    noStroke();
    fill(COLORE_INCHIOSTRO);
    const raggio = this.diametro / 2 + PUNTINO_DISTANZA;
    for (let i = 0; i < this.numeroPuntini; i++) {
      const angolo = -HALF_PI + (i * TWO_PI) / this.numeroPuntini;
      circle(
        cos(angolo) * raggio,
        sin(angolo) * raggio,
        PUNTINO_DIAMETRO,
      );
    }

    pop();
  }

  contiene(mx, my) {
    return (
      abs(mx - this.x) <= CARD_LARGHEZZA / 2 &&
      abs(my - this.y) <= CARD_ALTEZZA / 2
    );
  }
}

function calcolaEstremi(tabella) {
  const colonne = ["passi", "sedute", "corsa_km", "bici_min", "kcal", "peso"];
  const valori = {};

  for (const colonna of colonne) {
    valori[colonna] = tabella
      .getColumn(colonna)
      .map((valore) => parseFloat(valore));
  }

  return {
    passiMin: Math.min(...valori.passi),
    passiMax: Math.max(...valori.passi),
    seduteMin: Math.min(...valori.sedute),
    seduteMax: Math.max(...valori.sedute),
    corsaMin: Math.min(...valori.corsa_km),
    corsaMax: Math.max(...valori.corsa_km),
    biciMin: Math.min(...valori.bici_min),
    biciMax: Math.max(...valori.bici_min),
    kcalMin: Math.min(...valori.kcal),
    kcalMax: Math.max(...valori.kcal),
    pesoMin: Math.min(...valori.peso),
    pesoMax: Math.max(...valori.peso),
  };
}

function posizioneCartolina(indice, totale) {
  if (indice < NUMERO_PRIMA_RIGA) {
    return {
      x: lerp(X_MIN, X_MAX, indice / (NUMERO_PRIMA_RIGA - 1)),
      y: Y_RIGA_ALTA,
    };
  }

  const indiceSeconda = indice - NUMERO_PRIMA_RIGA;
  const quanti = totale - NUMERO_PRIMA_RIGA;
  const frazioneRiga = quanti > 1 ? indiceSeconda / (quanti - 1) : 0.5;

  return { x: lerp(X_MIN, X_MAX, frazioneRiga), y: Y_RIGA_BASSA };
}

function frazione(valore, minimo, massimo) {
  if (massimo === minimo) return 0.5;
  return constrain((valore - minimo) / (massimo - minimo), 0, 1);
}

function colorePerKcal(kcal, estremi) {
  const t =
    frazione(kcal, estremi.kcalMin, estremi.kcalMax) * (coloriKcal.length - 1);
  const i = min(floor(t), coloriKcal.length - 2);
  return lerpColor(coloriKcal[i], coloriKcal[i + 1], t - i);
}

function frequenzaNota(midi) {
  // al posto della conversione MIDI che non esiste più in p5.sound.js 0.4
  return 440 * pow(2, (midi - 69) / 12);
}

function creaAudio() {
  // la sorgente passa dal filtro all'inviluppo, e l'inviluppo agli altoparlanti
  oscPrincipale = new p5.Oscillator(440, "triangle");
  filtroPrincipale = new p5.LowPass(1200);
  inviluppoPrincipale = new p5.Envelope(
    ATTACCO,
    DECADIMENTO,
    SOSTEGNO,
    RILASCIO,
  );
  oscPrincipale.disconnect();
  oscPrincipale.connect(filtroPrincipale);
  filtroPrincipale.disconnect();
  filtroPrincipale.connect(inviluppoPrincipale);
  oscPrincipale.amp(VOLUME_PRINCIPALE);

  oscQuinta = new p5.Oscillator(660, "sine");
  inviluppoQuinta = new p5.Envelope(
    ATTACCO,
    DECADIMENTO,
    SOSTEGNO * 0.7,
    RILASCIO,
  );
  oscQuinta.disconnect();
  oscQuinta.connect(inviluppoQuinta);
  oscQuinta.amp(0);

  oscDrone = new p5.Oscillator(110, "sine");
  oscDrone.amp(0);
}

async function avviaAudio() {
  await userStartAudio();
  oscPrincipale.start();
  oscQuinta.start();
  oscDrone.start();
  oscDrone.freq(DRONE_MIN);
  oscDrone.amp(VOLUME_DRONE, 0.6);
  audioPronto = true;
}

function avviaSequenza() {
  avviato = true;
  sequenzaFinita = false;
  droneInFade = false;
  inizioSequenza = millis();
  ultimoIndiceSonato = -1;
  indiceVisibile = -1;
  istanteNota = 0;
  indiceHover = -1;
  ultimoHover = -1;

  if (notaPrincipaleAttiva) {
    inviluppoPrincipale.triggerRelease();
    notaPrincipaleAttiva = false;
  }
  if (notaQuintaAttiva) {
    inviluppoQuinta.triggerRelease();
    notaQuintaAttiva = false;
  }

  oscDrone.amp(VOLUME_DRONE, 0.4);
}

function aggiornaSequenza() {
  const trascorso = millis() - inizioSequenza;

  const indiceSonato = floor(trascorso / INTERVALLO_NOTA);
  if (indiceSonato > ultimoIndiceSonato && indiceSonato < settimane.length) {
    ultimoIndiceSonato = indiceSonato;
    istanteNota = millis();
    settimane[indiceSonato].suona();
  }

  // l'immagine entra circa un decimo di secondo dopo la nota
  const visibile = floor((trascorso - RITARDO_IMMAGINE) / INTERVALLO_NOTA);
  indiceVisibile = constrain(visibile, -1, settimane.length - 1);

  if (!sequenzaFinita && trascorso >= settimane.length * INTERVALLO_NOTA) {
    sequenzaFinita = true;
    oscDrone.amp(0, TEMPO_FADE_DRONE / 1000);
    droneInFade = true;
  }

  if (sequenzaFinita) aggiornaHover();
}

function aggiornaInviluppi() {
  const ora = millis();

  if (notaPrincipaleAttiva && ora >= fineNotaPrincipale) {
    inviluppoPrincipale.triggerRelease();
    notaPrincipaleAttiva = false;
  }

  if (notaQuintaAttiva && ora >= fineNotaQuinta) {
    inviluppoQuinta.triggerRelease();
    notaQuintaAttiva = false;
  }
}

function pulsazionePer(istante) {
  const eta = millis() - istante;
  if (eta < 0 || eta > TEMPO_PULSAZIONE) return 0;
  return sin(eta * 0.018) * exp(-eta / 260) * 0.1;
}

function aggiornaHover() {
  const mx = mouseX - width / 2;
  const my = mouseY - height / 2;
  let trovato = -1;

  for (let i = settimane.length - 1; i >= 0; i--) {
    if (settimane[i].contiene(mx, my)) {
      trovato = i;
      break;
    }
  }

  if (trovato === ultimoHover) return;

  ultimoHover = trovato;

  if (trovato === -1) {
    indiceHover = -1;
    return;
  }

  indiceHover = trovato;
  istanteHoverNota = millis();
  settimane[trovato].suona();
}

function disegnaInvito() {
  noStroke();
  fill(COLORE_INCHIOSTRO);
  textSize(15);
  text("clicca per ascoltare le settimane", 0, 0);

  fill(COLORE_LEGENDA);
  textSize(11);
  text("poi passa il mouse sulle cartoline · spazio per ricominciare", 0, 26);
}

function disegnaLegenda() {
  noStroke();
  fill(COLORE_LEGENDA);
  textAlign(LEFT, CENTER);
  textSize(11);
  text(
    "cerchio e nota = passi   ·   puntini = palestra   ·   sinistra e quinta = corsa",
    -AREA_LARGHEZZA / 2 + 20,
    AREA_ALTEZZA / 2 - 34,
  );
  text(
    "destra e durata = bici   ·   colore e filtro = calorie   ·   inclinazione e drone = peso",
    -AREA_LARGHEZZA / 2 + 20,
    AREA_ALTEZZA / 2 - 18,
  );
  textAlign(CENTER, CENTER);
}

function disegnaLineaTremolante(x1, y1, x2, y2, forza, seme) {
  noFill();
  beginShape();
  for (let i = 0; i <= PASSI_TREMOLO; i++) {
    const t = i / PASSI_TREMOLO;
    // l'ampiezza del tremolio viene dalle kcal: resta legata ai dati
    const scarto =
      (noise(seme + t * 2, frameCount * 0.01) - 0.5) * 2 * forza;
    vertex(lerp(x1, x2, t), lerp(y1, y2, t) + scarto);
  }
  endShape();
}

async function mousePressed() {
  if (!audioPronto) {
    await avviaAudio();
    avviaSequenza();
  }
}

function keyPressed() {
  if (key === " " && avviato) {
    avviaSequenza();
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
