// Vitrine animée : rien n'est caché tant que ce script n'a pas démarré, et tout reste immobile si l'appareil demande moins d'animations.
(() => {
  // Menu du téléphone : se referme après un choix, avec Échap ou en touchant ailleurs
  const menu = document.querySelector('.menu-tel');
  if (menu) {
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }

  // Bande des métiers : flèches et glissement du doigt toujours possibles, défilement seul plus bas
  const film = document.querySelector('.metiers');
  const boutons = document.querySelector('.film-boutons');
  let boucle = 0; let repos = 0; let arret = false;
  const largeurCarte = () => film.children[1].offsetLeft - film.children[0].offsetLeft;
  if (film && boutons) {
    boutons.hidden = false;
    boutons.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const sens = Number(b.dataset.film);
      if (!sens) { arret = !arret; b.setAttribute('aria-pressed', arret); b.setAttribute('aria-label', document.documentElement.lang === 'en' ? (arret ? 'Resume scrolling' : 'Stop scrolling') : (arret ? 'Reprendre le défilement' : 'Arrêter le défilement')); return; }
      repos = performance.now() + 5000;
      if (boucle && sens < 0 && film.scrollLeft < largeurCarte()) film.scrollLeft += boucle;
      film.scrollBy({ left: sens * largeurCarte(), behavior: 'smooth' });
    });
  }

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

  // Apparitions, décalées dans un même groupe
  const guet = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('vu'); guet.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px' });
  tous('.section-tete, .titre-mots, .metiers, .probleme, .atout, .tarif, .gps-bloc, .faq details, .apropos > *, .terrain > *, .final .ctas, .video, .fonction').forEach((e) => {
    e.classList.add('entre');
    e.style.setProperty('--rang', [...e.parentElement.children].indexOf(e) % 5);
    guet.observe(e);
  });

  // Métiers : la bande avance seule et boucle ; elle s'arrête sous la souris, au toucher, au clavier et hors de l'écran
  if (film) {
    const cartes = [...film.children];
    cartes.forEach((c) => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); d.removeAttribute('data-scene'); film.append(d); });
    // La seconde photo d'une carte n'est chargée que si on voit la carte ; l'échange commence une fois qu'elle est là
    const jeu = new IntersectionObserver((l) => l.forEach((x) => {
      const seconde = $('img[data-src]', x.target);
      if (x.isIntersecting && seconde) { seconde.src = seconde.dataset.src; seconde.removeAttribute('data-src'); seconde.decode().then(() => x.target.classList.add('duo'), () => {}); }
      x.target.classList.toggle('joue', x.isIntersecting);
    }));
    [...film.children].forEach((e) => jeu.observe(e));
    // Sur téléphone, une carte entière à la fois : la bande avance d'une carte toutes les 4,5 s au lieu de glisser
    const parCarte = window.matchMedia('(max-width: 640px)'); let prochaine = 0;
    let visible = false; let survol = false; let x = 0; let avant = 0; // x : position exacte, au demi-pixel
    // À l'arrivée, une carte est au milieu et il y en a des deux côtés : la bande part de la copie, pas du bord gauche
    const mesurer = () => { boucle = film.children[cartes.length].offsetLeft - cartes[0].offsetLeft; };
    const centrer = () => { mesurer(); if (!parCarte.matches) { film.scrollLeft = boucle - (film.clientWidth - cartes[0].offsetWidth) / 2; x = film.scrollLeft; } };
    centrer(); addEventListener('load', centrer, { once: true });
    const avancer = (t) => {
      if (!visible) return;
      const dt = Math.min(50, t - avant); avant = t;
      if (parCarte.matches) {
        if (arret || t < repos || film.matches(':focus-visible')) prochaine = t + 4500;
        else if (t > prochaine) { prochaine = t + 4500; if (film.scrollLeft >= boucle - 2) film.scrollTo({ left: film.scrollLeft - boucle, behavior: 'instant' }); film.scrollBy({ left: largeurCarte(), behavior: 'smooth' }); }
        requestAnimationFrame(avancer); return;
      }
      if (arret || survol || t < repos || film.matches(':focus-visible')) x = film.scrollLeft;
      else { if (Math.abs(film.scrollLeft - x) > 2) x = film.scrollLeft; x += dt * 0.042; if (x >= boucle) x -= boucle; film.scrollLeft = x; }
      requestAnimationFrame(avancer);
    };
    new IntersectionObserver(([e]) => { const etait = visible; visible = e.isIntersecting; if (visible && !etait) { mesurer(); avant = performance.now(); prochaine = avant + 4500; requestAnimationFrame(avancer); } }).observe(film);
    film.addEventListener('pointerenter', (e) => { survol = e.pointerType === 'mouse'; }); film.addEventListener('pointerleave', () => { survol = false; });
    ['touchstart', 'touchmove', 'touchend', 'wheel'].forEach((n) => film.addEventListener(n, () => { repos = performance.now() + 3500; }, { passive: true }));
    addEventListener('resize', mesurer);
  }

  // Accueil : les visages défilent de chaque côté du titre, les vues d'Abidjan se relaient (chargées une fois la page affichée)
  tous('.mur .col').forEach((c) => { const f = document.createElement('div'); f.className = 'file'; f.append(...c.children); [...f.children].forEach((i) => f.append(i.cloneNode())); c.append(f); });
  const fond = $('.heros-fond');
  if (fond) addEventListener('load', () => setTimeout(() => {
    ['abidjan-plateau', 'abidjan-pont'].forEach((n) => { const v = fond.firstElementChild.cloneNode(true); $('source', v).srcset = `/vitrine/photos/${n}-tel.webp`; const i = $('img', v); i.removeAttribute('fetchpriority'); i.src = `/vitrine/photos/${n}.webp`; fond.append(v); });
    let n = 0; const vuesFond = [...fond.children]; vuesFond[0].classList.add('vue'); fond.classList.add('tourne');
    setInterval(() => { if (document.hidden || scrollY > innerHeight) return; const suivante = (n + 1) % vuesFond.length; if (!$('img', vuesFond[suivante]).complete) return; vuesFond[n].classList.remove('vue'); n = suivante; vuesFond[n].classList.add('vue'); }, 6500);
  }, 4000));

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
  };
  const demander = () => { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } };
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander);
  if (etapes.length) activer(0);
  suivre();
})();
