const header = document.querySelector('.site-header');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
}).observe(header);
const menuButton = document.querySelector('.menu-toggle');
const dropdowns = [...document.querySelectorAll('.dropdown')];
const compactMenu = () => menuButton.offsetWidth > 0;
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
  item.addEventListener('mouseenter', () => { if (!compactMenu() && matchMedia('(hover: hover)').matches) { setOpen(true); openedByHover = true; } });
  item.addEventListener('mouseleave', () => { if (!compactMenu() && matchMedia('(hover: hover)').matches) { setOpen(false); openedByHover = false; } });
  item.addEventListener('focusout', event => {
    // On mobile, collapsing a group during pointer focus moves the next button
    // before its click can finish. Explicit controls close the accordion there.
    if (!compactMenu() && !item.contains(event.relatedTarget)) setOpen(false);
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
// The menu can collapse on text enlargement without a viewport resize.
let compact = compactMenu();
new ResizeObserver(() => {
  if (compact === compactMenu()) return;
  compact = compactMenu();
  closeMenu();
}).observe(menuButton);

// Preserve the full list if scripting is unavailable. On narrow screens the
// sidebar is a single disclosure, with social links kept in the footer.
const sidebar = document.querySelector('.company-sidebar');
if (sidebar) {
  const panel = sidebar.querySelector('.sidebar-panel');
  const toggle = document.createElement('button');
  panel.id = 'section-navigation';
  toggle.type = 'button';
  toggle.className = 'sidebar-toggle';
  toggle.textContent = sidebar.getAttribute('aria-label');
  toggle.setAttribute('aria-controls', panel.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
  sidebar.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !toggle.offsetWidth) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });
  const collapse = () => toggle.setAttribute('aria-expanded', 'false');
  document.addEventListener('click', event => {
    if (!sidebar.contains(event.target) || event.target.closest('a')) collapse();
  });
  sidebar.addEventListener('focusout', event => {
    if (event.relatedTarget && !sidebar.contains(event.relatedTarget)) collapse();
  });
  sidebar.prepend(toggle);
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--section-toggle-height', toggle.offsetHeight + 'px');
    if (!toggle.offsetHeight) collapse();
  }).observe(toggle);
}

const dialog = document.getElementById('preview-dialog');
const content = document.getElementById('dialog-content');
const info = {
  privacy: ['Informativa sulla privacy', 'Il modulo prepara una bozza nel browser. I dati non vengono inviati dal modulo al server di questo sito. Se invii l’email, il Consorzio Vivai Pontini riceverà il nome, l’azienda, l’indirizzo email e il messaggio per rispondere alla richiesta.', 'Per informazioni sul trattamento dei dati o per esercitare i tuoi diritti, contatta il Consorzio Vivai Pontini, Via Migliara 53 1/2 DX n°245, 04014 Pontinia (LT).'],
  cookies: ['Cookie e servizi esterni', 'Queste pagine non utilizzano cookie pubblicitari o di analisi. Le immagini, i video e i caratteri sono ospitati sul sito.', 'La mappa in Contatti si collega a Google solo se scegli di mostrarla. Google, il portale B2B e i social network gestiscono i dati secondo le proprie informative.']
};
let returnFocus;
function openDialog(html, trigger, { gallery = false } = {}) {
  dialog.classList.toggle('gallery-dialog', gallery);
  returnFocus = trigger;
  if (header.contains(returnFocus)) {
    returnFocus = compactMenu() ? menuButton : (returnFocus.closest('.dropdown')?.querySelector('.submenu-toggle') || returnFocus);
    closeMenu();
  }
  content.innerHTML = html;
  dialog.showModal();
  document.body.style.overflow = 'hidden';
}
document.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.info === 'video-capolavoro') {
    openDialog(`<h2 id="dialog-title">Capolavoro!</h2>
      <video class="cap-film" controls playsinline preload="metadata" poster="assets/capolavoro-poster.jpg" aria-label="Capolavoro! Dalle serre al punto vendita, video senza audio">
        <source src="assets/capolavoro.mp4" type="video/mp4"><source src="assets/capolavoro.webm" type="video/webm">
        <a href="assets/capolavoro.mp4">Guarda il video</a>
      </video><p>Dalle serre al punto vendita, le piante di Capolavoro! si riconoscono dalle etichette con il motivo del marmo e la finitura dorata.</p>`, button);
    content.querySelector('video').play().catch(() => {});
    return;
  }
  const [title, lead, description] = info[button.dataset.info];
  openDialog(`<p class="eyebrow">Vivai Pontini</p><h2 id="dialog-title">${title}</h2><p>${lead}</p><p>${description}</p><div class="dialog-links"><a href="mailto:info@vivaipontini.it">Scrivici</a><a href="tel:+390773852003">+39 0773 852003</a></div>`, button);
}));
dialog.addEventListener('close', () => content.querySelector('video')?.pause());
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (dialog.classList.contains('gallery-dialog') && event.target.matches('#lightbox-media, #dialog-content, dialog')) {
    dialog.close();
    return;
  }
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  dialog.classList.remove('gallery-dialog');
  lightboxItems = [];
  returnFocus?.focus();
});

// The same viewer serves category galleries and individual plant photographs.
let lightboxItems = [];
let lightboxIndex = 0;

function showLightboxItem() {
  const item = lightboxItems[lightboxIndex];
  const photo = dialog.querySelector('#lightbox-media img');
  photo.alt = item.name;
  photo.src = item.image;
  dialog.querySelector('#dialog-title').textContent = item.name;
}

function moveLightbox(step) {
  lightboxIndex = (lightboxIndex + step + lightboxItems.length) % lightboxItems.length;
  showLightboxItem();
}

function openLightbox(items, index, trigger) {
  lightboxItems = items;
  lightboxIndex = index;
  const controls = items.length > 1 ? `
    <button type="button" aria-label="Immagine precedente" data-lightbox-step="-1"></button>
    <button type="button" aria-label="Immagine successiva" data-lightbox-step="1"></button>` : '';
  openDialog(`<div id="lightbox-media"><img alt="" draggable="false">${controls}</div>
    <h2 id="dialog-title" aria-live="polite"></h2>`, trigger, { gallery: true });
  showLightboxItem();
  if (items.length < 2) return;
  const media = dialog.querySelector('#lightbox-media');
  media.querySelectorAll('[data-lightbox-step]').forEach(button => {
    button.addEventListener('click', () => moveLightbox(Number(button.dataset.lightboxStep)));
  });
  let start;
  media.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  media.addEventListener('touchcancel', () => { start = null; });
  media.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      moveLightbox(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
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
  if (lightboxItems.length < 2) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveLightbox(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

document.querySelector('#load-map')?.addEventListener('click', event => {
  const map = document.querySelector('.location-map');
  map.src = map.dataset.src;
  map.hidden = false;
  event.currentTarget.closest('.map-choice').hidden = true;
  document.querySelector('.location-address').hidden = false;
  map.focus();
});

const contactForm = document.getElementById('contact-form');
if (contactForm) {
  const params = new URLSearchParams(location.search);
  const plant = params.get('pianta');
  const species = ['Pothos', 'Anthurium', 'Ortensia', 'Monstera', 'Phalaenopsis', 'Dipladenia'];
  const topic = params.get('richiesta');
  const subject = contactForm.elements.oggetto;
  if (topic === 'disponibilita') subject.value = 'Disponibilità settimanale';
  if (topic === 'novita') subject.value = 'Aggiornamenti sul catalogo';
  if (species.includes(plant)) subject.value = (subject.value || 'Informazioni') + ' · ' + plant;
  const preview = contactForm.querySelector('.mail-preview');
  const draft = contactForm.querySelector('#mail-draft');
  const launch = contactForm.querySelector('.mail-launch');
  const status = contactForm.querySelector('.form-status');
  function setMailStatus(before, after = '.') {
    const link = document.createElement('a');
    link.href = contactForm.action;
    link.textContent = link.href.slice('mailto:'.length);
    status.replaceChildren(before, link, after);
  }
  contactForm.addEventListener('input', () => {
    preview.hidden = true;
    status.textContent = '';
    draft.value = '';
    launch.removeAttribute('href');
  });
  contactForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const data = new FormData(contactForm);
    const title = subject.value.trim() || 'Richiesta di informazioni';
    const body = [data.get('messaggio').trim(), '', data.get('nome').trim(),
      data.get('azienda').trim(), data.get('email').trim()].join('\r\n');
    draft.value = body;
    const uri = 'mailto:info@vivaipontini.it?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
    const long = uri.length > 1900;
    launch.href = long ? uri.split('&body=')[0] : uri;
    if (long) setMailStatus('Copia il testo e incollalo nella tua app di posta. Invia la richiesta a ');
    else setMailStatus('Bozza pronta. Apri la tua app di posta per inviarla a ', ', oppure copia il testo.');
    preview.hidden = false;
    status.focus();
  });
  contactForm.querySelector('.copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      setMailStatus('Testo copiato. Incollalo nella tua email a ');
    } catch {
      draft.select();
      status.textContent = 'Testo selezionato. Usa il comando Copia del dispositivo.';
    }
  });
}
