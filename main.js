/* ================================================================
   MAIN.JS — Portfolio Interactions

   Stacking logic (matches example.webm exactly):
   - Cards are position:sticky in normal document flow
   - Each card sticks at the same top value (80px + small offset)
   - As you scroll, later cards slide up and COVER earlier ones
   - Card 1 peeks from behind card 2, card 2 peeks behind card 3
   - JS adds .buried class to covered cards → slight scale + dim
   - Individual tilt applied from data-tilt attribute
================================================================ */


/* ── 1. LOADER ───────────────────────────────────────────────── */
const loaderWords = [
  { text: 'Hello',      cls: 'lf-0' },
  { text: 'Namaste',    cls: 'lf-2' },
  { text: 'Bonjour',    cls: 'lf-3' },
  { text: 'Hola',       cls: 'lf-4' },
  { text: 'Ciao',       cls: 'lf-5' },
  { text: 'Merhaba',    cls: 'lf-6' },
  { text: 'Konnichiwa', cls: 'lf-7' },
  { text: 'Vanakkam',   cls: 'lf-1' },
];

const wordEl   = document.getElementById('loader-word');
const fillEl   = document.getElementById('loader-fill');
const curEl    = document.getElementById('l-cur');
const totEl    = document.getElementById('l-tot');
const loaderEl = document.getElementById('loader');
const pageEl   = document.getElementById('page');

totEl.textContent  = loaderWords.length;
wordEl.textContent = loaderWords[0].text;
wordEl.className   = loaderWords[0].cls;
fillEl.style.width = (1 / loaderWords.length * 100) + '%';

let li = 0;
const loaderTimer = setInterval(() => {
  li++;
  if (li < loaderWords.length) {
    wordEl.classList.add('swap');
    setTimeout(() => {
      wordEl.textContent = loaderWords[li].text;
      wordEl.className   = loaderWords[li].cls;
      curEl.textContent  = li + 1;
      fillEl.style.width = ((li + 1) / loaderWords.length * 100) + '%';
      wordEl.classList.remove('swap');
    }, 160);
  } else {
    clearInterval(loaderTimer);
    setTimeout(() => {
      loaderEl.classList.add('out');
      pageEl.classList.remove('hidden');
      pageEl.classList.add('visible');
      afterLoad();
    }, 400);
  }
}, 150);


/* ── 2. LIVE CLOCK ───────────────────────────────────────────── */
function updateClock() {
  const el = document.getElementById('hero-clock');
  if (el) el.textContent = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false, timeZone: 'Asia/Kolkata'
  });
}
updateClock();
setInterval(updateClock, 1000);


/* ── 3. NAV ACTIVE SECTION ───────────────────────────────────── */
const navItems    = document.querySelectorAll('.nav-link-item');
const navSections = document.querySelectorAll('section[id]');
const navMap      = {};
navItems.forEach(l => { const s = l.getAttribute('data-s'); if (s) navMap[s] = l; });

const navObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navItems.forEach(l => l.classList.remove('active'));
      if (navMap[e.target.id]) navMap[e.target.id].classList.add('active');
    }
  });
}, { threshold: 0.35 });
navSections.forEach(s => navObs.observe(s));


/* ── 4. STICKY CARD POSITIONING ──────────────────────────────── */
/*
  The #sticky-card-wrap is position:absolute inside #page.
  We measure hero.top → about.bottom and set the wrap's height
  so the sticky card travels alongside those sections.
*/
function positionStickyCard() {
  const wrap     = document.getElementById('sticky-card-wrap');
  const heroEl   = document.getElementById('hero');
  const aboutEl  = document.getElementById('about');
  if (!wrap || !heroEl || !aboutEl) return;

  const heroTop   = heroEl.offsetTop;
  const aboutBot  = aboutEl.offsetTop + aboutEl.offsetHeight;

  wrap.style.top    = heroTop + 'px';
  wrap.style.height = (aboutBot - heroTop + 180) + 'px'; // extends 40px beyond about bottom
}


/* ── 5. FLIP LOGIC ───────────────────────────────────────────── */
/*
  - Flips to BACK (name) when #skills enters viewport
  - Flips BACK to FRONT (photo) when #hero OR #about enters viewport
*/
function initFlip() {
  const flipInner = document.getElementById('flip-inner');
  const heroEl    = document.getElementById('hero');
  const skillsEl  = document.getElementById('skills');
  const aboutEl   = document.getElementById('about');
  if (!flipInner) return;

  // Flip to name when skills visible
  new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) flipInner.classList.add('flipped'); });
  }, { threshold: 0.15 }).observe(skillsEl);

  // Flip back when hero visible (scroll up) or about visible (scroll down)
  [heroEl, aboutEl].forEach(el => {
    new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) flipInner.classList.remove('flipped'); });
    }, { threshold: 0.15 }).observe(el);
  });
}


/* ── 6. SKILL CARD TILT ──────────────────────────────────────── */
/*
  Reads data-tilt from each card and sets --tilt CSS variable.
  CSS uses: transform: rotate(var(--tilt)) on the card.
*/
function initTilts() {
  const skillsEl = document.getElementById('skills');
  const header   = skillsEl ? skillsEl.querySelector('.skills-header') : null;
  const cards    = Array.from(document.querySelectorAll('.skill-card'));

  cards.forEach(card => {
    const deg = card.getAttribute('data-tilt') || '0';
    card.style.setProperty('--tilt', deg + 'deg');
  });

  if (!skillsEl || !header || !cards.length) return;

  function setup() {
    const hh = header.offsetHeight;
    skillsEl.style.setProperty('--hh', hh + 'px');

    const stackHeight = cards.reduce((sum, card, i) => {
      return sum + card.offsetHeight - (i > 0 ? 25 : 0);
    }, 0);

    const totalH = hh + stackHeight + 80;
    skillsEl.style.minHeight = totalH + 'px';
    skillsEl.style.paddingBottom = '80px';
  }

  setup();
  window.addEventListener('resize', setup);
}


/* ── 7. SKILL CARD BURIED STATE ──────────────────────────────── */
/*
  As the user scrolls, each card that has another card on top
  of it gets the .buried class → CSS scales it down slightly
  and dims it, creating the depth illusion from the video.

  We determine which card is "on top" by checking which sticky
  card is currently at the top of the viewport.

  Strategy:
  - For each card, check if its sticky position has been reached
    AND a later card is also sticky (covering it).
  - The card whose top edge is at exactly the sticky threshold
    is the current top card. All cards with lower index = buried.
*/
function updateBuried() {
  const cards    = Array.from(document.querySelectorAll('.skill-card'));
  const skillsEl = document.getElementById('skills');
  const header   = skillsEl ? skillsEl.querySelector('.skills-header') : null;
  if (!cards.length || !skillsEl) return;

  const hhRaw = getComputedStyle(skillsEl).getPropertyValue('--hh').trim();
  const hh    = parseFloat(hhRaw) || 200;
  let activeIdx = 0;

  cards.forEach((card, i) => {
    const stickyTop = hh + i * 12;
    const rect      = card.getBoundingClientRect();
    if (rect.top <= stickyTop + 2) {
      activeIdx = i;
    }
  });

  // When all cards are stacked, release the header to scroll away
  if (header) {
    const allStacked = activeIdx === cards.length - 1;
    if (allStacked) {
      const lastCard = cards[cards.length - 1];
      const lastCardRect = lastCard.getBoundingClientRect();
      // Once the last card is at the sticky point, start scrolling the header away
      if (lastCardRect.top <= hh + (cards.length - 1) * 12 + 2) {
        // Calculate scroll distance: how far beyond the sticky point the card is
        const scrollBeyond = (hh + (cards.length - 1) * 12) - lastCardRect.top;
        header.style.setProperty('--header-offset', scrollBeyond + 'px');
      } else {
        header.style.setProperty('--header-offset', '0px');
      }
    } else {
      header.style.setProperty('--header-offset', '0px');
    }
  }

  cards.forEach((card, i) => {
    if (i < activeIdx) {
      card.classList.add('buried');
    } else {
      card.classList.remove('buried');
    }
  });
}


/* ── 8. SCROLL REVEALS ───────────────────────────────────────── */
function initReveals() {
  ['.hero-left', '.skills-header', '.about-wrap', '.project-card', '.contact-marquee', '.contact-details']
    .forEach(sel => {
      document.querySelectorAll(sel).forEach((el, i) => {
        el.classList.add('reveal');
        el.style.transitionDelay = (i * 0.07) + 's';
      });
    });

  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));
}


/* ── AFTER LOAD — run everything that needs DOM dimensions ───── */
function afterLoad() {
  positionStickyCard();
  initFlip();
  initTilts();
  initReveals();
  updateBuried(); // initial state
  window.addEventListener('scroll', updateBuried, { passive: true });
  window.addEventListener('resize', () => {
    positionStickyCard();
    updateBuried();
  });
}

function copy() {
  CopyText = "periyaswamy196@gmail.com"
  navigator.clipboard.writeText(CopyText);
  alert("Email Copied to Clipboard: " + CopyText);
}