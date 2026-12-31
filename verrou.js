/* Documents protégés par mot de passe.
 *
 * Le site est public ; seuls quelques documents sont chiffrés (AES-256-GCM, par scripts/chiffrer.mjs).
 * Un lien <a data-verrou="prive/….bin" data-type="application/pdf" data-nom="x.pdf"> demande le mot de
 * passe, en dérive la clé (PBKDF2-SHA256), déchiffre le fichier dans le navigateur et l'ouvre.
 * Format d'un fichier chiffré : sel (16 octets) | vecteur d'initialisation (12) | chiffré et étiquette.
 * Le sel est le même pour tous les documents d'un groupe : la clé, gardée pour la session (ou sur l'appareil
 * si la case est cochée), les ouvre tous. Un mot de passe faux se reconnaît à l'échec du déchiffrement.
 * Un lien qui porte data-groupe="enseignant" appartient au groupe des documents réservés à l'enseignant,
 * qui a son propre mot de passe : sa clé est gardée à part.
 * Le mot de passe de l'enseignant ouvre aussi les documents du cours : leur lien porte alors data-passe, la clé
 * du cours chiffrée avec celle de l'enseignant (même format, en base64 ; ./chiffrer.sh passe-partout).
 */
(function (global) {
  "use strict";
  var ITERATIONS = 600000, STOCK = "verrou-cle";

  function cle(motDePasse, sel) {            // -> ArrayBuffer de 32 octets
    return crypto.subtle.importKey("raw", new TextEncoder().encode(motDePasse), "PBKDF2", false, ["deriveBits"])
      .then(function (k) {
        return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: ITERATIONS }, k, 256);
      });
  }
  function dechiffre(tampon, brut) {         // tampon : ArrayBuffer du fichier chiffré ; brut : la clé
    return crypto.subtle.importKey("raw", brut, "AES-GCM", false, ["decrypt"]).then(function (k) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(tampon, 16, 12) }, k, new Uint8Array(tampon, 28));
    });
  }
  global.Verrou = { cle: cle, dechiffre: dechiffre, sel: function (t) { return new Uint8Array(t, 0, 16); } };
  if (typeof document === "undefined") return;

  var base64 = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); };
  var octets = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }).buffer; };
  var TEXTES = {
    "": ["Document protégé", "Mot de passe communiqué en cours"],
    enseignant: ["Document réservé à l'enseignant", "Mot de passe de l'enseignant"]
  };
  function stock(lien) { return lien.dataset.groupe ? STOCK + "-" + lien.dataset.groupe : STOCK; }
  function cleGardee(lien) {
    try { var s = sessionStorage.getItem(stock(lien)) || localStorage.getItem(stock(lien)); return s ? octets(s) : null; } catch (e) { return null; }
  }
  function garde(lien, brut, durable) {
    try { sessionStorage.setItem(stock(lien), base64(brut)); if (durable) localStorage.setItem(stock(lien), base64(brut)); } catch (e) { /* stockage refusé */ }
  }
  function oublie(lien) { try { sessionStorage.removeItem(stock(lien)); localStorage.removeItem(stock(lien)); } catch (e) { /* idem */ } }

  // Clé du cours tirée du passe-partout du lien, à partir de la clé de l'enseignant.
  function parPasse(lien, brutEns) { return dechiffre(octets(lien.dataset.passe), brutEns); }
  var ENSEIGNANT = { dataset: { groupe: "enseignant" } };
  // Clé utilisable sans rien demander : celle du groupe, sinon celle de l'enseignant à travers le passe-partout.
  function cleDisponible(lien) {
    var brut = cleGardee(lien), ens = !brut && lien.dataset.passe && cleGardee(ENSEIGNANT);
    if (!ens) return Promise.resolve(brut);
    return parPasse(lien, ens).catch(function () { return null; });
  }

  var fichiers = {};
  function charge(lien) {
    var u = lien.dataset.verrou;
    if (!fichiers[u]) fichiers[u] = fetch(new URL(u, document.baseURI)).then(function (r) {
      if (!r.ok) throw new Error("fichier introuvable (" + r.status + ")");
      return r.arrayBuffer();
    });
    return fichiers[u];
  }

  var boite, champ, etat, durable, bouton, suite, lienCourant;
  function construit() {
    boite = document.createElement("dialog");
    boite.className = "verrou";
    boite.innerHTML =
      '<form method="dialog">' +
      '<p class="verrou-titre"><i class="bi bi-lock-fill" aria-hidden="true"></i> <span></span></p>' +
      '<p class="verrou-doc"></p>' +
      '<label for="verrou-mdp"></label>' +
      '<input id="verrou-mdp" type="password" autocomplete="current-password" required>' +
      '<label class="verrou-case"><input type="checkbox"> Se souvenir de moi sur cet appareil</label>' +
      '<p class="verrou-etat" role="status"></p>' +
      '<p class="verrou-suite" hidden></p>' +
      '<div class="verrou-boutons"><button type="button" value="annuler">Fermer</button>' +
      '<button type="submit" class="verrou-ouvrir">Ouvrir</button></div></form>';
    document.body.appendChild(boite);
    champ = boite.querySelector("#verrou-mdp");
    etat = boite.querySelector(".verrou-etat");
    durable = boite.querySelector("input[type=checkbox]");
    bouton = boite.querySelector(".verrou-ouvrir");
    suite = boite.querySelector(".verrou-suite");
    boite.querySelector("button[value=annuler]").addEventListener("click", function () { boite.close(); });
    boite.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var lien = lienCourant, mdp = champ.value;
      bouton.disabled = true;
      etat.textContent = "Déchiffrement…";
      charge(lien).then(function (tampon) {
        return cle(mdp, global.Verrou.sel(tampon)).then(function (brut) {
          return dechiffre(tampon, brut).then(function (clair) { garde(lien, brut, durable.checked); return clair; });
        }).catch(function (err) {            // peut-être le mot de passe de l'enseignant
          if (!lien.dataset.passe || !err || err.name !== "OperationError") throw err;
          return cle(mdp, global.Verrou.sel(octets(lien.dataset.passe))).then(function (ens) {
            return parPasse(lien, ens).then(function (brut) { return dechiffre(tampon, brut); })
              .then(function (clair) { garde(ENSEIGNANT, ens, durable.checked); return clair; });
          });
        });
      }).then(function (clair) {
        etat.textContent = "";
        if (ouvre(lien, clair)) boite.close();
      }, function (err) {
        etat.textContent = err && err.name === "OperationError" ? "Mot de passe incorrect." : "Impossible de charger ce document.";
        champ.select();
      }).then(function () { bouton.disabled = false; });
    });
  }
  function demande(lien) {
    if (!boite) construit();
    lienCourant = lien;
    var textes = TEXTES[lien.dataset.groupe || ""] || TEXTES[""];
    boite.querySelector(".verrou-titre span").textContent = textes[0];
    boite.querySelector("label[for=verrou-mdp]").textContent = textes[1];
    boite.classList.toggle("verrou-enseignant", lien.dataset.groupe === "enseignant");
    boite.querySelector(".verrou-doc").textContent = lien.dataset.titre || lien.textContent.trim();
    etat.textContent = "";
    suite.hidden = true;
    champ.value = "";
    if (!boite.open) boite.showModal();
    champ.focus();
  }
  // Ouvre le document déchiffré ; si le navigateur bloque la fenêtre, propose un lien dans la boîte.
  // Un lien de type application/json n'ouvre rien : il prévient la page, qui affiche le contenu déchiffré.
  function ouvre(lien, clair) {
    if ("aller" in lien.dataset) { location.assign(lien.href); return true; }   // la page visée s'ouvre avec la clé gardée
    if (lien.dataset.type === "application/json") {
      lien.dispatchEvent(new CustomEvent("verrou:ouvert", { bubbles: true, detail: { texte: new TextDecoder().decode(clair) } }));
      return true;
    }
    var url = URL.createObjectURL(new Blob([clair], { type: lien.dataset.type }));
    if (lien.dataset.type === "application/pdf") {
      if (window.open(url, "_blank")) return true;
      if (!boite) construit();
      suite.innerHTML = "";
      var a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Ouvrir le document déchiffré";
      suite.appendChild(a);
      suite.hidden = false;
      if (!boite.open) { lienCourant = lien; boite.showModal(); }
      return false;
    }
    var d = document.createElement("a");
    d.href = url; d.download = lien.dataset.nom;
    document.body.appendChild(d); d.click(); d.remove();
    return true;
  }

  // Déchiffre le fichier du lien avec la clé gardée, sans rien demander : null s'il n'y a pas de clé valable.
  global.Verrou.sansDemander = function (lien) {
    var brut = cleGardee(lien);
    if (!brut) return Promise.resolve(null);
    return charge(lien).then(function (tampon) { return dechiffre(tampon, brut); }).then(function (clair) { return new TextDecoder().decode(clair); },
      function () { return null; });
  };
  global.Verrou.oublie = oublie;

  document.addEventListener("click", function (e) {
    var lien = e.target.closest && e.target.closest("a[data-verrou]");
    if (!lien || ("aller" in lien.dataset && (e.ctrlKey || e.metaKey || e.shiftKey))) return;
    e.preventDefault();
    cleDisponible(lien).then(function (brut) {
      if (!brut) { demande(lien); return; }
      return charge(lien).then(function (tampon) { return dechiffre(tampon, brut); }).then(function (clair) { ouvre(lien, clair); },
        function () { oublie(lien); demande(lien); });     // clé périmée (mot de passe changé) : on redemande
    });
  });
})(typeof window !== "undefined" ? window : globalThis);
