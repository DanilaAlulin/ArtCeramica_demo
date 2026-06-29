(function () {
  const STORAGE_KEYS = {
    products: "artceramica.products.v2",
    cart: "artceramica.cart.v2",
    orders: "artceramica.orders.v2",
  };

  const images = [
    "marble-white",
    "stone-grey",
    "urban-beige",
    "classic-black",
    "terra-rose",
    "ocean-matte",
    "travertine-sand",
    "green-onyx",
  ];

  const collections = [
    ["Calacatta Studio", "Marble White", "Белый", "Глянцевая", "Ванная", 2400, "60x60"],
    ["Urban Stone", "Stone Grey", "Серый", "Матовая", "Керамогранит", 3100, "80x80"],
    ["Soft Minimal", "Urban Beige", "Бежевый", "Матовая", "Кухня", 2800, "30x60"],
    ["Noir Line", "Classic Black", "Черный", "Полированная", "Гостиная", 4200, "60x60"],
    ["Mediterraneo", "Terra Rose", "Терракотовый", "Матовая", "Ванная", 2600, "20x40"],
    ["Aqua Balance", "Ocean Matte", "Голубой", "Матовая", "Ванная", 3300, "30x60"],
    ["Natural Touch", "Travertine Sand", "Песочный", "Матовая", "Керамогранит", 3900, "120x60"],
    ["Accent Luxe", "Green Onyx", "Зеленый", "Глянцевая", "Гостиная", 5200, "60x60"],
  ];

  const formats = ["20x40", "30x60", "45x45", "60x60", "80x80", "120x60", "120x120", "15x90"];
  const categories = ["Ванная", "Кухня", "Гостиная", "Керамогранит", "Прихожая", "Терраса"];
  const suffixes = [
    "Base",
    "Decor",
    "Mosaic",
    "Grip",
    "Lux",
    "Natural",
    "Soft",
    "Pro",
    "Line",
    "Mix",
    "Wall",
    "Floor",
    "Light",
    "Deep",
    "Satin",
    "Outdoor",
  ];

  function generatedProducts() {
    const products = [];
    collections.forEach((base, groupIndex) => {
      suffixes.forEach((suffix, itemIndex) => {
        const [collection, baseName, color, surface, category, basePrice, baseFormat] = base;
        const format = formats[(groupIndex + itemIndex) % formats.length] || baseFormat;
        const finalCategory = categories[(groupIndex + itemIndex) % categories.length] || category;
        const price = basePrice + itemIndex * 140 + groupIndex * 55;
        const id = `${images[groupIndex]}-${suffix.toLowerCase()}-${itemIndex + 1}`;
        products.push({
          id,
          sku: `AC-${String(groupIndex + 1).padStart(2, "0")}-${String(itemIndex + 1).padStart(3, "0")}`,
          name: `${baseName} ${suffix}`,
          category: finalCategory,
          collection,
          color,
          format,
          surface,
          price,
          popular: 100 - itemIndex + groupIndex,
          inStock: (itemIndex + groupIndex) % 7 !== 0,
          image: `assets/products/${images[groupIndex]}.jpg`,
          description: productDescription(baseName, suffix, finalCategory, surface),
        });
      });
    });
    return products;
  }

  function productDescription(name, suffix, category, surface) {
    const place = category.toLowerCase();
    return `${name} ${suffix} - ${surface.toLowerCase()} коллекция для зоны «${place}», подходит для жилых и коммерческих интерьеров.`;
  }

  function readStore(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function writeStore(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getProducts() {
    const generated = generatedProducts();
    const saved = readStore(STORAGE_KEYS.products, generated);
    if (!Array.isArray(saved) || saved.length < 100) {
      writeStore(STORAGE_KEYS.products, generated);
      return generated;
    }
    return saved;
  }

  function resetProducts() {
    const generated = generatedProducts();
    writeStore(STORAGE_KEYS.products, generated);
    return generated;
  }

  window.ArtCeramicaData = {
    STORAGE_KEYS,
    getProducts,
    resetProducts,
    readStore,
    writeStore,
  };
})();
