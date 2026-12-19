/* ShopEasy Catalog Data */
window.SHOPEASY_DATA = {
  currencyRates: {
    INR: { symbol: "₹", code: "INR", rate: 1, freeShipThreshold: 2499, expressFee: 249, standardFee: 149 },
    USD: { symbol: "$", code: "USD", rate: 0.012, freeShipThreshold: 30, expressFee: 3, standardFee: 2 }
  },

  promoCodes: {
    EASY10: { type: "percent", value: 10, label: "10% off your order" },
    WELCOME20: { type: "percent", value: 20, label: "20% welcome discount" },
    FREESHIP: { type: "shipping", value: 100, label: "Free shipping unlocked" }
  },

  demoAccounts: [
    {
      id: "CUST-1001",
      email: "customer@shopeasy.com",
      password: "user123",
      role: "customer",
      name: "Aarav Mehta",
      phone: "+91 98765 43210",
      address: "42 Indiranagar 100 Feet Rd",
      city: "Bengaluru",
      pincode: "560038"
    },
    {
      id: "ADMIN-001",
      email: "admin@shopeasy.com",
      password: "admin123",
      role: "admin",
      name: "ShopEasy Admin",
      phone: "+91 80000 00001",
      address: "ShopEasy HQ",
      city: "Bengaluru",
      pincode: "560001"
    }
  ],

  assetGallery: [
    { label: "Headphones", path: "assets/prod-headphones.jpg" },
    { label: "Smartwatch", path: "assets/prod-watch.jpg" },
    { label: "Backpack", path: "assets/prod-backpack.jpg" },
    { label: "Desk Lamp", path: "assets/prod-lamp.jpg" },
    { label: "Mug Set", path: "assets/prod-mug.jpg" },
    { label: "Serum Duo", path: "assets/prod-skincare.jpg" },
    { label: "Speaker", path: "assets/prod-speaker.jpg" },
    { label: "Bottle", path: "assets/prod-bottle.jpg" }
  ],

  categories: [
    { id: "electronics", name: "Electronics", desc: "Audio & smart gear", image: "assets/prod-headphones.jpg" },
    { id: "home", name: "Home & Living", desc: "Calm everyday objects", image: "assets/prod-lamp.jpg" },
    { id: "accessories", name: "Carry & Travel", desc: "Minimalist packs & gear", image: "assets/prod-backpack.jpg" },
    { id: "wellness", name: "Wellness", desc: "Daily care & hydration", image: "assets/prod-skincare.jpg" }
  ],

  products: [
    {
      id: "p1",
      sku: "SE-AUD-101",
      name: "Aether ANC Headphones",
      category: "electronics",
      price: 12999,
      compareAt: 16499,
      rating: 4.9,
      reviewCount: 318,
      badges: ["Bestseller", "Deal"],
      isNew: false,
      inStock: true,
      stockCount: 14,
      image: "assets/prod-headphones.jpg",
      colors: [
        { name: "Matte Black", hex: "#202124" },
        { name: "Warm Sand", hex: "#D6CBB9" },
        { name: "Forest Green", hex: "#1F4D3F" }
      ],
      sizes: ["Standard"],
      summary: "Adaptive noise cancellation with 42-hour battery life and memory-foam acoustic cushions.",
      features: [
        "Hybrid Active Noise Cancellation up to -42dB",
        "42 hours playback with USB-C fast charging",
        "Multipoint Bluetooth 5.4 for seamless device switching",
        "Includes woven travel case and 3.5mm braided cable"
      ],
      reviews: [
        { author: "Ananya S.", rating: 5, date: "2026-11-28", text: "Silences my metro commute completely. Comfort is unreal even after 5-hour calls." },
        { author: "Rohan K.", rating: 5, date: "2026-11-12", text: "Warm balanced sound without bloated bass. Easily rivals headphones twice this price." }
      ]
    },
    {
      id: "p2",
      sku: "SE-WAT-204",
      name: "Nordic Hybrid Smartwatch",
      category: "electronics",
      price: 9499,
      compareAt: 11999,
      rating: 4.8,
      reviewCount: 194,
      badges: ["Deal"],
      isNew: true,
      inStock: true,
      stockCount: 9,
      image: "assets/prod-watch.jpg",
      colors: [
        { name: "Forest Leather", hex: "#1E463A" },
        { name: "Cognac Tan", hex: "#9A623A" },
        { name: "Slate Steel", hex: "#475569" }
      ],
      sizes: ["40mm", "44mm"],
      summary: "Brushed steel analog timepiece with discreet heart-rate, sleep, and step tracking.",
      features: [
        "Up to 18-day battery life on a single magnetic charge",
        "5 ATM water resistance for rain and swimming",
        "Sapphire-coated glass with subtle OLED notification strip",
        "Quick-release full-grain leather strap"
      ],
      reviews: [
        { author: "Vikram P.", rating: 5, date: "2026-12-03", text: "Finally a smartwatch that actually looks like a classic dress watch." },
        { author: "Meera D.", rating: 4, date: "2026-11-21", text: "Battery easily lasted two full weeks. Love the subtle green strap." }
      ]
    },
    {
      id: "p3",
      sku: "SE-ACC-305",
      name: "Nomad Commuter Backpack",
      category: "accessories",
      price: 4999,
      compareAt: 5999,
      rating: 4.8,
      reviewCount: 256,
      badges: ["Bestseller"],
      isNew: false,
      inStock: true,
      stockCount: 22,
      image: "assets/prod-backpack.jpg",
      colors: [
        { name: "Charcoal / Cognac", hex: "#3B3C3E" },
        { name: "Olive / Tan", hex: "#4F5B48" }
      ],
      sizes: ["20L", "26L"],
      summary: "Weather-resistant waxed canvas pack with a suspended 16\" laptop sleeve and luggage strap.",
      features: [
        "Padded suspended sleeve fits up to 16-inch laptops",
        "Magnetic quick-access top pocket for sunglasses & keys",
        "Water-repellent recycled canvas with cognac leather trim",
        "Breathable contoured air-mesh back panel"
      ],
      reviews: [
        { author: "Kabir M.", rating: 5, date: "2026-12-01", text: "Fits laptop, charger, bottle, and gym gear without looking bulky." }
      ]
    },
    {
      id: "p4",
      sku: "SE-HOM-510",
      name: "Solstice Ceramic Desk Lamp",
      category: "home",
      price: 4299,
      compareAt: null,
      rating: 4.9,
      reviewCount: 87,
      badges: ["New"],
      isNew: true,
      inStock: true,
      stockCount: 11,
      image: "assets/prod-lamp.jpg",
      colors: [
        { name: "Matte Sand", hex: "#D9CFC1" },
        { name: "Warm Clay", hex: "#B87A5F" }
      ],
      sizes: ["Standard"],
      summary: "Sculptural stoneware base paired with a brushed brass dimmer and warm 2700K LED bulb.",
      features: [
        "Hand-glazed matte ceramic body with weighted felt base",
        "Stepless rotary dimmer in brushed solid brass",
        "Includes energy-efficient warm white LED bulb",
        "1.8m woven linen cord"
      ],
      reviews: [
        { author: "Sanya R.", rating: 5, date: "2026-12-08", text: "Transformed my home desk instantly. The brass dimmer feels wonderfully solid." }
      ]
    },
    {
      id: "p5",
      sku: "SE-HOM-522",
      name: "Artisan Speckled Mug Set",
      category: "home",
      price: 1699,
      compareAt: 2199,
      rating: 4.8,
      reviewCount: 143,
      badges: ["Deal"],
      isNew: false,
      inStock: true,
      stockCount: 34,
      image: "assets/prod-mug.jpg",
      colors: [
        { name: "Oat / Emerald", hex: "#0E6251" },
        { name: "Cream / Slate", hex: "#475569" }
      ],
      sizes: ["300ml Set"],
      summary: "Wheel-thrown stoneware mug and matching saucer finished in reactive speckled glaze.",
      features: [
        "Dishwasher and microwave safe stoneware",
        "Lead-free matte mineral glaze with dipped emerald rim",
        "Thick wall retains coffee warmth longer",
        "Gift-ready recycled kraft packaging"
      ],
      reviews: [
        { author: "Arjun V.", rating: 5, date: "2026-11-30", text: "Heavy, tactile, and beautiful on the morning counter. Bought two sets." }
      ]
    },
    {
      id: "p6",
      sku: "SE-WEL-701",
      name: "Botanical Glow Serum Duo",
      category: "wellness",
      price: 2499,
      compareAt: null,
      rating: 4.9,
      reviewCount: 276,
      badges: ["Bestseller", "New"],
      isNew: true,
      inStock: true,
      stockCount: 30,
      image: "assets/prod-skincare.jpg",
      colors: [
        { name: "Vitamin C + Ceramide", hex: "#D4A373" }
      ],
      sizes: ["30ml + 50ml"],
      summary: "Daily brightening serum and barrier-repair cream formulated with niacinamide and squalane.",
      features: [
        "Dermatologist-tested, fragrance-free sensitive formula",
        "10% niacinamide + stabilized vitamin C serum",
        "Ceramide-rich lightweight hydration cream",
        "Vegan, cruelty-free, and recyclable frosted glass"
      ],
      reviews: [
        { author: "Ishita B.", rating: 5, date: "2026-12-06", text: "Skin looks noticeably calmer and brighter after just two weeks." }
      ]
    },
    {
      id: "p7",
      sku: "SE-AUD-118",
      name: "Pebble Woven Bluetooth Speaker",
      category: "electronics",
      price: 4599,
      compareAt: 5499,
      rating: 4.6,
      reviewCount: 162,
      badges: ["Deal"],
      isNew: false,
      inStock: true,
      stockCount: 19,
      image: "assets/prod-speaker.jpg",
      colors: [
        { name: "Oatmeal Gray", hex: "#C8C3BA" },
        { name: "Charcoal Knit", hex: "#383A3D" }
      ],
      sizes: ["Standard"],
      summary: "360-degree room-filling acoustics wrapped in acoustic wool-blend fabric with aluminum trim.",
      features: [
        "IP67 dust and waterproof for kitchen or patio use",
        "16-hour battery with stereo pair support",
        "Warm tuned dual passive radiators",
        "USB-C charging with built-in microphone"
      ],
      reviews: [
        { author: "Karan L.", rating: 4, date: "2026-11-24", text: "Blends right into the bookshelf and sounds way bigger than its footprint." }
      ]
    },
    {
      id: "p8",
      sku: "SE-WEL-715",
      name: "Summit Insulated Bottle",
      category: "wellness",
      price: 1499,
      compareAt: null,
      rating: 4.8,
      reviewCount: 389,
      badges: ["Bestseller"],
      isNew: false,
      inStock: true,
      stockCount: 45,
      image: "assets/prod-bottle.jpg",
      colors: [
        { name: "Forest Green", hex: "#0E6251" },
        { name: "Matte Chalk", hex: "#EAE7E1" },
        { name: "Slate Black", hex: "#232528" }
      ],
      sizes: ["650ml", "950ml"],
      summary: "Double-wall vacuum insulated 18/8 steel flask that keeps drinks icy cold for 24 hours.",
      features: [
        "Keeps beverages cold 24h or piping hot 12h",
        "BPA-free leakproof steel carry loop cap",
        "Powder-coated condensation-free exterior grip",
        "Cup-holder friendly tapered silhouette"
      ],
      reviews: [
        { author: "Tanvi S.", rating: 5, date: "2026-12-04", text: "Zero leaks in my work tote and the powder coat still looks brand new." }
      ]
    }
  ]
};
