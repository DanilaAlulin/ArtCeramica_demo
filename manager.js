const { STORAGE_KEYS, getProducts, resetProducts, readStore, writeStore } = window.ArtCeramicaData;

let products = getProducts();
let orders = readStore(STORAGE_KEYS.orders, []);
let activeTab = "products";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const els = {
  adminProducts: $("#adminProducts"),
  adminOrders: $("#adminOrders"),
  adminProductList: $("#adminProductList"),
  adminOrderList: $("#adminOrderList"),
  productForm: $("#productForm"),
  clearProductForm: $("#clearProductForm"),
  seedReset: $("#seedReset"),
  managerSearch: $("#managerSearch"),
  managerProductSummary: $("#managerProductSummary"),
  managerOrderSummary: $("#managerOrderSummary"),
};

function money(value) {
  return new Intl.NumberFormat("ru-RU").format(value) + " руб.";
}

function resetProductForm() {
  els.productForm.reset();
  els.productForm.elements.id.value = "";
  els.productForm.elements.inStock.checked = true;
}

function filteredProducts() {
  const query = els.managerSearch.value.trim().toLowerCase();
  if (!query) return products;
  return products.filter((product) =>
    `${product.name} ${product.sku} ${product.collection} ${product.category}`.toLowerCase().includes(query),
  );
}

function renderProducts() {
  products = getProducts();
  const list = filteredProducts();
  els.managerProductSummary.textContent = `${products.length} товаров в каталоге`;
  els.adminProductList.innerHTML = "";

  list.forEach((product) => {
    const row = document.createElement("article");
    row.className = "admin-row manager-product-row";
    row.innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <div>
        <h3>${product.name}</h3>
        <p>${product.sku} / ${product.category} / ${product.collection} / ${money(product.price)}/м² / ${product.inStock ? "в наличии" : "под заказ"}</p>
      </div>
      <div class="admin-actions">
        <button type="button" data-edit="${product.id}">Редактировать</button>
        <button class="danger" type="button" data-delete="${product.id}">Удалить</button>
      </div>
    `;
    $("[data-edit]", row).addEventListener("click", () => editProduct(product.id));
    $("[data-delete]", row).addEventListener("click", () => deleteProduct(product.id));
    els.adminProductList.append(row);
  });

  if (!list.length) {
    els.adminProductList.innerHTML = '<div class="empty-state">Поиск не дал результатов.</div>';
  }
}

function renderOrders() {
  orders = readStore(STORAGE_KEYS.orders, []);
  els.managerOrderSummary.textContent = `${orders.length} заявок`;
  els.adminOrderList.innerHTML = "";

  if (!orders.length) {
    els.adminOrderList.innerHTML = '<div class="empty-state">Поступивших заявок пока нет.</div>';
    return;
  }

  orders.forEach((order) => {
    const row = document.createElement("article");
    row.className = "admin-row";
    const names = order.items.map((item) => `${item.name} (${item.quantity} м²)`).join(", ");
    row.innerHTML = `
      <div>
        <h3>${order.id} - ${money(order.total)}</h3>
        <p>${order.createdAt}; ${order.customer.name}, ${order.customer.phone}; ${names}</p>
      </div>
      <select class="status-select" aria-label="Статус заказа">
        ${["Новый", "В обработке", "Согласован", "Завершен"].map((status) => `<option ${status === order.status ? "selected" : ""}>${status}</option>`).join("")}
      </select>
    `;
    $("select", row).addEventListener("change", (event) => {
      order.status = event.target.value;
      writeStore(STORAGE_KEYS.orders, orders);
    });
    els.adminOrderList.append(row);
  });
}

function handleProductForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const isEdit = Boolean(data.id);
  const existing = products.find((item) => item.id === data.id);
  const product = {
    id: data.id || `${data.sku.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, "-")}-${Date.now().toString().slice(-4)}`,
    sku: data.sku,
    name: data.name,
    price: Number(data.price),
    category: data.category,
    collection: data.collection,
    color: data.color,
    format: data.format,
    surface: data.surface,
    description: data.description,
    inStock: form.elements.inStock.checked,
    popular: existing?.popular || 70,
    image: existing?.image || "assets/products/travertine-sand.jpg",
  };

  products = isEdit ? products.map((item) => (item.id === product.id ? product : item)) : [product, ...products];
  writeStore(STORAGE_KEYS.products, products);
  resetProductForm();
  renderProducts();
}

function editProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  Object.entries(product).forEach(([key, value]) => {
    if (els.productForm.elements[key] && key !== "inStock") {
      els.productForm.elements[key].value = value;
    }
  });
  els.productForm.elements.inStock.checked = product.inStock;
  els.productForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteProduct(id) {
  products = products.filter((item) => item.id !== id);
  const cart = readStore(STORAGE_KEYS.cart, []).filter((item) => item.id !== id);
  writeStore(STORAGE_KEYS.products, products);
  writeStore(STORAGE_KEYS.cart, cart);
  renderProducts();
}

function switchTab(tab) {
  activeTab = tab;
  $$("[data-admin-tab]").forEach((button) => {
    button.classList.toggle("active-manager-tab", button.dataset.adminTab === tab);
  });
  els.adminProducts.classList.toggle("active", tab === "products");
  els.adminOrders.classList.toggle("active", tab === "orders");
  if (tab === "orders") renderOrders();
}

function setupEvents() {
  $$("[data-admin-tab]").forEach((button) => button.addEventListener("click", () => switchTab(button.dataset.adminTab)));
  els.productForm.addEventListener("submit", handleProductForm);
  els.clearProductForm.addEventListener("click", resetProductForm);
  els.managerSearch.addEventListener("input", renderProducts);
  els.seedReset.addEventListener("click", () => {
    products = resetProducts();
    renderProducts();
    resetProductForm();
  });
}

setupEvents();
renderProducts();
renderOrders();
switchTab(activeTab);
