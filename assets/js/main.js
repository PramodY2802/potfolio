(function () {
  const select = (selector, all = false) => all ? Array.from(document.querySelectorAll(selector)) : document.querySelector(selector);
  const on = (type, selector, listener, all = false) => {
    const elements = select(selector, all);
    if (!elements) return;
    if (all) {
      elements.forEach((element) => element.addEventListener(type, listener));
    } else {
      elements.addEventListener(type, listener);
    }
  };

  const header = select('#header');
  const navLinks = select('#navbar .scrollto', true);
  const backToTop = select('.back-to-top');

  const headerOffset = () => header ? header.offsetHeight : 0;

  const scrollToTarget = (hash) => {
    const target = select(hash);
    if (!target) return;
    window.scrollTo({
      top: target.offsetTop - headerOffset(),
      behavior: 'smooth'
    });
  };

  const setActiveNav = () => {
    const position = window.scrollY + headerOffset() + 120;
    navLinks.forEach((link) => {
      if (!link.hash) return;
      const section = select(link.hash);
      if (!section) return;
      const active = position >= section.offsetTop && position <= section.offsetTop + section.offsetHeight;
      link.classList.toggle('active', active);
    });

    if (backToTop) {
      backToTop.classList.toggle('active', window.scrollY > 320);
    }
  };

  window.addEventListener('load', setActiveNav);
  document.addEventListener('scroll', setActiveNav);

  on('click', '.mobile-nav-toggle', function () {
    const navbar = select('#navbar');
    if (!navbar) return;
    navbar.classList.toggle('navbar-mobile');
    this.classList.toggle('bi-list');
    this.classList.toggle('bi-x');
  });

  on('click', '.scrollto', function (event) {
    if (!this.hash || !select(this.hash)) return;
    event.preventDefault();

    const navbar = select('#navbar');
    const navbarToggle = select('.mobile-nav-toggle');
    if (navbar && navbar.classList.contains('navbar-mobile')) {
      navbar.classList.remove('navbar-mobile');
      if (navbarToggle) {
        navbarToggle.classList.toggle('bi-list');
        navbarToggle.classList.toggle('bi-x');
      }
    }

    scrollToTarget(this.hash);
  }, true);

  window.addEventListener('load', () => {
    if (window.location.hash && select(window.location.hash)) {
      scrollToTarget(window.location.hash);
    }
  });
})();
