(function () {
  'use strict';

  const STORAGE = {
    cart: 'bakery45_cart_v1',
    member: 'bakery45_member_v1',
    orders: 'bakery45_orders_v1',
    newsletter: 'bakery45_newsletter_v1',
    submissions: 'bakery45_submissions_v1',
    promo: 'bakery45_promo_v1'
  };

  const memoryStorage = {};

  const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  });

  const state = {
    cart: readStorage(STORAGE.cart, []),
    heroIndex: 0,
    heroTimer: null,
    activeFilter: 'all',
    activePromo: readStorage(STORAGE.promo, null),
    deferredInstallPrompt: null,
    latestOrderText: ''
  };

  function qs(selector, scope = document) {
    return scope.querySelector(selector);
  }

  function qsa(selector, scope = document) {
    return Array.from(scope.querySelectorAll(selector));
  }

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? (memoryStorage[key] ?? fallback) : JSON.parse(raw);
    } catch {
      return memoryStorage[key] ?? fallback;
    }
  }

  function writeStorage(key, value) {
    memoryStorage[key] = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Browser dengan storage dibatasi tetap bisa memakai sesi aktif. */
    }
  }

  function showToast(message) {
    const toast = qs('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2500);
  }

  function safeOpenDialog(dialog) {
    if (!dialog) return;
    qsa('dialog[open]').forEach(openDialog => {
      if (openDialog !== dialog) openDialog.close();
    });
    if (!dialog.open) dialog.showModal();
  }

  function closeDialog(dialog) {
    if (dialog?.open) dialog.close();
  }

  function productCardTemplate(product, compact = false) {
    return `
      <article class="product-card" data-category="${product.category}" data-product-id="${product.id}">
        <div class="product-image"><img src="${product.image}" alt="${product.name}" loading="lazy"></div>
        <span class="product-badge">${product.badge}</span>
        <div class="product-info">
          <div class="product-title-row"><h3>${product.name}</h3><strong>${currency.format(product.price)}</strong></div>
          <p>${compact ? product.size : product.description}</p>
          <div class="product-actions">
            <button class="add-cart" type="button" data-add-product="${product.id}">Tambah</button>
            <button class="quick-view" type="button" data-view-product="${product.id}" aria-label="Lihat detail ${product.name}">＋</button>
          </div>
        </div>
      </article>`;
  }

  function renderProducts(filter = state.activeFilter) {
    state.activeFilter = filter;
    const carousel = qs('#menuCarousel');
    if (!carousel) return;
    const filtered = filter === 'all' ? products : products.filter(p => p.category === filter);
    carousel.innerHTML = filtered.map(p => productCardTemplate(p)).join('');
    carousel.scrollTo({ left: 0, behavior: 'smooth' });
  }

  function renderAllMenu(query = '') {
    const grid = qs('#allMenuGrid');
    if (!grid) return;
    const normalized = query.trim().toLowerCase();
    const filtered = products.filter(p => [p.name, p.category, p.description, p.size].join(' ').toLowerCase().includes(normalized));
    grid.innerHTML = filtered.length
      ? filtered.map(p => productCardTemplate(p, true)).join('')
      : '<p>Tidak ada menu yang cocok dengan pencarian.</p>';
  }

  function addToCart(productId, quantity = 1) {
    const existing = state.cart.find(item => item.id === productId);
    if (existing) existing.quantity += quantity;
    else state.cart.push({ id: productId, quantity });
    persistCart();
    showToast('Menu ditambahkan ke keranjang');
  }

  function persistCart() {
    writeStorage(STORAGE.cart, state.cart);
    renderCart();
  }

  function renderCart() {
    const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    qsa('.cart-count').forEach(el => el.textContent = count);
    const itemsContainer = qs('#cartItems');
    const empty = qs('#cartEmpty');
    const summary = qs('.cart-summary');
    if (!itemsContainer || !empty || !summary) return;

    const subtotal = state.cart.reduce((sum, item) => {
      const product = products.find(p => p.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);

    if (!state.cart.length) {
      itemsContainer.innerHTML = '';
      empty.hidden = false;
      summary.style.display = 'none';
    } else {
      empty.hidden = true;
      summary.style.display = 'block';
      itemsContainer.innerHTML = state.cart.map(item => {
        const product = products.find(p => p.id === item.id);
        if (!product) return '';
        return `<div class="cart-item">
          <img src="${product.image}" alt="${product.name}">
          <div><h4>${product.name}</h4><p>${currency.format(product.price)}</p><div class="quantity-control"><button type="button" data-qty="minus" data-id="${product.id}" aria-label="Kurangi jumlah">−</button><strong>${item.quantity}</strong><button type="button" data-qty="plus" data-id="${product.id}" aria-label="Tambah jumlah">＋</button></div></div>
          <button class="remove-item" type="button" data-remove="${product.id}" aria-label="Hapus ${product.name}">×</button>
        </div>`;
      }).join('');
    }
    const subtotalEl = qs('#cartSubtotal');
    if (subtotalEl) subtotalEl.textContent = currency.format(subtotal);
  }

  function openCart() {
    const drawer = qs('#cartDrawer');
    const overlay = qs('#pageOverlay');
    if (drawer) {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
    }
    if (overlay) overlay.classList.add('is-active');
    document.body.classList.add('no-scroll');
  }

  function closeCart() {
    const drawer = qs('#cartDrawer');
    const overlay = qs('#pageOverlay');
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    if (overlay) overlay.classList.remove('is-active');
    document.body.classList.remove('no-scroll');
  }

  function changeQuantity(id, delta) {
    const item = state.cart.find(entry => entry.id === id);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) state.cart = state.cart.filter(entry => entry.id !== id);
    persistCart();
  }

  function openProductDetail(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    let dialog = qs('#productDetailModal');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'productDetailModal';
      dialog.className = 'modal';
      document.body.append(dialog);
    }
    dialog.innerHTML = `<div class="modal-card"><button class="modal-close" type="button" data-close-dialog aria-label="Tutup">×</button><img src="${product.image}" alt="${product.name}" style="border-radius:20px;background:var(--pink-50);margin-bottom:18px"><p class="eyebrow">${product.badge}</p><h2>${product.name}</h2><p>${product.description}</p><p><strong>${product.size}</strong></p><h3 style="color:var(--pink-700);font-size:26px">${currency.format(product.price)}</h3><button class="button button--primary button--full" type="button" data-add-product="${product.id}" data-close-after-add>Tambah ke Keranjang</button></div>`;
    safeOpenDialog(dialog);
  }

  function initHeroSlider() {
    const slider = qs('[data-slider="hero"]');
    if (!slider) return;
    const slides = qsa('.hero-slide', slider);
    const dots = qs('.slider-dots', slider);
    if (!dots) return;
    dots.innerHTML = slides.map((_, index) => `<button type="button" role="tab" aria-label="Tampilkan slide ${index + 1}" data-hero-dot="${index}"></button>`).join('');

    const show = index => {
      state.heroIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === state.heroIndex));
      qsa('[data-hero-dot]', dots).forEach((dot, i) => dot.classList.toggle('is-active', i === state.heroIndex));
    };

    const restart = () => {
      clearInterval(state.heroTimer);
      state.heroTimer = setInterval(() => show(state.heroIndex + 1), 6500);
    };

    slider.addEventListener('click', event => {
      if (event.target.closest('[data-slide-prev]')) { show(state.heroIndex - 1); restart(); }
      if (event.target.closest('[data-slide-next]')) { show(state.heroIndex + 1); restart(); }
      const dot = event.target.closest('[data-hero-dot]');
      if (dot) { show(Number(dot.dataset.heroDot)); restart(); }
    });
    slider.addEventListener('mouseenter', () => clearInterval(state.heroTimer));
    slider.addEventListener('mouseleave', restart);
    show(0);
    restart();
  }

  function initReveal() {
    if (!('IntersectionObserver' in window)) {
      qsa('.reveal').forEach(el => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .14 });
    qsa('.reveal').forEach(el => observer.observe(el));
  }

  function getPromoBenefit(subtotal) {
    const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    if (!state.activePromo) return { discount: 0, label: '' };
    if (state.activePromo === 'BERRYWEEKEND') {
      const discount = count >= 2 ? Math.min(Math.round(subtotal * .10), 35000) : 0;
      return { discount, label: discount ? 'BERRYWEEKEND · diskon 10%' : 'BERRYWEEKEND · butuh minimal 2 item' };
    }
    if (state.activePromo === 'SWEET2X') return { discount: 0, label: 'SWEET2X · poin member 2×' };
    if (state.activePromo === 'BAKERY45PARTY') return { discount: 0, label: 'BAKERY45PARTY · topper custom gratis' };
    return { discount: 0, label: state.activePromo };
  }

  function populateCheckoutSummary() {
    const box = qs('#checkoutSummary');
    if (!box) return;
    const subtotal = state.cart.reduce((sum, item) => {
      const product = products.find(p => p.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
    const benefit = getPromoBenefit(subtotal);
    const total = subtotal - benefit.discount;
    box.innerHTML = `<h3>Ringkasan</h3>${state.cart.map(item => {
      const product = products.find(p => p.id === item.id);
      if (!product) return '';
      return `<div class="checkout-summary-item"><span>${product.name} × ${item.quantity}</span><strong>${currency.format(product.price * item.quantity)}</strong></div>`;
    }).join('')}
    ${benefit.label ? `<div class="checkout-summary-item"><span>${benefit.label}</span><strong>${benefit.discount ? '-' + currency.format(benefit.discount) : 'Aktif'}</strong></div>` : ''}
    <div class="checkout-total"><span>Total</span><span>${currency.format(total)}</span></div><small>Ongkir dikonfirmasi setelah pesanan dibuat.</small>`;
  }

  function makeOrder(formData) {
    const orderId = `B45-${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const subtotal = state.cart.reduce((sum, item) => {
      const product = products.find(p => p.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
    const benefit = getPromoBenefit(subtotal);
    const total = subtotal - benefit.discount;
    const items = state.cart.map(item => {
      const product = products.find(p => p.id === item.id);
      return { name: product ? product.name : item.id, quantity: item.quantity, total: product ? product.price * item.quantity : 0 };
    });
    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customer: Object.fromEntries(formData.entries()),
      items,
      subtotal,
      discount: benefit.discount,
      promo: state.activePromo,
      total,
      status: 'Menunggu konfirmasi'
    };
    const orders = readStorage(STORAGE.orders, []);
    orders.unshift(order);
    writeStorage(STORAGE.orders, orders);

    const member = readStorage(STORAGE.member, null);
    if (member) {
      const multiplier = state.activePromo === 'SWEET2X' ? 2 : 1;
      member.points = (member.points || 0) + Math.floor(total / 10000) * multiplier;
      writeStorage(STORAGE.member, member);
    }

    state.latestOrderText = [
      `Pesanan ${order.id}`,
      `Nama: ${order.customer.name}`,
      `WhatsApp: ${order.customer.phone}`,
      `Metode: ${order.customer.delivery === 'delivery' ? 'Delivery' : 'Pickup di toko'}`,
      order.customer.address ? `Alamat: ${order.customer.address}` : '',
      '',
      ...items.map(item => `${item.name} x${item.quantity} — ${currency.format(item.total)}`),
      '',
      `Subtotal: ${currency.format(subtotal)}`,
      benefit.discount ? `Diskon ${state.activePromo}: -${currency.format(benefit.discount)}` : '',
      `Total: ${currency.format(total)}`,
      order.customer.note ? `Catatan: ${order.customer.note}` : ''
    ].filter(Boolean).join('\n');

    state.cart = [];
    state.activePromo = null;
    writeStorage(STORAGE.promo, null);
    persistCart();
    closeCart();
    return order;
  }

  function saveSubmission(type, data) {
    const submissions = readStorage(STORAGE.submissions, []);
    submissions.unshift({ type, data, createdAt: new Date().toISOString() });
    writeStorage(STORAGE.submissions, submissions);
  }

  function bindGlobalClicks() {
    document.addEventListener('click', event => {
      const openModalButton = event.target.closest('[data-open-modal]');
      if (openModalButton) {
        const dialog = qs(`#${openModalButton.dataset.openModal}`);
        safeOpenDialog(dialog);
      }

      if (event.target.closest('[data-close-dialog]')) {
        closeDialog(event.target.closest('dialog'));
      }

      if (event.target.closest('[data-open-cart]')) openCart();
      if (event.target.closest('[data-close-cart]') || event.target === qs('#pageOverlay')) closeCart();

      const addButton = event.target.closest('[data-add-product]');
      if (addButton) {
        addToCart(addButton.dataset.addProduct);
        if (addButton.hasAttribute('data-close-after-add')) closeDialog(addButton.closest('dialog'));
      }

      const viewButton = event.target.closest('[data-view-product]');
      if (viewButton) openProductDetail(viewButton.dataset.viewProduct);

      const qtyButton = event.target.closest('[data-qty]');
      if (qtyButton) changeQuantity(qtyButton.dataset.id, qtyButton.dataset.qty === 'plus' ? 1 : -1);

      const removeButton = event.target.closest('[data-remove]');
      if (removeButton) {
        state.cart = state.cart.filter(item => item.id !== removeButton.dataset.remove);
        persistCart();
      }

      const promoButton = event.target.closest('.promo-detail');
      if (promoButton) {
        const [title, description, code] = promoButton.dataset.promo.split('|');
        const titleEl = qs('#promoModalTitle');
        const descEl = qs('#promoModalDescription');
        const codeEl = qs('#promoCode');
        const btnEl = qs('#applyPromoButton');
        if (titleEl) titleEl.textContent = title;
        if (descEl) descEl.textContent = description;
        if (codeEl) codeEl.textContent = code;
        if (btnEl) btnEl.dataset.code = code;
        safeOpenDialog(qs('#promoModal'));
      }

      const articleButton = event.target.closest('.article-trigger');
      if (articleButton && articles[articleButton.dataset.article]) {
        const article = articles[articleButton.dataset.article];
        const eyeEl = qs('#articleEyebrow');
        const titleEl = qs('#articleTitle');
        const contentEl = qs('#articleContent');
        if (eyeEl) eyeEl.textContent = article.eyebrow;
        if (titleEl) titleEl.textContent = article.title;
        if (contentEl) contentEl.innerHTML = article.content;
        safeOpenDialog(qs('#articleModal'));
      }

      const jobButton = event.target.closest('[data-job]');
      if (jobButton) {
        const position = jobButton.dataset.job;
        const posEl = qs('#jobPosition');
        const titleEl = qs('#jobTitle');
        if (posEl) posEl.value = position;
        if (titleEl) titleEl.textContent = `Lamar sebagai ${position}`;
        safeOpenDialog(qs('#jobApplyModal'));
      }

      const rewardTrigger = event.target.closest('.rewards-trigger');
      if (rewardTrigger) {
        const member = readStorage(STORAGE.member, null);
        if (member) {
          const msgEl = qs('#rewardsMessage');
          if (msgEl) msgEl.textContent = `Hai ${member.name}, kamu punya ${member.points || 0} Sweet Points.`;
          const nEl = qs('#rewardsForm [name="name"]');
          const eEl = qs('#rewardsForm [name="email"]');
          const pEl = qs('#rewardsForm [name="phone"]');
          if (nEl) nEl.value = member.name || '';
          if (eEl) eEl.value = member.email || '';
          if (pEl) pEl.value = member.phone || '';
        }
        safeOpenDialog(qs('#rewardsModal'));
      }

      const filterTarget = event.target.closest('[data-filter-target]');
      if (filterTarget) {
        const filter = filterTarget.dataset.filterTarget;
        if (filter === 'custom') safeOpenDialog(qs('#customCakeModal'));
        else {
          renderProducts(filter);
          qsa('[data-filter]').forEach(chip => chip.classList.toggle('is-active', chip.dataset.filter === filter));
          const menuFav = qs('#menu-favorit');
          if (menuFav) menuFav.scrollIntoView({ behavior: 'smooth' });
        }
        qs('.nav-dropdown')?.classList.remove('is-open');
      }
    });
  }

  function bindNavigation() {
    const toggle = qs('.mobile-menu-toggle');
    const nav = qs('#primary-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
      qsa('#primary-nav a').forEach(link => link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }));
    }
    const dropdown = qs('.nav-dropdown');
    const dropdownToggle = qs('.nav-dropdown-toggle');
    if (dropdown && dropdownToggle) {
      dropdownToggle.addEventListener('click', () => {
        const isOpen = dropdown.classList.toggle('is-open');
        dropdownToggle.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('click', event => {
        if (!event.target.closest('.nav-dropdown')) {
          dropdown.classList.remove('is-open');
          dropdownToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  function bindFiltersAndCarousels() {
    qsa('[data-filter]').forEach(chip => chip.addEventListener('click', () => {
      qsa('[data-filter]').forEach(item => item.classList.remove('is-active'));
      chip.classList.add('is-active');
      renderProducts(chip.dataset.filter);
    }));
    const prevBtn = qs('[data-product-prev]');
    const nextBtn = qs('[data-product-next]');
    const menuCar = qs('#menuCarousel');
    if (prevBtn && menuCar) prevBtn.addEventListener('click', () => menuCar.scrollBy({ left: -360, behavior: 'smooth' }));
    if (nextBtn && menuCar) nextBtn.addEventListener('click', () => menuCar.scrollBy({ left: 360, behavior: 'smooth' }));
    const searchEl = qs('#menuSearch');
    if (searchEl) searchEl.addEventListener('input', event => renderAllMenu(event.target.value));
  }

  function bindForms() {
    const rForm = qs('#rewardsForm');
    if (rForm) {
      rForm.addEventListener('submit', event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget).entries());
        const existing = readStorage(STORAGE.member, null);
        writeStorage(STORAGE.member, { ...data, points: existing?.points || 25 });
        const msgEl = qs('#rewardsMessage');
        if (msgEl) msgEl.textContent = 'Akun aktif. Bonus 25 Sweet Points sudah masuk.';
        showToast('Selamat datang di 45° Club');
      });
    }

    const cForm = qs('#customCakeForm');
    if (cForm) {
      cForm.addEventListener('submit', event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget).entries());
        saveSubmission('custom-cake', data);
        const msgEl = qs('#customCakeMessage');
        if (msgEl) msgEl.textContent = 'Brief tersimpan. Tim 45° Bakery akan menghubungi melalui WhatsApp.';
        showToast('Brief custom cake berhasil dikirim');
        event.currentTarget.reset();
      });
    }

    const jForm = qs('#jobForm');
    if (jForm) {
      jForm.addEventListener('submit', event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget).entries());
        saveSubmission('career', data);
        const msgEl = qs('#jobMessage');
        if (msgEl) msgEl.textContent = 'Lamaran tersimpan. Terima kasih sudah tertarik bergabung.';
        showToast('Lamaran berhasil dikirim');
        event.currentTarget.reset();
      });
    }

    const ctForm = qs('#contactForm');
    if (ctForm) {
      ctForm.addEventListener('submit', event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget).entries());
        saveSubmission('contact', data);
        const msgEl = qs('#contactMessage');
        if (msgEl) msgEl.textContent = 'Pesan tersimpan. Tim 45° Bakery akan membalas secepatnya.';
        showToast('Pesan berhasil dikirim');
        event.currentTarget.reset();
      });
    }

    const nForm = qs('#newsletterForm');
    if (nForm) {
      nForm.addEventListener('submit', event => {
        event.preventDefault();
        const emailEl = qs('#newsletterEmail');
        const email = emailEl ? emailEl.value.trim() : '';
        const list = readStorage(STORAGE.newsletter, []);
        if (email && !list.includes(email)) list.push(email);
        writeStorage(STORAGE.newsletter, list);
        const msgEl = qs('#newsletterMessage');
        if (msgEl) msgEl.textContent = 'Berhasil daftar. Promo manis siap mampir.';
        event.currentTarget.reset();
      });
    }

    const applyPromoBtn = qs('#applyPromoButton');
    if (applyPromoBtn) {
      applyPromoBtn.addEventListener('click', () => {
        state.activePromo = applyPromoBtn.dataset.code;
        writeStorage(STORAGE.promo, state.activePromo);
        showToast(`Voucher ${state.activePromo} diaktifkan`);
        closeDialog(qs('#promoModal'));
      });
    }

    const startCheckoutBtn = qs('#checkoutButton');
    if (startCheckoutBtn) {
      startCheckoutBtn.addEventListener('click', () => {
        if (!state.cart.length) {
          showToast('Keranjang kamu masih kosong.');
          return;
        }
        populateCheckoutSummary();
        safeOpenDialog(qs('#checkoutModal'));
      });
    }

    const checkoutForm = qs('#checkoutForm');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const order = makeOrder(data);
        closeDialog(qs('#checkoutModal'));
        const numEl = qs('#orderNumberText');
        const detEl = qs('#orderDetailsText');
        if (numEl) numEl.textContent = `Nomor Pesanan: ${order.id}`;
        if (detEl) detEl.textContent = state.latestOrderText;
        safeOpenDialog(qs('#successModal'));
        event.currentTarget.reset();
      });
    }

    const copyOrderBtn = qs('#copyOrderButton');
    if (copyOrderBtn) {
      copyOrderBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(state.latestOrderText);
          showToast('Rincian pesanan berhasil disalin.');
        } catch {
          showToast('Gagal menyalin rincian pesanan.');
        }
      });
    }

    const sendWA = qs('#sendWhatsappButton');
    if (sendWA) {
      sendWA.addEventListener('click', () => {
        const text = encodeURIComponent(state.latestOrderText);
        window.open(`https://wa.me/6281234567890?text=${text}`, '_blank');
      });
    }
  }

  function initPWA() {
    const button = qs('#installPWA');
    const status = qs('#installStatus');
    if (!button || !status) return;
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      state.deferredInstallPrompt = event;
      status.textContent = 'Perangkat kamu mendukung instalasi 45° Bakery App.';
    });
    button.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        status.textContent = choice.outcome === 'accepted' ? '45° Bakery App sedang dipasang.' : 'Instalasi dibatalkan.';
        state.deferredInstallPrompt = null;
      } else {
        status.textContent = 'Gunakan menu browser “Add to Home Screen” atau “Install app”.';
      }
    });
    window.addEventListener('appinstalled', () => status.textContent = '45° Bakery App berhasil dipasang.');
  }

  function initDialogBehavior() {
    qsa('dialog').forEach(dialog => {
      dialog.addEventListener('click', event => {
        const rect = dialog.getBoundingClientRect();
        const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
        if (!inside) dialog.close();
      });
    });
  }

  function init() {
    renderProducts();
    renderAllMenu();
    renderCart();
    initHeroSlider();
    initReveal();
    bindGlobalClicks();
    bindNavigation();
    bindFiltersAndCarousels();
    bindForms();
    initPWA();
    initDialogBehavior();

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeCart();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
