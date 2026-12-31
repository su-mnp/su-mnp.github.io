/* Documents réservés à l'enseignant (rapports d'essai des sujets).
 *
 * Leur liste est chiffrée comme les documents eux-mêmes (scripts/chiffrer.mjs) : sans le mot de passe de
 * l'enseignant, le site ne montre ni les titres ni les liens. Ce script, avec static/verrou.js :
 *  - sur la page /enseignant/, affiche la liste une fois le mot de passe donné (ou la clé gardée) ;
 *  - sur la page d'un sujet, ajoute le lien vers son rapport si l'appareil garde la clé, et rien sinon.
 */
(function () {
  "use strict";
  // Les chemins de la liste sont relatifs à la racine du site, qui est le dossier de ce script.
  var RACINE = new URL(".", document.currentScript.src);
  function lienVers(d, texte) {
    var a = document.createElement("a");
    a.href = "#";
    a.dataset.verrou = new URL(d.enc, RACINE).href; a.dataset.groupe = "enseignant"; a.dataset.type = d.type; a.dataset.nom = d.nom; a.dataset.titre = d.titre;
    a.textContent = texte;
    return a;
  }
  function etiquette() {
    var s = document.createElement("span");
    s.className = "tag tag-enseignant";
    s.innerHTML = '<i class="bi bi-lock-fill" aria-hidden="true"></i><span class="sr">réservé à l\'enseignant</span>';
    return s;
  }

  // Page de l'enseignant
  var porte = document.querySelector(".enseignant-ouvrir");
  if (porte) {
    var contenu = document.querySelector(".enseignant-contenu");
    var affiche = function (texte) {
      var docs = JSON.parse(texte);
      contenu.querySelectorAll("ul[data-etats]").forEach(function (ul) {
        var etats = ul.dataset.etats.split(",");
        ul.textContent = "";
        docs.filter(function (d) { return etats.indexOf(d.etat) >= 0; }).forEach(function (d) {
          var li = document.createElement("li"), a = lienVers(d, d.titre), note = document.createElement("span");
          a.insertBefore(etiquette(), a.firstChild);
          note.className = "note";
          note.textContent = (d.etat === "proposé" ? "" : d.etat === "version précédente" ? "version précédente du sujet · " : d.etat + " · ") + "PDF, " + d.taille;
          li.appendChild(a); li.appendChild(document.createTextNode(" ")); li.appendChild(note);
          ul.appendChild(li);
        });
      });
      porte.parentNode.hidden = true;
      contenu.hidden = false;
    };
    porte.addEventListener("verrou:ouvert", function (e) { affiche(e.detail.texte); });
    window.Verrou.sansDemander(porte).then(function (texte) { if (texte) affiche(texte); });
    contenu.querySelector(".enseignant-fermer").addEventListener("click", function (e) {
      e.preventDefault();
      window.Verrou.oublie(porte);
      contenu.hidden = true;
      porte.parentNode.hidden = false;
    });
  }

  // Page d'un sujet
  var place = document.querySelector("p.reserve-enseignant[data-liste]");
  if (place) {
    var faux = document.createElement("a");
    faux.dataset.verrou = place.dataset.liste; faux.dataset.groupe = "enseignant";
    window.Verrou.sansDemander(faux).then(function (texte) {
      if (!texte) return;
      var titre = document.title, docs = JSON.parse(texte).filter(function (d) { return d.sujet && titre.indexOf(d.sujet) >= 0; });
      if (!docs.length) return;
      var e = document.createElement("span");
      e.className = "tag-enseignant";
      e.innerHTML = '<i class="bi bi-lock-fill" aria-hidden="true"></i> Réservé à l\'enseignant';
      place.appendChild(e);
      docs.forEach(function (d, i) {
        place.appendChild(document.createTextNode(i ? " · " : " "));
        place.appendChild(lienVers(d, docs.length === 1 ? "Rapport d'essai" : "Rapport d'essai : " + d.titre));
      });
      place.hidden = false;
    });
  }
})();
