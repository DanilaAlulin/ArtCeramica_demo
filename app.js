const { STORAGE_KEYS, getProducts, readStore, writeStore } = window.ArtCeramicaData;

let products = getProducts();
let cart = readStore(STORAGE_KEYS.cart, []);

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const els = {
  productGrid: $("#productGrid"),
  resultSummary: $("#resultSummary"),
  searchInput: $("#searchInput"),
  categoryFilter: $("#categoryFilter"),
  surfaceFilter: $("#surfaceFilter"),
  colorFilter: $("#colorFilter"),
  priceRange: $("#priceRange"),
  priceOutput: $("#priceOutput"),
  stockOnly: $("#stockOnly"),
  sortSelect: $("#sortSelect"),
  resetFilters: $("#resetFilters"),
  cartOpen: $("#cartOpen"),
  cartCount: $("#cartCount"),
  cartDialog: $("#cartDialog"),
  cartItems: $("#cartItems"),
  cartTotal: $("#cartTotal"),
  orderForm: $("#orderForm"),
  orderMessage: $("#orderMessage"),
  productDialog: $("#productDialog"),
  productDetails: $("#productDetails"),
  scrollPopular: $("#scrollPopular"),
};

function money(value) {
  return new Intl.NumberFormat("ru-RU").format(value) + " руб.";
}

function uniqueValues(field) {
  return [...new Set(products.map((product) => product[field]).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "ru"),
  );
}

function fillSelect(select, values, firstLabel) {
  const current = select.value;
  select.innerHTML = `<option value="">${firstLabel}</option>`;
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
  select.value = values.includes(current) ? current : "";
}

function refreshFilterOptions() {
  fillSelect(els.categoryFilter, uniqueValues("category"), "Все категории");
  fillSelect(els.surfaceFilter, uniqueValues("surface"), "Любая поверхность");
  fillSelect(els.colorFilter, uniqueValues("color"), "Любой цвет");
}

function getFilteredProducts() {
  const query = els.searchInput.value.trim().toLowerCase();
  const category = els.categoryFilter.value;
  const surface = els.surfaceFilter.value;
  const color = els.colorFilter.value;
  const maxPrice = Number(els.priceRange.value);
  const stockOnly = els.stockOnly.checked;

  const filtered = products.filter((product) => {
    const haystack = `${product.name} ${product.collection} ${product.sku} ${product.category}`.toLowerCase();
    return (
      (!query || haystack.includes(query)) &&
      (!category || product.category === category) &&
      (!surface || product.surface === surface) &&
      (!color || product.color === color) &&
      product.price <= maxPrice &&
      (!stockOnly || product.inStock)
    );
  });

  const sort = els.sortSelect.value;
  return filtered.sort((a, b) => {
    if (sort === "priceAsc") return a.price - b.price;
    if (sort === "priceDesc") return b.price - a.price;
    if (sort === "name") return a.name.localeCompare(b.name, "ru");
    return b.popular - a.popular;
  });
}

function renderProducts() {
  products = getProducts();
  const list = getFilteredProducts();
  els.productGrid.innerHTML = "";
  els.resultSummary.textContent = `Найдено товаров: ${list.length}`;
  els.priceOutput.textContent = `до ${new Intl.NumberFormat("ru-RU").format(Number(els.priceRange.value))}`;

  if (!list.length) {
    els.productGrid.innerHTML = '<div class="empty-state">По выбранным параметрам товаров нет. Попробуйте изменить фильтры.</div>';
    return;
  }

  const template = $("#productCardTemplate");
  list.forEach((product) => {
    const node = template.content.cloneNode(true);
    const card = $(".product-card", node);
    const imageButton = $(".image-button", node);
    const img = $("img", node);
    const meta = $(".product-meta", node);
    const title = $("h3", node);
    const description = $(".product-description", node);
    const price = $("strong", node);
    const add = $(".small-btn", node);

    img.src = product.image;
    img.alt = `${product.name}, ${product.collection}`;
    meta.textContent = `${product.category} / ${product.format} / ${product.surface}`;
    title.textContent = product.name;
    description.textContent = product.description;
    price.textContent = `${money(product.price)}/м²`;
    add.textContent = product.inStock ? "В корзину" : "Под заказ";
    add.disabled = !product.inStock;
    card.dataset.productId = product.id;

    imageButton.addEventListener("click", () => openProduct(product.id));
    title.addEventListener("click", () => openProduct(product.id));
    add.addEventListener("click", () => addToCart(product.id, 1));
    els.productGrid.append(node);
  });
}

function openProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  els.productDetails.innerHTML = `
    <div class="product-detail-grid">
      <img src="${product.image}" alt="${product.name}">
      <div class="detail-panel">
        <p class="eyebrow">${product.category} / ${product.collection}</p>
        <h2>${product.name}</h2>
        <p>${product.description}</p>
        <dl class="spec-list">
          <div><dt>Артикул</dt><dd>${product.sku}</dd></div>
          <div><dt>Формат</dt><dd>${product.format}</dd></div>
          <div><dt>Поверхность</dt><dd>${product.surface}</dd></div>
          <div><dt>Цвет</dt><dd>${product.color}</dd></div>
          <div><dt>Наличие</dt><dd>${product.inStock ? "В наличии" : "Под заказ"}</dd></div>
        </dl>
        <div class="quantity-row">
          <label>Количество, м²<input id="detailQty" type="number" min="1" value="1"></label>
          <strong>${money(product.price)}/м²</strong>
        </div>
        <button class="primary-btn" id="detailAdd" type="button" ${product.inStock ? "" : "disabled"}>${product.inStock ? "Добавить в корзину" : "Недоступно"}</button>
      </div>
    </div>
  `;
  $("#detailAdd").addEventListener("click", () => {
    const qty = Math.max(1, Number($("#detailQty").value || 1));
    addToCart(product.id, qty);
    els.productDialog.close();
  });
  showDialog(els.productDialog);
}

function addToCart(id, quantity) {
  const product = products.find((item) => item.id === id);
  if (!product || !product.inStock) return;
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ id, quantity });
  }
  writeStore(STORAGE_KEYS.cart, cart);
  renderCart();
}

function updateCartQuantity(id, quantity) {
  const item = cart.find((line) => line.id === id);
  if (!item) return;
  item.quantity = Math.max(1, Number(quantity || 1));
  writeStore(STORAGE_KEYS.cart, cart);
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter((line) => line.id !== id);
  writeStore(STORAGE_KEYS.cart, cart);
  renderCart();
}

function cartLines() {
  return cart
    .map((line) => {
      const product = products.find((item) => item.id === line.id);
      return product ? { ...line, product, subtotal: product.price * line.quantity } : null;
    })
    .filter(Boolean);
}

function renderCart() {
  products = getProducts();
  const lines = cartLines();
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  els.cartCount.textContent = count;
  els.cartTotal.textContent = money(total);
  els.cartItems.innerHTML = "";

  if (!lines.length) {
    els.cartItems.innerHTML = '<div class="empty-state">Корзина пуста. Добавьте товары из каталога.</div>';
    return;
  }

  lines.forEach((line) => {
    const row = document.createElement("div");
    row.className = "cart-line";
    row.innerHTML = `
      <img src="${line.product.image}" alt="${line.product.name}">
      <div>
        <h3>${line.product.name}</h3>
        <p>${line.product.collection} / ${money(line.product.price)}/м²</p>
      </div>
      <div class="cart-controls">
        <input type="number" min="1" value="${line.quantity}" aria-label="Количество ${line.product.name}">
        <strong>${money(line.subtotal)}</strong>
        <button class="icon-btn" type="button" aria-label="Удалить">x</button>
      </div>
    `;
    $("input", row).addEventListener("change", (event) => updateCartQuantity(line.id, event.target.value));
    $("button", row).addEventListener("click", () => removeFromCart(line.id));
    els.cartItems.append(row);
  });
}

function handleOrder(event) {
  event.preventDefault();
  const lines = cartLines();
  if (!lines.length) {
    els.orderMessage.textContent = "Добавьте товары в корзину перед оформлением.";
    return;
  }
  const formData = new FormData(event.currentTarget);
  const orders = readStore(STORAGE_KEYS.orders, []);
  const order = {
    id: `ORD-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toLocaleString("ru-RU"),
    status: "Новый",
    customer: Object.fromEntries(formData.entries()),
    items: lines.map((line) => ({
      id: line.id,
      name: line.product.name,
      quantity: line.quantity,
      price: line.product.price,
      subtotal: line.subtotal,
    })),
    total: lines.reduce((sum, line) => sum + line.subtotal, 0),
  };
  orders.unshift(order);
  cart = [];
  writeStore(STORAGE_KEYS.orders, orders);
  writeStore(STORAGE_KEYS.cart, cart);
  renderCart();
  event.currentTarget.reset();
  els.orderMessage.textContent = `Заявка ${order.id} создана. Менеджер свяжется с вами.`;
}

function showDialog(dialog) {
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}

function setupDialogs() {
  $$(".close-dialog").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  [els.productDialog, els.cartDialog].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
}

function setupEvents() {
  [els.searchInput, els.categoryFilter, els.surfaceFilter, els.colorFilter, els.priceRange, els.stockOnly, els.sortSelect].forEach(
    (control) => control.addEventListener("input", renderProducts),
  );
  els.resetFilters.addEventListener("click", () => {
    els.searchInput.value = "";
    els.categoryFilter.value = "";
    els.surfaceFilter.value = "";
    els.colorFilter.value = "";
    els.priceRange.value = "8000";
    els.stockOnly.checked = false;
    renderProducts();
  });
  els.cartOpen.addEventListener("click", () => showDialog(els.cartDialog));
  els.orderForm.addEventListener("submit", handleOrder);
  els.scrollPopular.addEventListener("click", () => $("#collections").scrollIntoView({ behavior: "smooth" }));
}

setupDialogs();
setupEvents();
refreshFilterOptions();
renderProducts();
renderCart();
