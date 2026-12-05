(() => {
  const header = `
    <div class="announcement-bar">
      <a href="shop.html">Free delivery on orders over R1,500 <span aria-hidden="true">✦</span> Shop Hastings Ego</a>
    </div>
    <header class="site-header">
      <div class="header-brand">
        <button class="menu-button" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="mobile-nav">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
        <a class="brand-mark" href="index.html" aria-label="Hastings Ego home">
          <img src="assets/hastings-ego-logo.png" alt="">
          <span class="screen-reader-only">Hastings Ego</span>
        </a>
      </div>
      <nav class="main-nav" aria-label="Main navigation">
        <a href="shop.html">Shop all</a>
        <a href="shop.html?category=Merch">Merch</a>
        <a href="shop.html?category=Accessories">Accessories</a>
        <a href="about.html">About</a>
        <a href="help.html">Help</a>
        <a href="contact.html">Contact</a>
      </nav>
      <div class="header-tools">
        <form class="header-search" action="shop.html" method="get" role="search">
          <input type="search" name="q" placeholder="Search products" aria-label="Search products">
          <button type="submit" aria-label="Submit search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          </button>
        </form>
        <a class="mobile-search-link" href="shop.html" aria-label="Search products">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
        </a>
        <button class="bag-link" type="button" data-open-cart aria-label="Open shopping bag, 0 items" aria-expanded="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
          <span class="bag-count" data-cart-count>0</span>
        </button>
      </div>
    </header>
    <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile navigation" hidden>
      <form class="mobile-search" action="shop.html" method="get" role="search">
        <input type="search" name="q" placeholder="Search products" aria-label="Search products">
        <button type="submit" aria-label="Submit search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
        </button>
      </form>
      <a href="shop.html">Shop all</a>
      <a href="shop.html?category=Merch">Merch</a>
      <a href="shop.html?category=Accessories">Accessories</a>
      <a href="about.html">About Hastings Ego</a>
      <a href="help.html">Help & FAQs</a>
      <a href="track-order.html">Track an order</a>
      <a href="contact.html">Contact</a>
      <a href="policies.html">Store policies</a>
    </nav>`;
  const drawer = `
    <div class="cart-backdrop" data-cart-backdrop></div>
    <aside class="cart-drawer" data-cart-drawer aria-hidden="true" aria-labelledby="cart-title" role="dialog" aria-modal="true">
      <div class="cart-drawer-header">
        <h2 id="cart-title">Your bag <span data-drawer-count>(0)</span></h2>
        <button class="drawer-close" type="button" data-close-cart aria-label="Close shopping bag">×</button>
      </div>
      <div class="cart-drawer-items" data-drawer-items></div>
      <div class="side-cart-summary" data-drawer-summary hidden>
        <p><span>Subtotal</span><strong data-drawer-subtotal>R0</strong></p>
        <p class="shipping-note" data-drawer-shipping></p>
        <p class="drawer-message" data-drawer-message role="status"></p>
        <a class="button drawer-checkout" href="checkout.html">Checkout</a>
        <a class="text-link drawer-view-bag" href="bag.html">View bag</a>
      </div>
    </aside>`;
  const footer = `
    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-intro">
          <a class="footer-brand" href="index.html"><img src="assets/hastings-ego-logo.png" alt="Hastings Ego"></a>
          <p>Clothing for the self-made.</p>
          <a class="footer-email" href="mailto:hello@hastings-ego.co.za">hello@hastings-ego.co.za</a>
        </div>
        <nav class="footer-column" aria-label="Shop links">
          <h2>Shop</h2>
          <a href="shop.html">Shop all</a>
          <a href="shop.html?category=Merch">Merch</a>
          <a href="shop.html?category=Accessories">Accessories</a>
          <a href="size-guide.html">Size guide</a>
        </nav>
        <nav class="footer-column" aria-label="Customer care links">
          <h2>Customer care</h2>
          <a href="help.html">Help & FAQs</a>
          <a href="contact.html">Contact us</a>
          <a href="track-order.html">Track an order</a>
          <a href="shipping.html">Shipping & delivery</a>
        </nav>
        <nav class="footer-column" aria-label="About and policy links">
          <h2>Hastings Ego</h2>
          <a href="about.html">About us</a>
          <a href="policies.html">Store policies</a>
          <a href="returns.html">Returns & exchanges</a>
          <a href="privacy.html">Privacy</a>
          <a href="terms.html">Terms of service</a>
        </nav>
      </div>
      <div class="footer-bottom">
        <small>© <span data-year>${new Date().getFullYear()}</span> Hastings Ego. All rights reserved.</small>
        <a href="policies.html">Store policies</a>
      </div>
    </footer>`;

  document.querySelectorAll('[data-site-header]').forEach(node => { node.innerHTML = header; });
  document.querySelectorAll('[data-side-cart]').forEach(node => { node.innerHTML = drawer; });
  document.querySelectorAll('[data-site-footer]').forEach(node => { node.innerHTML = footer; });

  const cartDrawer = document.querySelector('[data-cart-drawer]');
  const cartBackdrop = document.querySelector('[data-cart-backdrop]');
  const openCartButton = document.querySelector('[data-open-cart]');
  const closeCartButton = document.querySelector('[data-close-cart]');
  const menuButton = document.querySelector('.menu-button');
  const mobileNav = document.querySelector('.mobile-nav');

  function closeCart() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
    openCartButton.setAttribute('aria-expanded', 'false');
    openCartButton.focus();
  }

  function openCart() {
    if (!cartDrawer) return;
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
    openCartButton.setAttribute('aria-expanded', 'true');
    closeCartButton.focus();
  }

  if (openCartButton) openCartButton.addEventListener('click', openCart);
  if (closeCartButton) closeCartButton.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);
  if (menuButton && mobileNav) {
    menuButton.addEventListener('click', () => {
      const isExpanded = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isExpanded));
      mobileNav.hidden = isExpanded;
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && cartDrawer && cartDrawer.classList.contains('open')) closeCart();
  });

  window.HastingsLayout = { openCart, closeCart };
})();
