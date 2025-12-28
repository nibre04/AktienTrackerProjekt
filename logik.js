// Globale Konstanten
const API_KEY = "d51fvd1r01qhn003ot8gd51fvd1r01qhn003ot90";
const BASE_URL = "https://finnhub.io/api/v1";

/*
    ===========================
    FUNKTIONEN FÜR DIE SUCHE
    ===========================
*/

// Funktion wird bei jedem Tastendruck im Suchfeld aufgerufen
function holeVorschlaege() {
    const eingabeFeld = document.getElementById('nutzerSuche');
    const dropdown = document.getElementById('vorschlagDropdown');

    // Sicherheitscheck, ob überhaupt irgendwelche Elemente existieren --> ohne die Fnktion kann es einen Fehler geben weil kein Value vorhanden 
    if (eingabeFeld == null || dropdown == null) {
        return;
    }

    const suchText = eingabeFeld.value;

    // Erst ab 2 Buchstaben suchen, sonst Liste leeren --> Vermeidung unnötiger API Calls
    if (suchText.length < 2) {
        dropdown.innerHTML = '';
        dropdown.setAttribute('class', 'dropdown-liste d-none');
        return;
    }

    // 1. API Call starten
    fetch(BASE_URL + '/search?q=' + suchText + '&token=' + API_KEY)
        .then(res => res.json())
        .then(jsonDaten => {
            console.log("Suchvorschläge geladen:", jsonDaten);

            // Container leeren
            dropdown.innerHTML = '';

            const trefferListe = jsonDaten.result;

            // Prüfen ob Ergebnisse da sind
            if (trefferListe && trefferListe.length > 0) {
                // Nur die ersten 10 anzeigen --> Dient der Übersichtlichkeit
                let anzahl = trefferListe.length;
                if (anzahl > 10) {
                    anzahl = 10;
                }

                // Schleife durch die Ergebnisse
                for (let i = 0; i < anzahl; i++) {
                    const aktie = trefferListe[i];

                    // Div für den einzelnen Eintrag bauen
                    const eintragDiv = document.createElement('div');
                    eintragDiv.setAttribute('class', 'dropdown-eintrag');

                    // Klick-Event hinzufügen
                    eintragDiv.addEventListener('click', function () {
                        eingabeFeld.value = aktie.symbol;
                        dropdown.innerHTML = '';
                        dropdown.setAttribute('class', 'dropdown-liste d-none');
                        // Optional: Direkt zur Analyse gehen
                        starteAnalyse();
                    });

                    // Symbol (fett gedruckt)
                    const symbolSpan = document.createElement('span');
                    symbolSpan.setAttribute('class', 'dropdown-kuerzel me-2');
                    symbolSpan.innerHTML = aktie.symbol;

                    // Name des Unterneh.
                    const textSpan = document.createElement('span');
                    textSpan.innerHTML = aktie.description;

                    // Zusammenfügen
                    eintragDiv.appendChild(symbolSpan);
                    eintragDiv.appendChild(textSpan);
                    dropdown.appendChild(eintragDiv);
                }

                // Dropdown sichtbar machen
                dropdown.setAttribute('class', 'dropdown-liste');
            }
        })
        .catch(fehler => {
            console.log("Fehler bei der Suche: " + fehler);
        });
}

// Wird beim Klick auf den "Suchen"-Button ausgeführt
function starteAnalyse() {
    const eingabeFeld = document.getElementById('nutzerSuche');

    if (eingabeFeld.value == "") {
        alert("Bitte geben Sie ein Kürzel ein.");
        return;
    }

    // Alles abschneiden, falls der User "AAPL - Apple Inc" ausgewählt hat
    let symbol = eingabeFeld.value;
    if (symbol.indexOf(' ') > -1) {
        // Nur das erste Wort nehmen (das Symbol) --> Durch die Auswahl im Dropdown wäre sonst Symbol und Name dabei. Daher wird hier abgeschnitten
        symbol = symbol.split(' ')[0];
    }

    // Weiterleitung zur Detailseite
    window.location.href = 'details.html?symbol=' + symbol;
}


/*
    ===========================
    FUNKTIONEN FÜR DETAILS.HTML
    ===========================
*/

// Hauptfunktion für die Detailseite
function holeAktienDetails() {
    // URL Parameter auslesen
    const params = new URLSearchParams(window.location.search);
    const symbol = params.get('symbol');

    if (symbol == null) {
        // Wenn kein Symbol da ist, zurück zur Startseite
        window.location.href = 'index.html';
        return;
    }

    // 1. Profil-Daten abrufen (Firmenname, Logo usw.)
    fetch(BASE_URL + '/stock/profile2?symbol=' + symbol + '&token=' + API_KEY)
        .then(res => res.json())
        .then(profilDaten => {
            console.log("Profil geladen:", profilDaten);

            // 2. Kurs-Daten abrufen (verschachtelt --> bietet Sicherheit, das beides lädt)
            fetch(BASE_URL + '/quote?symbol=' + symbol + '&token=' + API_KEY)
                .then(res => res.json())
                .then(quoteDaten => {
                    console.log("Kurse geladen:", quoteDaten);

                    // Ladebildschirm wegmachen
                    document.getElementById('ladeBildschirm').setAttribute('class', 'd-none');
                    document.getElementById('aktienDetailBereich').setAttribute('class', '');

                    // Daten in die HTML Elemente schreiben
                    fuelleDetailSeite(profilDaten, quoteDaten, symbol);

                    // Extra: News laden
                    holeNachrichten(symbol);

                    // Extra: Company Profile Liste füllen
                    fuelleProfilListe(profilDaten);
                });
        })
        .catch(err => {
            console.log("Fehler beim Laden: " + err);
            document.getElementById('ladeBildschirm').innerHTML = '<p class="text-danger">Fehler beim Laden der Daten.</p>';
        });
}

function fuelleDetailSeite(profil, quote, symbol) {
    // Texte setzen
    document.getElementById('anzeigeFirmenName').innerHTML = profil.name;
    document.getElementById('anzeigeKuerzel').innerHTML = symbol;

    if (profil.finnhubIndustry) {
        document.getElementById('anzeigeBranche').innerHTML = profil.finnhubIndustry;
    } else {
        document.getElementById('anzeigeBranche').innerHTML = '-';
    }

    // Logo setzen
    const logoImg = document.getElementById('firmenLogo');
    if (profil.logo) {
        logoImg.src = profil.logo;
    } else {
        logoImg.style.display = 'none';
    }

    // Preise formatieren und setzen
    document.getElementById('anzeigeAktuellerKurs').innerHTML = quote.c;
    document.getElementById('wertEroeffnung').innerHTML = quote.o;
    document.getElementById('wertHoch').innerHTML = quote.h;
    document.getElementById('wertTief').innerHTML = quote.l;
    document.getElementById('wertSchlussVortag').innerHTML = quote.pc;
}

function holeNachrichten(symbol) {
    // Berechnung für das Datum: Heute und 7 Tage zurück
    const heute = new Date();
    const heuteString = heute.toISOString().split('T')[0];

    const vorWoche = new Date();
    vorWoche.setDate(vorWoche.getDate() - 7);
    const vorWocheString = vorWoche.toISOString().split('T')[0];

    const container = document.getElementById('nachrichtenBereich');

    fetch(BASE_URL + '/company-news?symbol=' + symbol + '&from=' + vorWocheString + '&to=' + heuteString + '&token=' + API_KEY)
        .then(res => res.json())
        .then(newsListe => {
            container.innerHTML = ''; // Ladesymbol entfernen

            if (newsListe.length == 0) {
                container.innerHTML = '<p>Keine Nachrichten gefunden.</p>';
                return;
            }

            // Nur die ersten 3 nehmen
            for (let i = 0; i < 3; i++) {
                const artikel = newsListe[i];

                // Element bauen
                const div = document.createElement('div');
                div.setAttribute('class', 'mb-3 pb-2 border-bottom');

                const headline = document.createElement('h6');
                headline.setAttribute('class', 'fw-bold mb-1');
                headline.innerHTML = artikel.headline;

                const link = document.createElement('a');
                link.href = artikel.url;
                link.target = "_blank";
                link.innerHTML = "Artikel lesen";
                link.setAttribute('class', 'small');

                div.appendChild(headline);
                div.appendChild(link);
                container.appendChild(div);
            }
        })
        .catch(err => {
            console.log("News konnten nicht geladen werden");
            container.innerHTML = '-';
        });
}

function fuelleProfilListe(profil) {
    const container = document.getElementById('companyProfileList');
    container.innerHTML = ''; // "Lade..." Text entfernen

    // Hilfsfunktion um Zeilen zu bauen
    function erstelleZeile(label, wert) {
        const div = document.createElement('div');
        div.setAttribute('class', 'd-flex justify-content-between py-2 border-bottom');

        const labelSpan = document.createElement('span');
        labelSpan.setAttribute('class', 'text-secondary');
        labelSpan.innerHTML = label;

        const wertSpan = document.createElement('span');
        wertSpan.setAttribute('class', 'fw-bold');
        // Prüfen, ob wert existiert
        if (wert) {
            wertSpan.innerHTML = wert;
        } else {
            wertSpan.innerHTML = '-';
        }

        div.appendChild(labelSpan);
        div.appendChild(wertSpan);
        return div;
    }

    container.appendChild(erstelleZeile('Land', profil.country));
    container.appendChild(erstelleZeile('Währung', profil.currency));
    container.appendChild(erstelleZeile('Börse', profil.exchange));
    container.appendChild(erstelleZeile('IPO Datum', profil.ipo));
    container.appendChild(erstelleZeile('Marktkapitalisierung (Mio)', profil.marketCapitalization));
}


/*
    ===========================
    FUNKTIONEN FÜR MARKT.HTML
    ===========================
*/

function initialisiereMarktSeite() {
    const aktienListe = ['AAPL', 'MSFT', 'TSLA', 'AMZN', 'GOOGL'];
    const tabelle = document.getElementById('marktTabelleInhalt');

    // Tabelle erst mal leeren
    if (tabelle) {
        tabelle.innerHTML = '';

        // Wir gehen die Liste durch und holen für jede Aktie die Daten
        for (let i = 0; i < aktienListe.length; i++) {
            const symbol = aktienListe[i];

            fetch(BASE_URL + '/quote?symbol=' + symbol + '&token=' + API_KEY)
                .then(res => res.json())
                .then(daten => {
                    // Zeile bauen
                    const zeile = document.createElement('tr');

                    // 1. Name/Symbol
                    const tdName = document.createElement('td');
                    tdName.setAttribute('class', 'ps-4 fw-bold');
                    tdName.innerHTML = symbol;

                    // 2. Symbol (Badge) - hier einfach nochmal Symbol
                    const tdSymbol = document.createElement('td');
                    tdSymbol.innerHTML = symbol;

                    // 3. Kurs
                    const tdKurs = document.createElement('td');
                    // ÄNDERUNG: Hier nutzen wir toFixed(2) für 2 Nachkommastellen
                    // Wir prüfen sicherheitshalber, ob daten.c eine Zahl ist
                    const aktuellerKurs = Number(daten.c).toFixed(2);
                    tdKurs.innerHTML = aktuellerKurs;

                    // 4. Änderung
                    const tdChange = document.createElement('td');

                    // Prozentzahl nur mit 2 Nachkommastellen 
                    const aenderungProzent = Number(daten.dp).toFixed(2);

                    if (daten.dp >= 0) {
                        // Hier nutzen wir die gerundete Variable
                        tdChange.innerHTML = '<span class="text-success">+' + aenderungProzent + '%</span>';
                    } else {
                        tdChange.innerHTML = '<span class="text-danger">' + aenderungProzent + '%</span>';
                    }

                    // 5. Button
                    const tdAction = document.createElement('td');
                    tdAction.setAttribute('class', 'text-end pe-4');
                    /* Hier nutzen wir innerHTML weil Button etwas komplexer ist */
                    tdAction.innerHTML = '<a href="details.html?symbol=' + symbol + '" class="btn btn-sm btn-primary">Details</a>';

                    zeile.appendChild(tdName);
                    zeile.appendChild(tdSymbol);
                    zeile.appendChild(tdKurs);
                    zeile.appendChild(tdChange);
                    zeile.appendChild(tdAction);

                    tabelle.appendChild(zeile);
                });
        }
    }
}

// Button "Daten aktualisieren" auf der Marktseite
function marktDatenAktualisieren() {
    initialisiereMarktSeite();
}


/*
    ===========================
    FUNKTIONEN FÜR INDEX.HTML 
    ===========================
*/

function initialisiereIndexSeite() {
    // Hole alle Karten über die Klasse 
    const karten = document.getElementsByClassName('aktien-box');

    // Gehe durch alle Karten durch
    for (let i = 0; i < karten.length; i++) {
        const karte = karten[i];

        // Symbol suchen
        const label = karte.querySelector('.symbol-text');
        if (label) {
            const symbol = label.innerText; // z.B. AAPL

            // Daten laden
            fetch(BASE_URL + '/quote?symbol=' + symbol + '&token=' + API_KEY)
                .then(res => res.json())
                .then(daten => {
                    // Elemente in der Karte finden
                    const kursElement = karte.querySelector('.kurs-aktuell');
                    const aenderungElement = karte.querySelector('.kurs-diff');

                    if (kursElement) {
                        kursElement.innerHTML = '$' + daten.c;
                    }
                    if (aenderungElement) {
                        // Prozentanzeige
                        aenderungElement.innerHTML = daten.dp + '%';
                        if (daten.dp >= 0) {
                            aenderungElement.style.color = 'green';
                        } else {
                            aenderungElement.style.color = 'red';
                        }
                    }
                });
        }
    }
}

// Globaler Event Listener für das Laden der Seite
// Prüft welche Seite offen ist anhand der vorhandenen Elemente
window.onload = function () {
    // Wenn wir auf der Detailseite sind
    if (document.getElementById('anzeigeFirmenName')) {
        holeAktienDetails();
    }

    // Wenn wir auf der Marktseite sind (Tabelle existiert)
    if (document.getElementById('marktTabelleInhalt')) {
        initialisiereMarktSeite();
    }

    // Wenn wir auf der Indexseite sind (Suche existiert, aber nicht die Details)
    if (document.getElementById('nutzerSuche') && !document.getElementById('anzeigeFirmenName')) {
        initialisiereIndexSeite();
    }
};