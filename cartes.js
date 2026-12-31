/* Vignettes animées des cartes de la page des sujets (données : scripts/cartes.py).
   Purement décoratives : elles sont fixes, et ne s'animent que lorsque la souris passe sur la carte ;
   elles restent toujours fixes si le système demande de réduire les animations. Pour vérifier un instant donné, en pause : #t=6.5 (secondes) dans l'adresse. */
(function () {
  "use strict";
  const L = 420, H = 150, ENCRE = "#1a1a1a", BLEU = "#257de0", ORANGE = "#f47230";
  const donnees = JSON.parse(document.getElementById("donnees-cartes").textContent);
  const octets = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const disque = (g, x, y, r, c) => {
    g.fillStyle = c; g.strokeStyle = "#ffffff"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); g.stroke();
  };

  // Chaque vignette : { duree (secondes), fixe (instant montré sans animation), dessine(g, t) }.
  const vignettes = {
    parrep(d) {
      const pos = octets(d.pos), j0 = 7, j1 = 36, cw = L / d.nx, ch = H / (j1 - j0), PAR_S = 22;
      const X = (i) => (i + 0.5) * cw, Y = (j) => H - (j - j0 + 0.5) * ch;
      const fond = document.createElement("canvas");
      fond.width = 2 * L; fond.height = 2 * H;
      const f = fond.getContext("2d");
      f.scale(2, 2);
      for (let i = 0; i < d.nx; i++) for (let j = j0; j < j1; j++) {
        const v = Math.max(0, Math.min(1, (Math.min(d.V[i * d.ny + j], 1) + 9) / 10)), u = 1 - v;
        f.fillStyle = `rgb(${250 - 95 * u},${251 - 70 * u},${253 - 35 * u})`;
        f.fillRect(i * cw - 0.3, H - (j - j0 + 1) * ch - 0.3, cw + 0.6, ch + 0.6);
      }
      f.strokeStyle = "#ffffff"; f.lineWidth = 2; f.beginPath();
      for (let i = 0; i < d.nx; i++) for (let j = j0; j < j1; j++) {
        const e = d.etiq[i * d.ny + j], y = H - (j - j0) * ch;
        if (i + 1 < d.nx && d.etiq[(i + 1) * d.ny + j] !== e) { f.moveTo((i + 1) * cw, y); f.lineTo((i + 1) * cw, y - ch); }
        if (j + 1 < j1 && d.etiq[i * d.ny + j + 1] !== e) { f.moveTo(i * cw, y - ch); f.lineTo((i + 1) * cw, y - ch); }
      }
      f.stroke();
      const fin = (d.nb - 1) / PAR_S;
      return { duree: fin + 2, fixe: fin, dessine(g, t) {
        const s = Math.min(t * PAR_S, d.nb - 1), a = Math.floor(s), b = Math.min(a + 1, d.nb - 1), u = s - a;
        const point = (w) => {
          const p = 2 * (a * d.W + w), q = 2 * (b * d.W + w);
          const dx = w ? ((w * 7919) % 97) / 97 - 0.5 : 0, dy = w ? ((w * 104729) % 89) / 89 - 0.5 : 0;
          return [X(pos[p] + (pos[q] - pos[p]) * u + 0.7 * dx), Y(pos[p + 1] + (pos[q + 1] - pos[p + 1]) * u + 0.7 * dy)];
        };
        g.drawImage(fond, 0, 0, L, H);
        if (a < d.dephasage) { disque(g, ...point(0), 5, ENCRE); return; }
        for (let w = 1; w < d.W; w++) disque(g, ...point(w), 3.4, BLEU);
        if (a === d.nb - 1) disque(g, ...point(d.gagnante), 6.5, ORANGE);
      } };
    },

    dechiffrement(d) {
      const ALPHA = " abcdefghijklmnopqrstuvwxyz", COLS = 28, cw = 14, ch = 29, PAR_S = 9;
      const x0 = (L - COLS * cw) / 2, y0 = (H - 4 * ch) / 2, cles = [d.initiale];
      for (const [i, j] of d.pas) {
        const c = cles[cles.length - 1].slice();
        [c[i], c[j]] = [c[j], c[i]];
        cles.push(c);
      }
      const fin = d.pas.length / PAR_S;
      return { duree: fin + 3, fixe: 70 / PAR_S, dessine(g, t) {
        const cle = cles[Math.min(Math.floor(t * PAR_S), d.pas.length)];
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.font = '19px "DejaVu Sans Mono", Menlo, Consolas, "Liberation Mono", monospace';
        g.textAlign = "center"; g.textBaseline = "middle";
        d.msg.forEach((a, k) => {
          const x = x0 + (k % COLS) * cw, y = y0 + Math.floor(k / COLS) * ch, juste = cle[a] === d.vraie[a];
          if (!juste) { g.fillStyle = "#fde6d8"; g.fillRect(x, y + 2, cw + 0.3, ch - 4); }
          g.fillStyle = juste ? ENCRE : "#a8420c";
          g.fillText(ALPHA[cle[a]], x + cw / 2, y + ch / 2 + 1);
        });
      } };
    },

    ising(d) {
      const bits = octets(d.images), PAR_S = 7, c = document.createElement("canvas");
      c.width = d.L; c.height = d.H;
      const k = c.getContext("2d"), im = k.createImageData(d.L, d.H), n = d.L * d.H, h = (L * d.H) / d.L;
      const fin = (d.nb - 1) / PAR_S;
      return { duree: fin + 1.5, fixe: 36 / PAR_S, dessine(g, t) {
        const f = Math.min(Math.floor(t * PAR_S), d.nb - 1);
        for (let q = 0; q < n; q++) {
          const v = (bits[(f * n) / 8 + (q >> 3)] >> (7 - (q & 7))) & 1 ? [51, 71, 91] : [228, 226, 218];
          im.data.set([v[0], v[1], v[2], 255], 4 * q);
        }
        k.putImageData(im, 0, 0);
        g.imageSmoothingEnabled = false;
        g.drawImage(c, 0, (H - h) / 2, L, h);
      } };
    },

    // Lorenz 96 : les variables le long du cercle de latitude, déroulé ; ensemble, observations, état vrai.
    l96(d) {
      const D = d.d, vrai = octets(d.verite), obs = octets(d.obs), E = octets(d.membres), PAR_S = 5;
      const Y = (o) => H - 12 - ((d.lo + (o / 255) * (d.hi - d.lo) + 9) / 23) * (H - 24), X = (i) => ((i + 0.5) / D) * L;
      const fin = (d.nb - 1) / PAR_S;
      const courbe = (g, val) => {               // périodique : la courbe sort d'un bord et rentre par l'autre
        g.beginPath();
        g.moveTo((X(-2) + X(-1)) / 2, (val(D - 2) + val(D - 1)) / 2);
        for (let i = -1; i <= D; i++) {
          const y = val((i + D) % D), z = val((i + 1 + D) % D);
          g.quadraticCurveTo(X(i), y, (X(i) + X(i + 1)) / 2, (y + z) / 2);
        }
        g.stroke();
      };
      return { duree: fin + 1, fixe: 2 / PAR_S, dessine(g, t) {
        const s = Math.min(t * PAR_S, d.nb - 1), a = Math.floor(s), b = Math.min(a + 1, d.nb - 1), u = s - a;
        const entre = (T, n, k) => (i) => Y(T[(a * n + k) * D + i] * (1 - u) + T[(b * n + k) * D + i] * u);
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.lineJoin = "round"; g.strokeStyle = BLEU; g.lineWidth = 1.1; g.globalAlpha = 0.6;
        for (let m = 0; m < d.G; m++) courbe(g, entre(E, d.G, m));
        g.globalAlpha = 1; g.fillStyle = ORANGE;
        const o = u < 0.5 ? a : b;
        for (let i = 0; i < D; i++) { g.beginPath(); g.arc(X(i), Y(obs[o * D + i]), 2, 0, 2 * Math.PI); g.fill(); }
        g.strokeStyle = ENCRE; g.lineWidth = 2;
        courbe(g, entre(vrai, 1, 0));
      } };
    },

    // Filtrage particulaire : particules, sous-marin, bouées et cercles des distances mesurées.
    "sous-marin"(d) {
      const P = octets(d.pf), PAR_S = 6, km = H / 25, X = (x) => L / 2 + x * km, Y = (y) => H / 2 - y * km;
      const val = (o) => d.lo + ((o + 0.5) / 256) * (d.hi - d.lo), fin = d.T / PAR_S;
      return { duree: fin + 2, fixe: 20 / PAR_S, dessine(g, temps) {
        const t = Math.min(Math.floor(temps * PAR_S), d.T), n = 1 + (t > d.T1) + (t > d.T2);
        g.fillStyle = "#f3f8fc"; g.fillRect(0, 0, L, H);
        if (t) {
          g.strokeStyle = "#a9b7c4"; g.lineWidth = 1;
          for (let b = 0; b < n; b++) {
            g.beginPath(); g.arc(X(d.bouees[b][0]), Y(d.bouees[b][1]), d.mesures[t - 1][b] * km, 0, 2 * Math.PI); g.stroke();
          }
        }
        g.fillStyle = ORANGE; g.globalAlpha = 0.6;
        for (let p = 0; p < d.G; p++) {
          const q = 2 * (t * d.G + p);
          g.beginPath(); g.arc(X(val(P[q])), Y(val(P[q + 1])), 2, 0, 2 * Math.PI); g.fill();
        }
        g.globalAlpha = 1;
        g.strokeStyle = ENCRE; g.lineWidth = 1.2; g.beginPath();
        for (let i = 0; i <= t; i++) g[i ? "lineTo" : "moveTo"](X(d.verite[i][0]), Y(d.verite[i][1]));
        g.stroke();
        for (let b = 0; b < n; b++) {
          const x = X(d.bouees[b][0]), y = Y(d.bouees[b][1]);
          g.fillStyle = "#33475b"; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5.5, y + 4); g.lineTo(x - 5.5, y + 4); g.fill();
        }
        disque(g, X(d.verite[t][0]), Y(d.verite[t][1]), 4.5, ENCRE);
      } };
    },

    // Splitting multiniveau adaptatif : trajectoires de la réserve, poussées vers la ruine (en bas).
    splitting(d) {
      const brut = octets(d.valeurs), PAR_S = 8, NI = d.iterations.length, fin = NI / PAR_S;
      let q = 0, m = d.N;
      const morceaux = d.longueurs.map((n) => Array.from(brut.subarray(q, (q += n)), (o) => o / 4 - 6));
      const etats = [morceaux.slice(0, d.N)];
      for (const it of d.iterations) {
        const avant = etats[etats.length - 1], apres = avant.slice();
        for (const [place, parent, k] of it.r) apres[place] = avant[parent].slice(0, k + 1).concat(morceaux[m++]);
        etats.push(apres);
      }
      const X = (i) => (i / (d.XMAX - 1)) * L, Y = (r) => 8 + ((50 - r) / 54) * (H - 16);
      const trace = (g, r) => { g.beginPath(); r.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.stroke(); };
      return { duree: fin + 2, fixe: 0.6 * fin, dessine(g, t) {
        const f = Math.min(Math.floor(t * PAR_S), NI), it = d.iterations[f], morts = it ? it.r.map((r) => r[0]) : [];
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.lineJoin = "round"; g.strokeStyle = BLEU; g.lineWidth = 1.1; g.globalAlpha = 0.55;
        etats[f].forEach((r, i) => { if (!morts.includes(i)) trace(g, r); });
        g.globalAlpha = 1;
        g.strokeStyle = ENCRE; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(L, Y(0)); g.stroke();
        g.fillStyle = ENCRE; g.font = "12px sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic";
        g.fillText("ruine", 16, Y(0) - 5);
        if (!it) return;
        g.strokeStyle = "#8a8a8a"; g.lineWidth = 1; g.setLineDash([4, 3]);
        g.beginPath(); g.moveTo(0, Y(it.z)); g.lineTo(L, Y(it.z)); g.stroke(); g.setLineDash([]);
        g.strokeStyle = ORANGE; g.lineWidth = 1.9;
        for (const i of morts) trace(g, etats[f][i]);
      } };
    },

    // Tempering parallèle : aimantation du modèle de Curie-Weiss, à coût égal (Metropolis en haut).
    tempering(d) {
      const n = d.points, PAR_S = 30, fin = (n - 1) / PAR_S, h = H / 2;
      const X = (i) => 10 + (i / (n - 1)) * (L - 24);
      const bandes = [["Metropolis", octets(d.metropolis), ORANGE], ["tempering parallèle", octets(d.tempering), BLEU]];
      return { duree: fin + 2, fixe: fin, dessine(g, t) {
        const s = Math.min(t * PAR_S, n - 1), f = Math.floor(s);
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        bandes.forEach(([nom, k, couleur], b) => {
          const Y = (m) => b * h + 45 - m * 24;          // m = -1 en bas, +1 en haut
          g.fillStyle = "#e9eff5";                        // les deux modes, autour de +m* et -m*
          for (const m of [d.m, -d.m]) g.fillRect(0, Y(m) - 4, L, 8);
          g.strokeStyle = couleur; g.lineWidth = 1.5; g.lineJoin = "round"; g.beginPath();
          for (let i = 0; i <= f; i++) g[i ? "lineTo" : "moveTo"](X(i), Y((2 * k[i]) / d.N - 1));
          g.stroke();
          disque(g, X(f), Y((2 * k[f]) / d.N - 1), 4, couleur);
          g.fillStyle = ENCRE; g.font = "12px sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic";
          g.fillText(nom, 16, b * h + 13);
        });
        g.strokeStyle = "#d5dbe1"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h); g.lineTo(L, h); g.stroke();
      } };
    },

    // Redécoupage électoral : cartes tirées par MCMC, loi du nombre de sièges et carte contestée.
    redecoupage(d) {
      const PAR_S = 4, NB = d.cartes.length, C = 7, COTE = d.L * C, Y0 = 19, ville = new Set(d.ville);
      const total = new Array(d.K + 1).fill(0);
      d.sieges.forEach((s) => total[s]++);
      const haut = Math.max(...total), titre = (g, s, x) => { g.fillStyle = ENCRE; g.fillText(s, x, 13); };
      const carte = (g, c, gagne, x0) => {
        for (let q = 0; q < c.length; q++) {
          const x = x0 + (q % d.L) * C, y = Y0 + Math.floor(q / d.L) * C, o = gagne[+c[q]];
          g.fillStyle = o ? (ville.has(q) ? "#f2a27c" : "#fbd9c6") : ville.has(q) ? "#9cc3ee" : "#d3e5fa";
          g.fillRect(x, y, C, C);
        }
        g.strokeStyle = ENCRE; g.lineWidth = 1.3; g.beginPath();
        for (let q = 0; q < c.length; q++) {
          const j = q % d.L, x = x0 + j * C, y = Y0 + Math.floor(q / d.L) * C;
          if (j + 1 < d.L && c[q] !== c[q + 1]) { g.moveTo(x + C, y); g.lineTo(x + C, y + C); }
          if (q + d.L < c.length && c[q] !== c[q + d.L]) { g.moveTo(x, y + C); g.lineTo(x + C, y + C); }
        }
        g.stroke(); g.strokeRect(x0, Y0, COTE, COTE);
      };
      return { duree: NB / PAR_S + 2, fixe: NB / PAR_S, dessine(g, t) {
        const n = Math.min(Math.floor(t * PAR_S), NB - 1), compte = new Array(d.K + 1).fill(0);
        for (let i = 0; i <= n; i++) compte[d.sieges[i]]++;
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.font = "11px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
        carte(g, d.cartes[n], d.gagne[n], 12); titre(g, "cartes neutres", 12 + COTE / 2);
        carte(g, d.main, d.gagne_main, L - 12 - COTE); titre(g, "carte contestée", L - 12 - COTE / 2);
        const x0 = 151, dx = 13, base = 128;
        titre(g, "sièges orange", L / 2);
        for (let s = 0; s <= 8; s++) {
          const x = x0 + s * dx, h = (compte[s] / haut) * 96;
          g.fillStyle = "#7c93a8"; g.fillRect(x + 1.5, base - h, dx - 3, h);
          g.fillStyle = s === d.sieges_main ? "#d9531e" : ENCRE; g.fillText(String(s), x + dx / 2, base + 13);
        }
        g.strokeStyle = ENCRE; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, base); g.lineTo(x0 + 9 * dx, base); g.stroke();
        const xm = x0 + (d.sieges_main + 0.5) * dx;   // la carte contestée
        g.strokeStyle = ORANGE; g.lineWidth = 2; g.beginPath(); g.moveTo(xm, base - 30); g.lineTo(xm, base - 8); g.stroke();
        g.fillStyle = ORANGE; g.beginPath(); g.moveTo(xm - 5, base - 10); g.lineTo(xm + 5, base - 10); g.lineTo(xm, base - 1); g.fill();
      } };
    },

    // Restauration d'images : image bruitée, tirage de Gibbs et moyenne des tirages.
    restauration(d) {
      const n = d.n, NT = d.images.length, PAR_S = 5, fin = (NT - 1) / PAR_S;
      const bits = (s) => { const o = octets(s), a = new Uint8Array(n * n); for (let i = 0; i < a.length; i++) a[i] = (o[i >> 3] >> (7 - (i & 7))) & 1; return a; };
      const images = d.images.map(bits), tampon = document.createElement("canvas");
      tampon.width = tampon.height = n;
      const tc = tampon.getContext("2d"), pix = tc.createImageData(n, n);
      const peint = (g, k, titre, noir) => {
        for (let i = 0; i < n * n; i++) { const v = 255 - noir(i) * 229; pix.data[4 * i] = pix.data[4 * i + 1] = pix.data[4 * i + 2] = v; pix.data[4 * i + 3] = 255; }
        tc.putImageData(pix, 0, 0);
        const x = 9 + k * 137;
        g.drawImage(tampon, x, 19, 128, 128);
        g.fillStyle = ENCRE; g.fillText(titre, x + 64, 13);
      };
      return { duree: fin + 2, fixe: fin, dessine(g, t) {
        const f = Math.min(Math.floor(t * PAR_S), NT - 1), nb = f - d.debut + 1, somme = new Uint16Array(n * n);
        for (let k = d.debut; k <= f; k++) for (let i = 0; i < n * n; i++) somme[i] += images[k][i];
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.font = "11px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
        peint(g, 0, "image bruitée", (i) => images[0][i]);
        peint(g, 1, "tirage", (i) => images[f][i]);
        peint(g, 2, "moyenne", nb > 0 ? (i) => somme[i] / nb : (i) => images[f][i]);
      } };
    },

    // Grande dimension : marche aléatoire et pCN retrouvent la température initiale d'une barre.
    dimension(d) {
      const P = d.P, PAR_S = 6, fin = (d.NT - 1) / PAR_S;
      const lit = (s) => Array.from(octets(s), (o) => d.lo + (o / 255) * (d.hi - d.lo));
      const bas = lit(d.bas), haut = lit(d.haut);
      const algos = [["marche aléatoire", d.marche, ORANGE], ["pCN", d.pcn, BLEU]].map(([nom, a, c]) => [nom, lit(a.courant), lit(a.moyenne), c]);
      return { duree: fin + 2, fixe: 1.5, dessine(g, t) {
        const f = Math.min(Math.floor(t * PAR_S), d.NT - 1);
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.lineJoin = "round"; g.font = "12px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
        algos.forEach(([nom, courant, moyenne, couleur], k) => {
          const x0 = 10 + k * 205, l = 195, X = (j) => x0 + ((j + 0.5) / P) * l, Y = (v) => 18 + ((1.05 - v) / 2.05) * (H - 40);
          g.fillStyle = "#e1e6eb"; g.beginPath(); g.moveTo(x0, Y(0));
          for (let j = 0; j < P; j++) g.lineTo(X(j), Y(haut[j]));
          g.lineTo(x0 + l, Y(0));
          for (let j = P - 1; j >= 0; j--) g.lineTo(X(j), Y(bas[j]));
          g.fill();
          const courbe = (v, larg, alpha) => {
            g.strokeStyle = couleur; g.lineWidth = larg; g.globalAlpha = alpha; g.beginPath(); g.moveTo(x0, Y(0));
            for (let j = 0; j < P; j++) g.lineTo(X(j), Y(v[f * P + j]));
            g.lineTo(x0 + l, Y(0)); g.stroke(); g.globalAlpha = 1;
          };
          courbe(courant, 1, 0.55); courbe(moyenne, 2.4, 1);
          // la barre, colorée par la température moyenne estimée
          for (let j = 0; j < P; j++) {
            const v = moyenne[f * P + j], a = Math.min(1, Math.abs(v) / 0.8), c = v > 0 ? [192, 40, 30] : [30, 90, 190];
            g.fillStyle = `rgb(${c.map((z) => Math.round(255 + a * (z - 255))).join(",")})`;
            g.fillRect(x0 + (j / P) * l, H - 16, l / P + 0.6, 12);
          }
          g.strokeStyle = "#8a929b"; g.lineWidth = 1; g.strokeRect(x0 + 0.5, H - 15.5, l - 1, 11);
          g.fillStyle = ENCRE; g.fillText(nom, x0 + l / 2, 13);
        });
      } };
    },

    // Proposition apprise : un flot déforme une gaussienne, les marcheurs se répartissent entre les deux modes.
    flot(d) {
      const PAR_S = 6, fin = (d.NT - 1) / PAR_S, dens = octets(d.densite), fond = document.createElement("canvas");
      fond.width = 120; fond.height = 60;
      const fc = fond.getContext("2d"), pix = fc.createImageData(120, 60);
      for (let i = 0; i < 7200; i++) {
        const a = Math.pow(dens[i] / 255, 0.6) * 0.62;
        pix.data[4 * i] = 255 - a * 125; pix.data[4 * i + 1] = 255 - a * 112; pix.data[4 * i + 2] = 255 - a * 100; pix.data[4 * i + 3] = 255;
      }
      fc.putImageData(pix, 0, 0);
      const vues = [["loi proposée", octets(d.flot), 200, BLEU, 1.3], ["marcheurs", octets(d.marcheurs), 100, ORANGE, 1.9]];
      return { duree: fin + 2, fixe: fin, dessine(g, t) {
        const s = Math.min(t * PAR_S, d.NT - 1), f = Math.floor(s), e = Math.min(f + 1, d.NT - 1);
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.font = "12px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
        vues.forEach(([nom, v, n, couleur, r], k) => {
          const x0 = 6 + k * 208, l = 200, h = 122, w = k ? 0 : s - f;   // les marcheurs sautent, la loi se déforme
          g.save(); g.beginPath(); g.rect(x0, 22, l, h); g.clip();
          g.drawImage(fond, x0, 33, l, 100);
          g.globalAlpha = 0.7;
          for (let i = 0; i < n; i++) {
            const p = (c) => (v[2 * (f * n + i) + c] * (1 - w) + v[2 * (e * n + i) + c] * w) / 255;
            disque(g, x0 + p(0) * l, 33 + (1 - p(1)) * 100, r, couleur);
          }
          g.restore();
          g.fillStyle = ENCRE; g.fillText(nom, x0 + l / 2, 15);
        });
      } };
    },

    // Coefficients de transport : l'histogramme des positions, un puits par barre, tend vers une gaussienne.
    transport(d) {
      const o = octets(d.hist), q = octets(d.part), NB = 2 * d.demi + 1, NT = d.nh.length, P = d.L / 2, fin = 9, base = 116;
      const hist = new Float64Array(NT * NB), X = new Int16Array(NT * d.G), Vmax = Math.max(...d.V), Vmin = Math.min(...d.V);
      for (let i = 0; i < hist.length; i++) hist[i] = (o[2 * i] | (o[2 * i + 1] << 8)) / d.M;
      for (let i = 0; i < X.length; i++) X[i] = (q[2 * i] | (q[2 * i + 1] << 8)) << 16 >> 16;
      const mixe = (a, b, u) => a + (b - a) * u;
      const V = (x) => { const r = ((x % d.L) + d.L) % d.L, i = Math.floor(r); return mixe(d.V[i], d.V[(i + 1) % d.L], r - i); };
      return { duree: fin + 2, fixe: fin, dessine(g, t) {
        // on part de n = 10 : avant, rien ne bouge
        const deb = d.nh.findIndex((n) => n >= 10), s = deb + Math.min(t / fin, 1) * (NT - 1 - deb), a = Math.min(Math.floor(s), NT - 1), b = Math.min(a + 1, NT - 1), u = s - a;
        const n = Math.exp(mixe(Math.log(d.nh[a]), Math.log(d.nh[b]), u)), sd = Math.sqrt(2 * d.D * n), demi = 2.5 * P + 3.1 * sd;
        const px = (x) => L / 2 + ((x - 4) / demi) * (L / 2), part = (k) => mixe(hist[a * NB + k], hist[b * NB + k], u), pic = P / (sd * Math.sqrt(2 * Math.PI));
        let haut = Math.min(pic, 1);
        for (let k = 0; k < NB; k++) haut = Math.max(haut, part(k));
        const Y = (v) => base - (v / haut) * (base - 10), y = (x) => 145 - ((V(x) - Vmin) / (Vmax - Vmin)) * 22;
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.fillStyle = "#9cc3ee";
        for (let k = 0; k < NB; k++) { const x1 = px((k - d.demi) * P), x2 = px((k - d.demi + 1) * P); if (x2 > 0 && x1 < L) g.fillRect(x1 + 0.6, Y(part(k)), x2 - x1 - 1.2, base - Y(part(k))); }
        g.strokeStyle = ORANGE; g.lineWidth = 2.2; g.globalAlpha = Math.max(0, Math.min(1, (sd - 3) / 4)); g.beginPath();
        for (let i = 0; i <= 160; i++) { const x = 4 + demi * (i / 80 - 1), v = Y(pic * Math.exp(-((x - 4) ** 2) / (2 * sd * sd))); if (i) g.lineTo(px(x), v); else g.moveTo(px(x), v); }
        g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = "#8a8a8a"; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i <= 840; i++) { const x = 4 + demi * (i / 420 - 1); if (i) g.lineTo(px(x), y(x)); else g.moveTo(px(x), y(x)); }
        g.stroke();
        g.fillStyle = BLEU; g.globalAlpha = 0.65;
        for (let j = 0; j < d.G; j++) { const x = mixe(X[a * d.G + j], X[b * d.G + j], u); g.beginPath(); g.arc(px(x), y(x) - 1.5, 2.6, 0, 2 * Math.PI); g.fill(); }
        g.globalAlpha = 1;
      } };
    },

    // Modèle de diffusion : un nuage gaussien devient les lettres MNP en remontant le temps.
    diffusion(d) {
      const pos = octets(d.pos), PAR_S = 14, PAUSE = 0.8, fin = PAUSE + (d.NT - 1) / PAR_S, ECH = 78;
      const v = (o) => (o / 127.5 - 1) * d.lim;
      return { duree: fin + 2.5, fixe: fin, dessine(g, t) {
        const s = Math.max(0, Math.min((t - PAUSE) * PAR_S, d.NT - 1)), a = Math.floor(s), b = Math.min(a + 1, d.NT - 1), u = s - a;
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.fillStyle = BLEU; g.globalAlpha = 0.8;
        for (let i = 0; i < d.G; i++) {
          const p = 2 * (a * d.G + i), q = 2 * (b * d.G + i);
          const x = v(pos[p] + (pos[q] - pos[p]) * u), y = v(pos[p + 1] + (pos[q + 1] - pos[p + 1]) * u);
          g.beginPath(); g.arc(L / 2 + ECH * x, H / 2 - ECH * y, 2.1, 0, 2 * Math.PI); g.fill();
        }
        g.globalAlpha = 1;
      } };
    },

    // Couplage par le passé : marches couplées (mêmes aléas) sur {0, ..., K}, issues de tous les états au
    // temps -T ; tant qu'elles n'ont pas fusionné au temps 0, on repart de deux fois plus loin.
    couplage() {
      const K = 10;
      let g0 = 11;
      const alea = () => (g0 = (g0 * 48271) % 2147483647) / 2147483647;
      const U = [];                             // U[k] : aléa du pas de -k-1 à -k, gardé d'un essai à l'autre
      const essais = [];
      for (let T = 16; T <= 1024; T *= 2) {
        while (U.length < T) U.push(alea());
        const ch = [];
        for (let x = 0; x <= K; x += 2) {
          const c = [x];
          for (let k = T - 1; k >= 0; k--) c.push(Math.max(0, Math.min(K, c[c.length - 1] + (U[k] < 0.5 ? 1 : -1))));
          ch.push(c);
        }
        let fusion = 0;
        while (fusion <= T && ch.some((c) => c[fusion] !== ch[0][fusion])) fusion++;
        essais.push({ T: T, ch: ch, fusion: fusion });
        if (fusion <= T) break;
      }
      const Tmax = essais[essais.length - 1].T, x = (t) => L - 22 - (-t / Tmax) * (L - 40), y = (e) => H - 16 - (e / K) * (H - 32);
      const TRACE = 2.2, PAUSE = 0.7, un = TRACE + PAUSE;
      const trace = (g, e, n) => {
        g.lineWidth = 1.8; g.lineJoin = "round";
        for (const c of e.ch) {
          g.strokeStyle = BLEU; g.beginPath();
          for (let k = 0; k <= Math.min(n, e.fusion); k++) g[k ? "lineTo" : "moveTo"](x(k - e.T), y(c[k]));
          g.stroke();
          if (!n) disque(g, x(-e.T), y(c[0]), 3.4, BLEU);
        }
        if (n > e.fusion) {
          g.strokeStyle = ORANGE; g.lineWidth = 2.6; g.beginPath();
          for (let k = e.fusion; k <= n; k++) g[k > e.fusion ? "lineTo" : "moveTo"](x(k - e.T), y(e.ch[0][k]));
          g.stroke();
        }
        for (const c of e.ch) disque(g, x(Math.min(n, e.T) - e.T), y(c[Math.min(n, e.T)]), 4, n >= e.fusion ? ORANGE : BLEU);
      };
      return { duree: essais.length * un + 1.8, fixe: essais.length * un, dessine(g, t) {
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, L, H);
        g.strokeStyle = "#8a8a8a"; g.lineWidth = 1; g.setLineDash([3, 3]);
        g.beginPath(); g.moveTo(x(0), 6); g.lineTo(x(0), H - 6); g.stroke(); g.setLineDash([]);
        const i = Math.min(Math.floor(t / un), essais.length - 1), e = essais[i];
        trace(g, e, Math.floor(Math.min((t - i * un) / TRACE, 1) * e.T));
      } };
    },
  };

  const calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fige = /[#&]t=([0-9.]+)/.exec(window.location.hash);
  document.querySelectorAll("canvas[data-vignette]").forEach((c) => {
    const nom = c.dataset.vignette, dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 3);
    c.width = L * dpr; c.height = H * dpr;
    const g = c.getContext("2d"), v = vignettes[nom](donnees[nom]);
    g.scale(dpr, dpr);
    if (fige) { v.dessine(g, Math.min(+fige[1], v.duree)); return; }
    // Image fixe par défaut ; l'animation ne joue, depuis le début et en boucle, que tant que la souris
    // est sur la carte (ou que la carte a le focus du clavier), puis l'image fixe revient.
    v.dessine(g, v.fixe);
    if (calme) return;
    const carte = c.closest("a") || c;
    let t = 0, dernier = null, joue = false, survol = false, focus = false;
    function boucle(ts) {
      if (!joue) return;
      if (dernier !== null) t = (t + Math.min((ts - dernier) / 1000, 0.1)) % v.duree;
      dernier = ts;
      v.dessine(g, t);
      requestAnimationFrame(boucle);
    }
    function regle() {
      const veut = survol || focus;
      if (veut && !joue) { joue = true; t = 0; dernier = null; requestAnimationFrame(boucle); }
      if (!veut && joue) { joue = false; v.dessine(g, v.fixe); }
    }
    carte.addEventListener("mouseenter", () => { survol = true; regle(); });
    carte.addEventListener("mouseleave", () => { survol = false; regle(); });
    carte.addEventListener("focus", () => { focus = carte.matches(":focus-visible"); regle(); });
    carte.addEventListener("blur", () => { focus = false; regle(); });
  });
})();
