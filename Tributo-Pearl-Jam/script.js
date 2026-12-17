// ─── NAV SCROLL ───
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// ─── HAMBURGER ───
function toggleMenu() {
  document.getElementById('navLinks').classList.toggle('open');
}

// ─── CAROUSEL ───
let currentSlide = 0;
const slides = document.querySelectorAll('.carousel-slide');
const dots = document.querySelectorAll('.dot');
let autoPlay = setInterval(() => nextSlide(), 5000);

function goToSlide(n) {
  slides[currentSlide].classList.remove('active');
  dots[currentSlide].classList.remove('active');
  currentSlide = (n + slides.length) % slides.length;
  slides[currentSlide].classList.add('active');
  dots[currentSlide].classList.add('active');
  document.getElementById('carouselTrack').style.transform = `translateX(-${
    currentSlide * 100
  }%)`;
  resetAuto();
}

function nextSlide() {
  goToSlide(currentSlide + 1);
}
function prevSlide() {
  goToSlide(currentSlide - 1);
}

function resetAuto() {
  clearInterval(autoPlay);
  autoPlay = setInterval(() => nextSlide(), 5000);
}

// ─── ACCORDION ───
function toggleAccordion(header) {
  const item = header.parentElement;
  const isOpen = item.classList.contains('open');
  document
    .querySelectorAll('.accordion-item')
    .forEach((i) => i.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

// ─── SCROLL REVEAL ───
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 },
);

revealEls.forEach((el) => observer.observe(el));
