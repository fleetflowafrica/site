// Vitrine animée : rien n'est caché tant que ce script n'a pas démarré, et tout reste immobile si l'appareil demande moins d'animations.
(() => {
  const racine = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  racine.classList.add('anime');
  const $ = (s, d = document) => d.querySelector(s);
  const tous = (s, d = document) => [...d.querySelectorAll(s)];
  const creer = (classe, balise = 'div') => { const e = document.createElement(balise); e.className = classe; e.setAttribute('aria-hidden', 'true'); return e; };
  const borne = (x) => Math.max(0, Math.min(1, x));

  // Barre de progression en haut de la page
  const barre = creer('progression');
  document.body.append(barre);

  // Grands titres : les mots montent l'un après l'autre
  tous('.section-tete h2, .terrain h2, .final h2').forEach((h) => {
    let n = 0;
    const couper = (noeud) => [...noeud.childNodes].forEach((x) => {
      if (x.nodeType === 1) { couper(x); return; }
      if (x.nodeType !== 3) return;
      const suite = document.createDocumentFragment();
      x.textContent.split(/([ \n]+)/).forEach((mot) => {
        if (!mot.trim()) { suite.append(mot ? ' ' : ''); return; }
        const m = document.createElement('span'); m.className = 'mot'; m.style.setProperty('--i', n++);
        const interieur = document.createElement('span'); interieur.textContent = mot; m.append(interieur); suite.append(m);
      });
      x.replaceWith(suite);
    });
    couper(h); h.classList.add('titre-mots');
  });

  // Bande des métiers : défile sans fin (la copie est cachée aux lecteurs d'écran)
  const bande = $('.secteurs .conteneur');
  if (bande) {
    const piste = document.createElement('div'); piste.className = 'piste';
    const lot = document.createElement('div'); lot.className = 'lot'; lot.append(...tous('.tag', bande));
    const copie = lot.cloneNode(true); copie.setAttribute('aria-hidden', 'true');
    piste.append(lot, copie); bande.append(piste);
  }

  // Fonctions : les textes défilent à gauche, l'écran reste en place et change ; un camion avance sur la route
  const etapes = tous('#fonctions .fonction');
  let recit; let rail; let vues = []; let bulle; let compteur;
  if (etapes.length) {
    recit = document.createElement('div'); recit.className = 'recit';
    const textes = document.createElement('div'); textes.className = 'recit-textes';
    etapes[0].before(recit); textes.append(...etapes);
    rail = creer('recit-rail'); rail.innerHTML = '<i class="route"></i><i class="faite"></i><b class="camion"><svg viewBox="0 0 24 24"><path d="M2 6.500h12v10H2zM15 9.500h3.500l3.500 4v3h-7z"/><circle cx="6.500" cy="17.500" r="2.200"/><circle cx="17.500" cy="17.500" r="2.200"/></svg></b>';
    const scene = creer('recit-scene');
    const cadre = creer('recit-cadre'); cadre.innerHTML = '<div class="barre-fenetre"><i></i><i></i><i></i><span></span></div>';
    const ecran = creer('recit-ecran');
    vues = etapes.map((e) => { const i = $('.capture img', e).cloneNode(); i.alt = ''; ecran.append(i); return i; });
    cadre.append(ecran); bulle = creer('bulle'); scene.append(cadre, bulle); recit.append(textes, rail, scene); compteur = $('.barre-fenetre span', cadre);
  }
  let active = -1;
  const activer = (n) => {
    if (n === active) return;
    active = n;
    etapes.forEach((e, i) => e.classList.toggle('actif', i === n));
    vues.forEach((e, i) => { e.classList.toggle('actif', i === n); e.classList.toggle('passe', i < n); });
    compteur.textContent = $('.surtitre', etapes[n]).textContent;
    bulle.classList.remove('vu'); void bulle.offsetWidth; // relance l'animation de la bulle
    bulle.textContent = etapes[n].dataset.bulle || ''; bulle.classList.toggle('vu', !!bulle.textContent);
  };

  // Dernière section : la route et le camion
  const fin = $('.final');
  let routier;
  if (fin) {
    const route = creer('route-finale');
    route.innerHTML = '<i></i><svg viewBox="0 0 120 54"><g class="corps"><rect x="2" y="6" width="74" height="34" rx="4"/><path d="M80 14h18c3 0 5 1 7 4l9 12c1 1 2 3 2 5v5H80z"/></g><path class="vitre" d="M88 19h9c2 0 3 .5 4 2l6 9H88z"/><g transform="translate(23 7) scale(.5)"><path d="M13 47V22a9 9 0 0 1 9-9h20a5 5 0 0 1 0 10H25a2 2 0 0 0-2 2v5h7a5 5 0 0 1 0 10h-7v7a5 5 0 0 1-10 0z"/><circle cx="42" cy="46" r="5"/><path class="onde" d="M42 35.5A10.5 10.5 0 0 1 52.5 46"/></g><g class="roue"><circle cx="20" cy="42" r="8"/><circle cx="60" cy="42" r="8"/><circle cx="100" cy="42" r="8"/></g><g class="moyeu"><circle cx="20" cy="42" r="3"/><circle cx="60" cy="42" r="3"/><circle cx="100" cy="42" r="3"/></g></svg>';
    fin.append(route); routier = $('svg', route);
  }

  // Apparitions, décalées dans un même groupe
  const guet = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('vu'); guet.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px' });
  tous('.section-tete, .titre-mots, .probleme, .atout, .tarif, .gps-bloc, .faq details, .terrain > *, .final .ctas, .video, .fonction').forEach((e) => {
    e.classList.add('entre');
    e.style.setProperty('--rang', [...e.parentElement.children].indexOf(e) % 5);
    guet.observe(e);
  });

  // Ce qui suit la molette : un seul calcul par image affichée
  const heros = $('.heros-scene'); const flottants = tous('.flottant'); const telephone = $('.telephone');
  const large = window.matchMedia('(min-width: 981px)');
  let prevu = false;
  const suivre = () => {
    prevu = false;
    const h = window.innerHeight; const y = window.scrollY;
    barre.style.transform = `scaleX(${borne(y / Math.max(1, racine.scrollHeight - h))})`;
    if (heros && y < h * 2) {
      const p = borne(y / (h * 0.55));
      heros.style.setProperty('--p', p.toFixed(3));
      flottants.forEach((e, i) => e.style.setProperty('--y', `${(-y * (0.05 + i * 0.045)).toFixed(1)}px`));
    }
    if (recit && large.matches) {
      const r = recit.getBoundingClientRect();
      if (r.top < h && r.bottom > 0) {
        const p = borne((h / 2 - r.top) / r.height);
        rail.style.setProperty('--p', p.toFixed(4)); rail.style.setProperty('--px', `${(p * r.height).toFixed(1)}px`);
        const d = etapes.map((e) => { const b = e.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - h / 2); });
        activer(d.indexOf(Math.min(...d)));
      }
    }
    if (telephone) {
      const r = telephone.getBoundingClientRect();
      if (r.top < h && r.bottom > 0) telephone.style.setProperty('--t', (((r.top + r.height / 2) - h / 2) / h).toFixed(3));
    }
    if (routier) {
      const r = fin.getBoundingClientRect();
      if (r.top < h) routier.style.setProperty('--x', borne((h - r.top) / Math.max(1, Math.min(r.height, h) * 1.15)).toFixed(4));
    }
  };
  const demander = () => { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } };
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander);
  if (etapes.length) activer(0);
  suivre();
})();
