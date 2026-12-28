# Pocket Printer Studio

Editor desktop per etichette termiche su Windows. Versione 1.01.

## Avvio

Scarica il pacchetto Windows dalla sezione Releases, estrailo e avvia
`PocketPrinterStudio.exe`. Mantieni `WebView2Loader.dll` nella stessa cartella.
È richiesto Microsoft Edge WebView2 Runtime. Collega e accendi la stampante
tramite USB prima di verificare la connessione.

## Utilizzo

1. Scegli le etichette 50 × 15 mm oppure la carta continua da 55 mm.
2. Aggiungi testo, immagini, QR, codici a barre, forme o un PDF. Trascina gli
   elementi e modifica le proprietà nel pannello laterale.
3. Usa lo zoom e Adatta per regolare la vista. Sul rotolo continuo la lunghezza
   automatica si aggiorna in base al contenuto.
4. Controlla Progetto e Stampa B/N. Regola contrasto, copie ed eventualmente
   numerazione o righe importate da CSV/Excel.
5. Premi Stampa. Salva il progetto per riaprirlo in seguito. Le modifiche vengono
   salvate automaticamente sul PC.

La configurazione permette di scegliere italiano, inglese o francese e contiene
le istruzioni. Le immagini vengono convertite in bianco e nero per la stampa
termica. Il risultato dipende dalla carta e dalle impostazioni. La densità della
testina è sperimentale e può restare memorizzata nella stampante.

## Compilazione

Su Windows installa Rust con il toolchain Windows e i prerequisiti del linker.
Esegui `cargo build --release --locked`. L'eseguibile si trova in
`target/release/pocket-printer-studio.exe`. Distribuisci anche
`WebView2Loader.dll` per x64 fornita dal runtime di compilazione WebView2.
Per i test esegui `cargo test --locked`.

L'interfaccia è incorporata nell'eseguibile. Rust gestisce la connessione USB
e il salvataggio locale. Il progetto include PDF.js, JsBarcode e QR Code
Generator. Le relative licenze sono in `web/vendor`.

## Crediti e compatibilità

Da un’idea di CDO, sviluppato con Codex.
Testato solo con la stampante Crafts&Co. La compatibilità con altre stampanti
non è garantita.

Non ci assumiamo alcuna responsabilità per il funzionamento e l’utilizzo del
software.
