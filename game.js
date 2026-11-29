(() => {
  'use strict';

  const phone = '+79617096565';
  const storageKey = 'mariinsk-drova-products-v1';
  const passwordKey = 'mariinsk-drova-admin-password-v1';
  const defaults = [
    { id: 'kamaz-bereza', name: 'КамАЗ берёзовых дров', tag: 'БЕРЁЗА · БОЛЬШОЙ ОБЪЁМ', description: 'Берёзовые дрова с доставкой по Мариинску. Удобно запастись на сезон.', price: 19000, image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=82' },
    { id: 'gazel-bereza', name: 'Газель берёзовых дров', tag: 'БЕРЁЗА · ПО ГОРОДУ', description: 'Компактная доставка берёзовых дров для дома, дачи или бани.', price: 8000, image: 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?auto=format&fit=crop&w=900&q=82' },
    { id: 'gazel-hvoya', name: 'Хвойные дрова', tag: 'ХВОЙНЫЕ · ПО ГОРОДУ', description: 'Хвойные дрова с доставкой. Позвоните, чтобы уточнить удобный объём.', price: 6000, image: 'assets/drova-hvoya-1.jpg', images: ['assets/drova-hvoya-1.jpg', 'assets/drova-hvoya-2.jpg', 'assets/drova-hvoya-3.jpg'] }
  ];

  const grid = document.querySelector('#product-grid');
  const dialog = document.querySelector('#admin-dialog');
  const authDialog = document.querySelector('#auth-dialog');
  const authForm = document.querySelector('#auth-form');
  const authTitle = document.querySelector('#auth-title');
  const authHint = document.querySelector('#auth-hint');
  const authError = document.querySelector('#auth-error');
  const currentPassword = document.querySelector('#current-password');
  const newPassword = document.querySelector('#new-password');
  const confirmPassword = document.querySelector('#confirm-password');
  const adminProducts = document.querySelector('#admin-products');
  const status = document.querySelector('#save-status');
  let products = loadProducts();
  let draft = [];
  let authMode = 'login';

  function loadProducts() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved)) return saved.map((item) => {
        if (item.id !== 'gazel-hvoya' || item.images?.length) return item;
        const coniferProduct = defaults.find((product) => product.id === 'gazel-hvoya');
        return { ...item, image: coniferProduct.image, images: coniferProduct.images };
      });
    } catch (_) {}
    return defaults.map((item) => ({ ...item }));
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function passwordRecord() {
    try { return JSON.parse(localStorage.getItem(passwordKey)); } catch (_) { return null; }
  }

  async function passwordDigest(salt, password) {
    const bytes = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function savePassword(password) {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const hash = await passwordDigest(salt, password);
    localStorage.setItem(passwordKey, JSON.stringify({ salt, hash }));
  }

  async function matchesPassword(password) {
    const record = passwordRecord();
    if (!record?.salt || !record?.hash) return false;
    return (await passwordDigest(record.salt, password)) === record.hash;
  }

  function showAuth(mode) {
    authMode = mode;
    const configured = Boolean(passwordRecord());
    authMode = mode === 'setup' && configured ? 'login' : mode;
    const isSetup = authMode === 'setup';
    const isChange = authMode === 'change';
    document.querySelector('#current-password-wrap').hidden = isSetup;
    document.querySelector('#new-password-wrap').hidden = !isSetup && !isChange;
    document.querySelector('#confirm-password-wrap').hidden = !isSetup && !isChange;
    authTitle.textContent = isSetup ? 'Задайте пароль' : isChange ? 'Изменение пароля' : 'Вход в управление';
    authHint.textContent = isSetup
      ? 'Придумайте пароль длиной не менее 8 символов. Не забудьте его.'
      : isChange ? 'Подтвердите текущий пароль и задайте новый.' : 'Введите пароль владельца, чтобы редактировать каталог.';
    document.querySelector('#auth-submit').textContent = isSetup ? 'Создать пароль' : isChange ? 'Сменить пароль' : 'Войти';
    authError.textContent = '';
    authForm.reset();
    authDialog.showModal();
    (isSetup ? newPassword : currentPassword).focus();
  }

  async function openAdmin() {
    draft = products.map((product) => ({ ...product, images: product.images ? [...product.images] : undefined }));
    renderAdmin();
    status.textContent = '';
    dialog.showModal();
  }

  function renderCatalog() {
    grid.innerHTML = products.map((product) => {
      const images = product.images?.length ? product.images : [product.image];
      return `
      <article class="product-card">
        <div class="product-photo">
          <img src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)} — фото 1" loading="lazy" />
          ${images.length > 1 ? `<button class="gallery-arrow gallery-prev" type="button" data-gallery="-1" aria-label="Предыдущее фото">‹</button><span class="gallery-count">1 / ${images.length}</span><button class="gallery-arrow gallery-next" type="button" data-gallery="1" aria-label="Следующее фото">›</button>` : ''}
          <span class="product-tag">${escapeHtml(product.tag || 'ДРОВА С ДОСТАВКОЙ')}</span>
        </div>
        <div class="product-body">
          <h3>${escapeHtml(product.name)}</h3>
          <p class="product-description">${escapeHtml(product.description || '')}</p>
          <div class="product-bottom">
            <div class="price">${Number(product.price || 0).toLocaleString('ru-RU')} ₽<small>доставка по Мариинску</small></div>
            <a class="order-link" href="tel:${phone}" aria-label="Заказать: ${escapeHtml(product.name)}">Позвонить ↗</a>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gallery]');
    if (!button) return;
    const card = button.closest('.product-card');
    const product = products[Array.from(grid.children).indexOf(card)];
    const images = product?.images?.length ? product.images : [product?.image];
    if (!product || images.length < 2) return;
    const image = card.querySelector('.product-photo img');
    const count = card.querySelector('.gallery-count');
    let index = Number(card.dataset.imageIndex || 0);
    index = (index + Number(button.dataset.gallery) + images.length) % images.length;
    card.dataset.imageIndex = String(index);
    image.src = images[index];
    image.alt = `${product.name} — фото ${index + 1}`;
    count.textContent = `${index + 1} / ${images.length}`;
  });

  function renderAdmin() {
    adminProducts.innerHTML = draft.map((product, index) => `
      <section class="admin-item" data-index="${index}">
        <h3>Позиция ${index + 1}</h3>
        <label>Название<input data-field="name" value="${escapeHtml(product.name)}" maxlength="80" /></label>
        <label>Цена, руб.<input data-field="price" type="number" min="0" step="100" value="${Number(product.price) || 0}" /></label>
        <label>Короткая плашка<input data-field="tag" value="${escapeHtml(product.tag || '')}" maxlength="48" /></label>
        <label>Описание<input data-field="description" value="${escapeHtml(product.description || '')}" maxlength="150" /></label>
        <label>Ссылка на фото<input data-field="image" value="${escapeHtml(product.image?.startsWith('data:') ? 'Загруженное фото' : product.image || '')}" placeholder="https://..." /></label>
        <label class="file-field">Или загрузить фотографию<input data-image-file type="file" accept="image/*" /></label>
        <button class="remove-product" type="button" data-remove="${index}">Удалить позицию</button>
      </section>`).join('');
  }

  function readDraftFields() {
    adminProducts.querySelectorAll('.admin-item').forEach((card) => {
      const product = draft[Number(card.dataset.index)];
      if (!product) return;
      card.querySelectorAll('[data-field]').forEach((input) => {
        const field = input.dataset.field;
        if (field === 'image' && input.value.trim() === 'Загруженное фото' && product.image?.startsWith('data:')) return;
        product[field] = field === 'price' ? Math.max(0, Number(input.value) || 0) : input.value.trim();
        if (field === 'image' && product.images?.length) product.images[0] = product.image;
      });
    });
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const image = new Image();
        image.onerror = reject;
        image.onload = () => {
          const scale = Math.min(1, 1200 / image.width, 800 / image.height);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', .78));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  document.querySelector('#admin-open').addEventListener('click', () => {
    showAuth(passwordRecord() ? 'login' : 'setup');
  });

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const oldValue = currentPassword.value;
    const nextValue = newPassword.value;
    if (authMode !== 'setup' && !(await matchesPassword(oldValue))) {
      authError.textContent = 'Пароль неверный.';
      currentPassword.select();
      return;
    }
    if (authMode === 'setup' || authMode === 'change') {
      if (nextValue.length < 8) {
        authError.textContent = 'Новый пароль должен содержать не менее 8 символов.';
        newPassword.focus();
        return;
      }
      if (nextValue !== confirmPassword.value) {
        authError.textContent = 'Пароли не совпадают.';
        confirmPassword.select();
        return;
      }
      try {
        await savePassword(nextValue);
      } catch (_) {
        authError.textContent = 'Не удалось сохранить пароль в этом браузере.';
        return;
      }
    }
    authDialog.close();
    if (authMode === 'change') {
      status.textContent = 'Пароль изменён.';
      if (!dialog.open) await openAdmin();
    } else {
      await openAdmin();
    }
  });

  document.querySelector('#change-password').addEventListener('click', () => showAuth('change'));
  document.querySelector('#auth-cancel').addEventListener('click', () => authDialog.close());
  document.querySelector('.auth-dialog .dialog-close-row .icon-button').addEventListener('click', () => authDialog.close());

  adminProducts.addEventListener('input', (event) => {
    const card = event.target.closest('.admin-item');
    if (!card) return;
    const product = draft[Number(card.dataset.index)];
    if (!product || !event.target.dataset.field) return;
    const field = event.target.dataset.field;
    product[field] = field === 'price' ? Math.max(0, Number(event.target.value) || 0) : event.target.value;
    if (field === 'image' && product.images?.length) product.images[0] = product.image;
  });

  adminProducts.addEventListener('change', async (event) => {
    if (!event.target.matches('[data-image-file]') || !event.target.files[0]) return;
    const card = event.target.closest('.admin-item');
    const product = draft[Number(card.dataset.index)];
    try {
      product.image = await compressImage(event.target.files[0]);
      if (product.images?.length) product.images[0] = product.image;
      card.querySelector('[data-field="image"]').value = 'Загруженное фото';
      card.querySelector('[data-field="image"]').dataset.uploaded = 'true';
      card.querySelector('[data-field="image"]')._uploadedData = product.image;
      status.textContent = 'Фото добавлено. Нажмите «Сохранить изменения».';
    } catch (_) {
      status.textContent = 'Не удалось загрузить это изображение. Попробуйте другой файл.';
    }
  });

  adminProducts.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    readDraftFields();
    draft.splice(Number(button.dataset.remove), 1);
    renderAdmin();
  });

  document.querySelector('#add-product').addEventListener('click', () => {
    readDraftFields();
    draft.push({ id: `custom-${Date.now()}`, name: 'Новые дрова', tag: 'ДРОВА С ДОСТАВКОЙ', description: 'Добавьте описание товара.', price: 0, image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=82' });
    renderAdmin();
    adminProducts.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  document.querySelector('#save-products').addEventListener('click', () => {
    readDraftFields();
    adminProducts.querySelectorAll('.admin-item').forEach((card, index) => {
      const uploaded = card.querySelector('[data-field="image"]')?._uploadedData;
      if (uploaded) draft[index].image = uploaded;
    });
    products = draft.filter((product) => product.name.trim());
    try {
      localStorage.setItem(storageKey, JSON.stringify(products));
      renderCatalog();
      status.textContent = 'Изменения сохранены в этом браузере.';
    } catch (_) {
      status.textContent = 'Не удалось сохранить. Фото может быть слишком большим; попробуйте файл поменьше.';
    }
  });

  document.querySelector('#reset-products').addEventListener('click', () => {
    products = defaults.map((item) => ({ ...item }));
    draft = products.map((item) => ({ ...item, images: item.images ? [...item.images] : undefined }));
    localStorage.removeItem(storageKey);
    renderCatalog();
    renderAdmin();
    status.textContent = 'Исходный каталог восстановлен.';
  });

  document.querySelector('.dialog-close-row .icon-button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

  renderCatalog();
})();
