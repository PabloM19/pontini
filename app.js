const header = document.querySelector('.site-header');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
}).observe(header);
const menuButton = document.querySelector('.menu-toggle');
const dropdowns = [...document.querySelectorAll('.dropdown')];
function closeDropdowns(except) {
  dropdowns.forEach(item => {
    if (item === except) return;
    item.classList.remove('open');
    item.querySelector('.submenu-toggle').setAttribute('aria-expanded', 'false');
  });
}
function closeMenu() {
  header.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');
  closeDropdowns();
}
menuButton.addEventListener('click', () => {
  const open = header.classList.toggle('menu-open');
  menuButton.setAttribute('aria-expanded', String(open));
  if (!open) closeDropdowns();
});
dropdowns.forEach(item => {
  const button = item.querySelector('.submenu-toggle');
  let openedByHover = false;
  const setOpen = open => {
    if (open) closeDropdowns(item);
    item.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => { setOpen(openedByHover || !item.classList.contains('open')); openedByHover = false; });
  item.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover) and (min-width: 1101px)').matches) { setOpen(true); openedByHover = true; } });
  item.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover) and (min-width: 1101px)').matches) { setOpen(false); openedByHover = false; } });
  item.addEventListener('focusout', event => {
    // On mobile, collapsing a group during pointer focus moves the next button
    // before its click can finish. Explicit controls close the accordion there.
    if (matchMedia('(min-width: 1101px)').matches && !item.contains(event.relatedTarget)) setOpen(false);
  });
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) closeMenu();
  if (event.target.closest('nav a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || dialog.open) return;
  const focusTarget = header.classList.contains('menu-open')
    ? menuButton
    : header.querySelector('.dropdown.open .submenu-toggle');
  if (!focusTarget) return;
  event.preventDefault();
  closeMenu();
  focusTarget.focus();
});
matchMedia('(min-width: 1101px)').addEventListener('change', closeMenu);

const dialog = document.getElementById('preview-dialog');
const content = document.getElementById('dialog-content');
const info = {
  'video-ortensie': ['Ortensie prefinite', 'Video in preparazione.', 'Il video dedicato alla coltivazione delle ortensie sarà inserito dopo la consegna del materiale definitivo.'],
  'video-capolavoro': ['Capolavoro!', 'The Art of Italian Plants', 'Il video dedicato al marchio Capolavoro! sarà inserito prossimamente.'],
  disponibilita: ['Disponibilità settimanale', 'Elenco in aggiornamento.', 'Il collegamento al servizio di disponibilità settimanale sarà inserito prossimamente. Per conoscere le piante disponibili puoi contattarci ai recapiti qui sotto.'],
  'download-catalogo': ['Scarica il catalogo', 'Catalogo in preparazione.', 'Il catalogo PDF sarà disponibile prossimamente. Nel frattempo puoi richiedere informazioni al Consorzio.'],
  'video-acqua': ['Riutilizzo dell’acqua di irrigazione', 'Video in preparazione.', 'Il video dedicato al riutilizzo dell’acqua sarà inserito prossimamente.'],
  'video-irrigazione': ['Sistema a flusso e riflusso', 'Video in preparazione.', 'Il video dedicato al sistema di irrigazione sarà inserito prossimamente.'],
  'video-rfid': ['Gestione e logistica RFID', 'Video in preparazione.', 'Il video dedicato alla gestione delle scorte e delle spedizioni sarà inserito prossimamente.'],
  whatsapp: ['WhatsApp', 'Restiamo in contatto.', 'Il collegamento WhatsApp sarà disponibile dopo la conferma del numero dedicato. Nel frattempo puoi chiamarci o scriverci via email.'],
  video: ['Video corporate', 'La nostra passione, ogni giorno.', 'Il video di presentazione del Consorzio Vivai Pontini sarà disponibile prossimamente.'],
  b2b: ['Area riservata B2B', 'Uno spazio dedicato ai nostri partner.', 'L’accesso all’area riservata sarà disponibile prossimamente. Per informazioni puoi contattarci direttamente.'],
  catalogo: ['Il nostro catalogo', 'Una selezione coltivata con passione.', 'Prodotti Featured, Collezione Speciale, Piante verdi e Piante da fiore: il catalogo completo e i PDF da scaricare saranno disponibili prossimamente.'],
  speciale: ['Collezione Speciale', 'Varietà dal carattere unico.', 'La selezione completa è in preparazione. Contattaci per conoscere le nostre piante e la loro disponibilità.'],
  verdi: ['Piante verdi', 'La natura, in tutte le sue forme.', 'La galleria completa delle nostre piante verdi sarà disponibile prossimamente.'],
  fiore: ['Piante da fiore', 'Il colore prende vita.', 'La galleria completa delle nostre piante da fiore sarà disponibile prossimamente.'],
  tecnologie: ['Tecnologie adottate', 'Tradizione e innovazione si incontrano.', 'Una sezione dedicata alle nostre serre, ai sistemi di irrigazione e alle tecnologie di coltivazione. Contenuti in preparazione.'],
  eco: ['ECO investimenti', 'Coltivare guardando al futuro.', 'La sezione dedicata a sostenibilità, acqua ed energia è in preparazione.'],
  team: ['Il team', 'Le persone dietro ogni pianta.', 'Presto potrai conoscere il team del Consorzio Vivai Pontini.'],
  privacy: ['Privacy Policy', 'Informativa in preparazione.', 'Il testo definitivo sarà inserito prima della pubblicazione del sito.'],
  cookies: ['Cookie Policy', 'Informativa in preparazione.', 'La pagina Contatti incorpora una mappa di Google Maps, un servizio esterno.'],
  preferenze: ['Preferenze cookie', 'Nessuna preferenza da configurare.', 'Questa anteprima non installa cookie di analisi o pubblicità.'],
  newsletter: ['La newsletter Vivai Pontini', 'Novità, piante e ispirazioni.', 'Le iscrizioni apriranno prossimamente. Nel frattempo puoi scriverci per ricevere informazioni.']
};
const plants = {
  dipladenia: {name:'Dipladenia (Mandevilla)',image:null,copy:'La Dipladenia (Mandevilla) rappresenta la sintesi ideale tra maestria colturale e innovazione tecnologica.'},
  monstera: {name:'Monstera',image:null,copy:'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis massa purus, ornare et auctor eu, rutrum et turpis.'},
  phalaenopsis: {name:'Phalaenopsis',image:null,copy:'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas scelerisque, ligula non imperdiet bibendum.'},
  pothos: {name:'Pothos',image:'pothos.webp',copy:'Foglie generose e sfumature di verde. Una delle piante protagoniste della nostra selezione.'},
  ortensia: {name:'Ortensia',image:'ortensia.webp',copy:'Fioriture ricche e una palette naturale di colori, dal rosa all’azzurro. Scopri la nostra passione per le ortensie.'},
  anthurium: {name:'Anthurium',image:'anthurium.webp',copy:'Forme eleganti e colori intensi. Una presenza distintiva nella nostra selezione di piante ornamentali.'}
};
let returnFocus;
function openDialog(html, trigger, { gallery = false } = {}) {
  dialog.classList.toggle('gallery-dialog', gallery);
  returnFocus = trigger;
  if (header.contains(returnFocus)) {
    returnFocus = matchMedia('(max-width: 1100px)').matches ? menuButton : (returnFocus.closest('.dropdown')?.querySelector('.submenu-toggle') || returnFocus);
    closeMenu();
  }
  content.innerHTML = html;
  dialog.showModal();
  document.body.style.overflow = 'hidden';
}
document.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => {
  const [title, lead, description] = info[button.dataset.info];
  openDialog(`<p class="eyebrow">Vivai Pontini</p><h2 id="dialog-title">${title}</h2><p><strong>${lead}</strong></p><p>${description}</p><div class="dialog-links"><a href="mailto:info@vivaipontini.it">Scrivici</a><a href="tel:+390773852003">+39 0773 852003</a></div>`, button);
}));
document.querySelectorAll('[data-plant]').forEach(button => button.addEventListener('click', () => {
  const plant = plants[button.dataset.plant];
  const media = plant.image
    ? `<img class="dialog-image" src="assets/${plant.image}" alt="${plant.name}">`
    : '<div class="catalog-placeholder dialog-placeholder"><svg aria-hidden="true"><use href="#i-leaf"/></svg><span>Immagine da inserire</span></div>';
  openDialog(`${media}<p class="eyebrow">Selezione di piante ornamentali</p><h2 id="dialog-title">${plant.name}</h2><p>${plant.copy}</p><p>La scheda completa sarà disponibile prossimamente. Contattaci per maggiori informazioni.</p><div class="dialog-links"><a href="mailto:info@vivaipontini.it">Richiedi informazioni</a></div>`, button);
}));
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  dialog.classList.remove('gallery-dialog');
  lightboxItems = [];
  returnFocus?.focus();
});

// A single accessible lightbox covers real photographs and missing-image slots.
let lightboxItems = [];
let lightboxIndex = 0;
const lightboxSize = new ResizeObserver(updateLightboxZoom);
dialog.addEventListener('close', () => lightboxSize.disconnect());

function updateLightboxZoom() {
  const media = document.getElementById('lightbox-media');
  if (!dialog.open || !media) return;
  const image = media.querySelector('img');
  const zoom = dialog.querySelector('.lightbox-zoom');
  zoom.disabled = !image?.naturalWidth ||
    (image.naturalWidth <= media.clientWidth && image.naturalHeight <= media.clientHeight);
  if (zoom.disabled) setLightboxZoom(false);
}

function setLightboxZoom(active) {
  const media = document.getElementById('lightbox-media');
  const zoom = dialog.querySelector('.lightbox-zoom');
  media.classList.toggle('is-zoomed', active);
  zoom.setAttribute('aria-pressed', String(active));
  media.tabIndex = active ? 0 : -1;
  const image = media.querySelector('img');
  if (active) {
    image.style.width = `${image.naturalWidth}px`;
    media.scrollLeft = (media.scrollWidth - media.clientWidth) / 2;
    media.scrollTop = (media.scrollHeight - media.clientHeight) / 2;
  } else {
    image?.style.removeProperty('width');
    media.scrollTo(0, 0);
    if (document.activeElement === media) dialog.querySelector('.dialog-close').focus();
  }
}

function showLightboxItem() {
  const item = lightboxItems[lightboxIndex];
  const media = document.getElementById('lightbox-media');
  setLightboxZoom(false);
  media.replaceChildren();
  if (item.image) {
    const img = document.createElement('img');
    img.alt = item.name;
    img.addEventListener('load', updateLightboxZoom);
    img.src = item.image;
    media.append(img);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'catalog-placeholder lightbox-placeholder';
    const leaf = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    leaf.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-leaf');
    leaf.append(use);
    const label = document.createElement('span');
    label.textContent = 'Immagine da inserire';
    placeholder.append(leaf, label);
    media.append(placeholder);
  }
  document.getElementById('dialog-title').textContent = item.name;
  const counter = document.getElementById('lightbox-counter');
  if (counter) counter.textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;
  updateLightboxZoom();
}
function moveLightbox(step) {
  lightboxIndex = (lightboxIndex + step + lightboxItems.length) % lightboxItems.length;
  showLightboxItem();
}
function openLightbox(items, index, trigger) {
  lightboxItems = items;
  lightboxIndex = index;
  const note = trigger.closest('[data-lightbox-note]')?.dataset.lightboxNote;
  const controls = items.length > 1 ? `<div class="lightbox-controls">
    <button type="button" aria-label="Immagine precedente" data-lightbox-step="-1">‹</button>
    <p id="lightbox-counter" role="status"></p>
    <button type="button" aria-label="Immagine successiva" data-lightbox-step="1">›</button>
  </div>` : '';
  openDialog(`<div id="lightbox-media" role="region" aria-label="Fotografia" tabindex="-1"></div>
    <div class="lightbox-bar">
      <div class="lightbox-caption"><h2 id="dialog-title"></h2>${note ? '<p></p>' : ''}</div>
      <div class="lightbox-tools">
        ${controls}
        <button type="button" class="lightbox-zoom" aria-controls="lightbox-media" aria-pressed="false" disabled>Ingrandisci 1:1</button>
      </div>
    </div>`, trigger, { gallery: true });
  if (note) dialog.querySelector('.lightbox-caption p').textContent = note;
  const media = document.getElementById('lightbox-media');
  const zoom = dialog.querySelector('.lightbox-zoom');
  zoom.addEventListener('click', () => {
    setLightboxZoom(zoom.getAttribute('aria-pressed') === 'false');
  });
  media.addEventListener('click', event => {
    if (event.target.matches('img') && !zoom.disabled && zoom.getAttribute('aria-pressed') === 'false') {
      setLightboxZoom(true);
    }
  });
  dialog.querySelectorAll('[data-lightbox-step]').forEach(button => button.addEventListener('click', () => moveLightbox(Number(button.dataset.lightboxStep))));
  showLightboxItem();
  lightboxSize.observe(media);
}
document.querySelectorAll('[data-lightbox-group]').forEach(button => {
  button.addEventListener('click', () => {
    const group = [...document.querySelectorAll('[data-lightbox-group]')].filter(item => item.dataset.lightboxGroup === button.dataset.lightboxGroup);
    openLightbox(group.map(item => ({ name: item.dataset.lightboxName, image: item.dataset.lightboxImage })), group.indexOf(button), button);
  });
});
document.querySelectorAll('[data-gallery-image]').forEach(button => {
  button.addEventListener('click', () => openLightbox([{ name: button.dataset.galleryAlt, image: button.dataset.galleryImage }], 0, button));
});
dialog.addEventListener('keydown', event => {
  if (lightboxItems.length < 2 || event.target.matches('#lightbox-media.is-zoomed')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveLightbox(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

document.querySelectorAll('[data-photo-carousel]').forEach(carousel => {
  const track = carousel.querySelector('[data-carousel-track]');
  const navigation = carousel.querySelector('[data-carousel-nav]');
  const previous = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  const count = carousel.querySelector('[data-carousel-count]');
  const slides = [...track.children];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);

  function updateNavigation() {
    const scrollable = maxScroll() > 2;
    if (navigation.hidden === scrollable) {
      navigation.hidden = !scrollable;
      if (scrollable) {
        carousel.setAttribute('aria-roledescription', 'carosello');
        track.tabIndex = 0;
      } else {
        carousel.removeAttribute('aria-roledescription');
        track.removeAttribute('tabindex');
      }
    }
    if (!scrollable) return;
    const left = track.scrollLeft;
    const right = left + track.clientWidth;
    const visible = slides.flatMap((slide, index) =>
      slide.offsetLeft >= left - 2 && slide.offsetLeft + slide.offsetWidth <= right + 2
        ? [index + 1]
        : []
    );
    if (visible.length) {
      const range = visible.length > 1 ? `${visible[0]}–${visible.at(-1)}` : visible[0];
      const label = `${range} / ${slides.length}`;
      if (count.textContent !== label) count.textContent = label;
    }
    previous.setAttribute('aria-disabled', String(left <= 2));
    next.setAttribute('aria-disabled', String(left >= maxScroll() - 2));
  }

  function goTo(left) {
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function step(direction) {
    const stops = slides.map(slide => Math.min(slide.offsetLeft, maxScroll()));
    const target = direction > 0
      ? stops.find(left => left > track.scrollLeft + 2)
      : stops.findLast(left => left < track.scrollLeft - 2);
    if (target !== undefined) goTo(target);
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('keydown', event => {
    if (event.target !== track) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  track.addEventListener('scroll', updateNavigation, { passive: true });
  const resizeObserver = new ResizeObserver(updateNavigation);
  resizeObserver.observe(track);
  updateNavigation();
});

document.querySelectorAll('.testimonials').forEach(section => {
  const quotes = [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae purus eget sapien feugiat sollicitudin. Nulla facilisi. Donec tincidunt, sapien sed dignissim consequat, neque arcu malesuada justo.',
    'Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae. Aliquam erat volutpat. Morbi commodo, erat ut consequat finibus, tortor lorem posuere nisl.'
  ];
  let current = 0;
  section.querySelectorAll('[data-testimonial-step]').forEach(button => button.addEventListener('click', () => {
    current = (current + Number(button.dataset.testimonialStep) + quotes.length) % quotes.length;
    section.querySelector('[data-testimonial-quote]').textContent = quotes[current];
    section.querySelector('[data-testimonial-counter]').textContent = `${current + 1} / ${quotes.length}`;
  }));
});

const contactForm = document.getElementById('contact-form');
contactForm?.addEventListener('submit', event => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;
  const status = contactForm.querySelector('.form-status');
  status.textContent = 'Anteprima completata. Il messaggio non è stato inviato: per contattarci, scrivi a info@vivaipontini.it.';
  status.focus();
});
