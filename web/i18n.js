const phraseRows = [
["THERMAL LABEL EDITOR","THERMAL LABEL EDITOR","ÉDITEUR D’ÉTIQUETTES THERMIQUES"],
["Verifica USB","Check USB","Vérifier USB"],
["Configurazione","Settings","Configuration"],
["Chiudi","Close","Fermer"],
["Salva progetto","Save project","Enregistrer le projet"],
["Apri","Open","Ouvrir"],
["▣ Stampa","▣ Print","▣ Imprimer"],
["Stampa","Print","Imprimer"],
["Interrompi invii","Stop sending","Arrêter les envois"],
["Elementi","Elements","Éléments"],
["Testo","Text","Texte"],
["Codice a barre","Barcode","Code-barres"],
["Immagine","Image","Image"],
["Rettangolo","Rectangle","Rectangle"],
["Ellisse","Ellipse","Ellipse"],
["Linea","Line","Ligne"],
["Modelli","Templates","Modèles"],
["＋ Salva modello","＋ Save template","＋ Enregistrer le modèle"],
["Dati","Data","Données"],
["Importa CSV / Excel","Import CSV / Excel","Importer CSV / Excel"],
["Nessun file caricato","No file loaded","Aucun fichier chargé"],
["Livelli","Layers","Calques"],
["Copia","Copy","Copier"],
["Elimina","Delete","Supprimer"],
["AREA DI LAVORO","WORKSPACE","ESPACE DE TRAVAIL"],
["Anteprima etichetta","Label preview","Aperçu de l’étiquette"],
["Progetto","Design","Projet"],
["Stampa B/N","Print B&W","Impression N&B"],
["Supporto","Media","Support"],
["Etichette 50 × 15 mm","50 × 15 mm labels","Étiquettes 50 × 15 mm"],
["Carta continua 55 mm","55 mm continuous paper","Papier continu 55 mm"],
["Lunghezza (mm)","Length (mm)","Longueur (mm)"],
["Automatica","Automatic","Automatique"],
["Riduci","Zoom out","Réduire"],
["Ingrandisci","Zoom in","Agrandir"],
["Adatta","Fit","Ajuster"],
["Trascina gli elementi per spostarli. Usa il quadratino per ridimensionarli. Ctrl + rotella modifica lo zoom.","Drag elements to move them. Use the square to resize. Ctrl + mouse wheel changes zoom.","Faites glisser les éléments pour les déplacer. Utilisez le carré pour redimensionner. Ctrl + molette modifie le zoom."],
["Adatta PDF alla larghezza","Fit PDF to width","Ajuster le PDF à la largeur"],
["Stampa tutte le pagine","Print all pages","Imprimer toutes les pages"],
["Impostazioni stampa","Print settings","Paramètres d’impression"],
["Copie","Copies","Copies"],
["Contrasto","Contrast","Contraste"],
["Sequenza da","Sequence from","Début de séquence"],
["Righe dati","Data rows","Lignes de données"],
["Riga corrente","Current row","Ligne actuelle"],
["Tutte","All","Toutes"],
["Numerazione progressiva per copia","Increment number per copy","Numérotation par copie"],
["Densità testina (sperimentale)","Printhead density (experimental)","Densité de tête (expérimentale)"],
["Predefinita","Default","Par défaut"],
["Leggera","Light","Légère"],
["Normale","Normal","Normale"],
["Scura","Dark","Sombre"],
["Informazioni sulla densità e sul contrasto","About density and contrast","À propos de la densité et du contraste"],
["La densità della testina è sperimentale e potrebbe restare memorizzata nella stampante. Il contrasto modifica l’anteprima B/N.","Printhead density is experimental and may remain stored in the printer. Contrast changes the B&W preview.","La densité de tête est expérimentale et peut rester mémorisée dans l’imprimante. Le contraste modifie l’aperçu N&B."],
["Proprietà","Properties","Propriétés"],
["Seleziona un elemento.","Select an element.","Sélectionnez un élément."],
["Le modifiche sono salvate automaticamente sul PC. Salva il progetto per conservarne una copia.","Changes are saved automatically on this PC. Save the project to keep a copy.","Les modifications sont enregistrées automatiquement sur ce PC. Enregistrez le projet pour en conserver une copie."],
["Nuovo progetto","New project","Nouveau projet"],
["Esporta anteprima PNG","Export PNG preview","Exporter l’aperçu PNG"],
["Lingua","Language","Langue"],
["Istruzioni di utilizzo","Instructions","Mode d’emploi"],
["Collega e accendi la stampante tramite USB, poi verifica lo stato USB.","Connect and power on the printer via USB, then check USB status.","Connectez et allumez l’imprimante par USB, puis vérifiez l’état USB."],
["Scegli il supporto e aggiungi testo, immagini, QR o codici a barre.","Choose the media and add text, images, QR codes or barcodes.","Choisissez le support et ajoutez du texte, des images, des QR ou des codes-barres."],
["Trascina gli elementi e regola le proprietà. Usa Adatta per vedere tutto il supporto.","Drag elements and adjust their properties. Use Fit to see the whole media.","Déplacez les éléments et réglez leurs propriétés. Utilisez Ajuster pour voir tout le support."],
["Controlla Stampa B/N prima di inviare la stampa. Sul rotolo la lunghezza può essere automatica.","Check Print B&W before printing. Roll length can be automatic.","Vérifiez l’impression N&B avant d’imprimer. La longueur du rouleau peut être automatique."],
["Salva il progetto per riaprirlo. Importa CSV o Excel per le stampe in serie.","Save projects to reopen them. Import CSV or Excel for batch printing.","Enregistrez le projet pour le rouvrir. Importez CSV ou Excel pour les impressions en série."],
["Crediti","Credits","Crédits"],
["Versione del software 1.01","Software version 1.01","Version du logiciel 1.01"],
["Da un’idea di CDO, sviluppato con Codex.","From an idea by CDO, developed with Codex.","Une idée de CDO, développé avec Codex."],
["Testato solo con la stampante Crafts&Co.","Tested only with the Crafts&Co printer.","Testé uniquement avec l’imprimante Crafts&Co."],
["Non ci assumiamo alcuna responsabilità per il funzionamento e l’utilizzo del software.","We accept no responsibility for the operation or use of this software.","Nous déclinons toute responsabilité concernant le fonctionnement et l’utilisation du logiciel."],
["Contenuto","Content","Contenu"],["Formato","Format","Format"],["Dimensione (pt)","Size (pt)","Taille (pt)"],
["Grassetto","Bold","Gras"],["Allineamento","Alignment","Alignement"],["left","Left","Gauche"],["center","Center","Centre"],["right","Right","Droite"],
["Adatta testo alla striscia","Fit text to strip","Adapter le texte à la bande"],
["Pieno","Fill","Remplissage"],["Spessore (mm)","Thickness (mm)","Épaisseur (mm)"],["Colore progetto","Design color","Couleur du projet"],
["Conversione","Conversion","Conversion"],["Foto","Photo","Photo"],["Grafica","Graphic","Graphique"],
["Luminosità","Brightness","Luminosité"],["Contrasto foto","Photo contrast","Contraste photo"],
["Adatta foto al supporto","Fit photo to media","Adapter la photo au support"],
["X (mm)","X (mm)","X (mm)"],["Y (mm)","Y (mm)","Y (mm)"],["Larghezza","Width","Largeur"],["Altezza","Height","Hauteur"],["Rotazione °","Rotation °","Rotation °"],
["Componente","Component","Composant"],["QR + testo","QR + text","QR + texte"],["Striscia","Strip","Bande"],
["Pronto.","Ready.","Prêt."],["Salvataggio locale","Local saving","Enregistrement local"],["Salvataggio in corso…","Saving…","Enregistrement…"],["Salvato sul PC","Saved on this PC","Enregistré sur ce PC"],
["● D1S collegata","● D1S connected","● D1S connectée"],["● USB assente","● USB disconnected","● USB déconnecté"],["● Servizio assente","● Service unavailable","● Service indisponible"],
["Progetto aperto.","Project opened.","Projet ouvert."],["Nome del modello","Template name","Nom du modèle"],
["Creare un nuovo progetto? Le modifiche correnti saranno sostituite.","Create a new project? Current changes will be replaced.","Créer un projet ? Les modifications actuelles seront remplacées."],
["Stampa inviata alla D1S.","Print sent to D1S.","Impression envoyée à la D1S."],["Invii interrotti.","Sending stopped.","Envois interrompus."],
["Interruzione dopo l’invio in corso.","Stopping after the current send.","Arrêt après l’envoi en cours."],
["Progetto non valido","Invalid project","Projet invalide"],["Immagine non disponibile","Image unavailable","Image indisponible"],
["Seleziona un testo, QR o codice a barre.","Select text, QR or a barcode.","Sélectionnez du texte, un QR ou un code-barres."],
["Inserisci campo nel contenuto selezionato","Insert field into selected content","Insérer le champ dans le contenu sélectionné"],
["Servono intestazione e almeno una riga.","A header and at least one row are required.","Un en-tête et au moins une ligne sont nécessaires."],
["Codice non valido. Controlla contenuto e formato.","Invalid code. Check content and format.","Code invalide. Vérifiez le contenu et le format."],
["Massimo 500 etichette per operazione.","Maximum 500 labels per operation.","Maximum 500 étiquettes par opération."],
["Testo oltre 1000 mm. Dividilo in più strisce.","Text exceeds 1000 mm. Split it into strips.","Texte supérieur à 1000 mm. Divisez-le en bandes."],
["Riduci","Zoom out","Réduire"],["Ingrandisci","Zoom in","Agrandir"],["Annulla Ctrl+Z","Undo Ctrl+Z","Annuler Ctrl+Z"],["Ripristina Ctrl+Y","Redo Ctrl+Y","Rétablir Ctrl+Y"]
];
const phraseMap=new Map(phraseRows.map(r=>[r[0],r]));
let uiLanguage="it";
function tr(s){
 if(typeof s!=="string"||uiLanguage==="it")return s;
 let i=uiLanguage==="en"?1:2;
 if(phraseMap.has(s))return phraseMap.get(s)[i];
 for(let [it,en,fr] of phraseRows){
  if(s.startsWith(it+": ")||s.startsWith(it+" ("))return (i===1?en:fr)+s.slice(it.length);
 }
 let m;
 if((m=s.match(/^Pagina (\d+) \/ (\d+)$/)))return (i===1?"Page ":"Page ")+m[1]+" / "+m[2];
 if((m=s.match(/^(\d+) righe disponibili$/)))return m[1]+(i===1?" rows available":" lignes disponibles");
 if((m=s.match(/^Importate (\d+) righe\. Seleziona un elemento e inserisci i campi\.$/)))return i===1?"Imported "+m[1]+" rows. Select an element and insert fields.":m[1]+" lignes importées. Sélectionnez un élément et insérez les champs.";
 if((m=s.match(/^Inviare (\d+) stampe alla D1S\?$/)))return i===1?"Send "+m[1]+" prints to D1S?":"Envoyer "+m[1]+" impressions à la D1S ?";
 if((m=s.match(/^Invio riga (.*)$/)))return (i===1?"Sending row ":"Envoi ligne ")+m[1].replace("copia","copy").replace("pagina","page");
 return s;
}
const originalText=new WeakMap(),originalAttrs=new WeakMap();
function translateTree(root){
 if(root.nodeType===3){
  let p=root.parentElement;if(!p||["SCRIPT","STYLE","TEXTAREA"].includes(p.tagName))return;
  let orig=originalText.get(root);if(orig===undefined){orig=root.nodeValue;originalText.set(root,orig)}
  let translated=tr(orig);if(root.nodeValue!==translated)root.nodeValue=translated;return;
 }
 if(root.nodeType!==1&&root.nodeType!==9)return;
 if(root.nodeType===1){
  if(["SCRIPT","STYLE","TEXTAREA"].includes(root.tagName))return;
  let attrs=originalAttrs.get(root)||{};
  for(let key of ["title","aria-label","placeholder"])if(root.hasAttribute(key)){
   if(attrs[key]===undefined)attrs[key]=root.getAttribute(key);
   root.setAttribute(key,tr(attrs[key]));
  }
  originalAttrs.set(root,attrs);
 }
 for(let n of root.childNodes)translateTree(n);
}
function setLanguage(lang){
 uiLanguage=["it","en","fr"].includes(lang)?lang:"it";
 document.documentElement.lang=uiLanguage;translateTree(document);
 let select=document.getElementById("language");if(select)select.value=uiLanguage;
}
document.addEventListener("DOMContentLoaded",()=>{
 translateTree(document);
 new MutationObserver(records=>{for(let r of records)for(let n of r.addedNodes)translateTree(n)}).observe(document.body,{childList:true,subtree:true});
 let dialog=document.getElementById("settingsDialog");
 document.getElementById("settingsButton").onclick=()=>dialog.showModal();
 document.getElementById("closeSettings").onclick=()=>dialog.close();
 document.getElementById("language").onchange=e=>{setLanguage(e.target.value);if(typeof persist==="function")persist()};
});
