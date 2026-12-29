/**
 * ARKAN | أركان — Sportswear Catalog, Reviews & Store Settings
 * Owner Phone & WhatsApp: 01023403147
 */

export const OWNER_PHONE_DISPLAY = "01023403147";
export const OWNER_WHATSAPP_INTL = "201023403147";

export const DEFAULT_STORE_SETTINGS = {
  storeName: "ARKAN | أركان",
  storePhone: "01023403147",
  vodafoneCashNumber: "01023403147",
  whatsappNumber: "201023403147",
  shippingFee: 60,
  freeShippingThreshold: 1500,
  bundleDiscountPercent: 15,
  deliveryPromise: "توصيل سريع لباب البيت لجميع المحافظات خلال 24 - 48 ساعة",
  announcementText: "توصيل سريع لجميع المحافظات · شحن مجاني للطلبات فوق 1,500 EGP · واتساب: 01023403147"
};

export const SEED_REVIEWS = [
  {
    id: "rev-1",
    name: "أحمد طارق — القاهرة",
    rating: 5,
    comment: "خامة التيشيرت الأحمر والشورت المخطط فخمة جداً ومظبوطة في اللبس، والتوصيل وصلني تاني يوم لباب البيت.",
    itemBought: "تيشيرت أركان برو + شورت مخطط"
  },
  {
    id: "rev-2",
    name: "مريم خالد — الإسكندرية",
    rating: 5,
    comment: "الليجنز الكومبريشن مريح جداً ومش شفاف نهائي في التمرين، والمقاس طلع مضبوط بالمللي على حاسبة المقاسات.",
    itemBought: "ليجنز سكالبت الضاغط"
  },
  {
    id: "rev-3",
    name: "عمر الشناوي — المنصورة",
    rating: 5,
    comment: "تعامل راقي جداً وسرعة في الرد على الواتساب، الخامة تنافس البراندات العالمية وبسعر ممتاز.",
    itemBought: "تيشيرت ساند ستريت البيج"
  }
];

export const SEED_PRODUCTS = [
  // ======================== 1. قسم التيشيرتات الرياضية ========================
  {
    id: "arkan-pro-tee",
    sku: "ARK-TEE-01",
    name: "تيشيرت أركان برو الأدائي",
    subtitle: "تهوية ليزرية · خامة باردة سريعة الجفاف",
    description:
      "مصمم للتمارين عالية الشدة بألياف تقنية طاردة للعرق ومسام تهوية دقيقة تحافظ على برودة الجسم وثبات اللون حتى مع الغسيل المتكرر.",
    price: 890,
    oldPrice: 1050,
    category: "tees",
    gender: "mens",
    isNew: false,
    sortOrder: 1,
    badge: "الأكثر مبيعاً",
    badgeTone: "crimson",
    fabric: "88% مايكرو بوليستر تقني · 12% إيلاستين مرن",
    fitType: "Athletic Fit — قصة رياضية تبرز الأكتاف",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "M",
    stock: 42,
    completeLookId: "arkan-striped-white",
    image: "images/image_2.png",
    gallery: ["images/image_2.png", "images/image_1.png", "images/image_3.png", "images/image_4.png"],
    colors: [
      { name: "أحمر داكن", hex: "#9E1B32", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" },
      { name: "زيتي غامق", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_4.png", imgVariantClass: "" },
      { name: "بيج رملي", hex: "#EAE0D5", swatchClass: "bg-warm-sand", image: "images/image_3.png", imgVariantClass: "img-variant-beige" },
      { name: "أبيض نقي", hex: "#FFFFFF", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" }
    ]
  },
  {
    id: "sand-street-tee",
    sku: "ARK-TEE-02",
    name: "تيشيرت ساند ستريت الفاخر",
    subtitle: "قطن تقني ثقيل · قصة عصرية بخط كتف أبيض",
    description:
      "يجمع بين فخامة الإطلالة اليومية وأداء الجيم بفضل نسيج القطن التقني المزدوج الذي يمنح ملمساً ناعماً وشكلاً متماسكاً مع تفاصيل خطوط الكتف البيضاء.",
    price: 850,
    oldPrice: 980,
    category: "tees",
    gender: "mens",
    isNew: true,
    sortOrder: 2,
    badge: "وصلنا حديثاً",
    badgeTone: "olive",
    fabric: "75% قطن مصري ممشط ثقيل · 25% ألياف تبريد",
    fitType: "Relaxed Luxury Fit — قصة مريحة فاخرة",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "L",
    stock: 35,
    completeLookId: "arkan-striped-white",
    image: "images/image_3.png",
    gallery: ["images/image_3.png", "images/image_5.png", "images/image_2.png"],
    colors: [
      { name: "بيج رملي", hex: "#EAE0D5", swatchClass: "bg-warm-sand", image: "images/image_3.png", imgVariantClass: "img-variant-beige" },
      { name: "أبيض نقي", hex: "#FFFFFF", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" },
      { name: "أسود فحمي", hex: "#0F1115", swatchClass: "bg-obsidian", image: "images/image_3.png", imgVariantClass: "img-variant-black" },
      { name: "أحمر داكن", hex: "#9E1B32", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" }
    ]
  },
  {
    id: "olive-compression-tee",
    sku: "ARK-TEE-03",
    name: "تيشيرت كومبريشن — زيتي غامق",
    subtitle: "دعم عضلي متوازن · خياطة مسطحة مريحة",
    description:
      "تيشيرت ضاغط مصمم لدعم عضلات الصدر والظهر أثناء التمارين المكثفة، بخياطة مسطحة تمنع الاحتكاك ومرونة رباعية الاتجاهات.",
    price: 940,
    oldPrice: 1100,
    category: "tees",
    gender: "mens",
    isNew: true,
    sortOrder: 3,
    badge: "جديد",
    badgeTone: "crimson",
    fabric: "82% نايلون رياضي · 18% سباندكس مرن",
    fitType: "Compression Fit — ملاصق للجسم",
    compressionLevel: 4,
    flexibilityLevel: 5,
    sizes: ["S", "M", "L", "XL"],
    defaultSize: "M",
    stock: 28,
    completeLookId: "sand-striped-beige",
    image: "images/image_4.png",
    gallery: ["images/image_4.png", "images/image_1.png", "images/image_2.png"],
    colors: [
      { name: "زيتي غامق", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_4.png", imgVariantClass: "" },
      { name: "أسود فحمي", hex: "#0F1115", swatchClass: "bg-obsidian", image: "images/image_3.png", imgVariantClass: "img-variant-black" },
      { name: "أبيض نقي", hex: "#FFFFFF", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" },
      { name: "أحمر داكن", hex: "#9E1B32", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" }
    ]
  },

  // ======================== 2. قسم الشورتات المخططة جانبياً ========================
  {
    id: "arkan-striped-white",
    sku: "ARK-SHT-01",
    name: "شورت أركان المخطط — خط أبيض",
    subtitle: "أسود فحمي بشريط جانبي مزدوج وجيوب بسحاب خفي",
    description:
      "شورت رياضي فاخر بخطوط جانبية محاكة بدقة عالية وتباين بصري حاد بين الأسود الفحمي والأبيض والبيج مع جيوب بسحاب لحفظ الهاتف والمفاتيح.",
    price: 780,
    oldPrice: 920,
    category: "shorts",
    gender: "mens",
    isNew: false,
    sortOrder: 4,
    badge: "الأكثر طلباً",
    badgeTone: "crimson",
    fabric: "نسيج 4-Way Stretch خفيف ومقاوم للتجعد",
    fitType: "Above-Knee 7 Inch — حرية حركة كاملة",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "M",
    stock: 50,
    completeLookId: "arkan-pro-tee",
    image: "images/image_5.png",
    gallery: ["images/image_5.png", "images/image_4.png", "images/image_1.png"],
    colors: [
      { name: "أسود / خط أبيض", hex: "#0F1115", swatchClass: "swatch-striped-black-white", image: "images/image_5.png", imgVariantClass: "" },
      { name: "أسود / خط بيج", hex: "#D4C5B4", swatchClass: "swatch-striped-black-beige", image: "images/image_5.png", imgVariantClass: "" }
    ]
  },
  {
    id: "sand-striped-beige",
    sku: "ARK-SHT-02",
    name: "شورت ساند المخطط — خط بيج",
    subtitle: "نسيج مرن خفيف ببطانة مريحة وخياطة مقواة",
    description:
      "مصمم للتمارين الثقيلة والجري بفضل الخياطة المزدوجة المقواة والشريط الجانبي باللون البيج الرملي مع الأسود وخصر مطاطي محكم.",
    price: 820,
    oldPrice: null,
    category: "shorts",
    gender: "mens",
    isNew: true,
    sortOrder: 5,
    badge: "جديد",
    badgeTone: "olive",
    fabric: "90% بوليستر منسوج ناعم · 10% سباندكس",
    fitType: "Athletic Tapered — خصر مريح برباط مخصص",
    sizes: ["S", "M", "L", "XL"],
    defaultSize: "L",
    stock: 31,
    completeLookId: "sand-street-tee",
    image: "images/image_5.png",
    gallery: ["images/image_5.png", "images/image_4.png"],
    colors: [
      { name: "بيج / خط أسود", hex: "#EAE0D5", swatchClass: "swatch-striped-beige-black", image: "images/image_5.png", imgVariantClass: "" },
      { name: "أبيض / خط أسود", hex: "#FFFFFF", swatchClass: "swatch-striped-white-black", image: "images/image_5.png", imgVariantClass: "img-variant-white" }
    ]
  },

  // ======================== 3. قسم الاستريتشات والملابس الضاغطة ========================
  {
    id: "sculpt-leggings-womens",
    sku: "ARK-LEG-01",
    name: "ليجنز سكالبت الضاغط عالي الخصر",
    subtitle: "دعم عالي 5/5 · مرونة رباعية · غير شفاف",
    description:
      "استريتش حريمي نحتي عالي الخصر يمنح ثباتاً كاملاً ودعماً متدرجاً بدون أي شفافية أثناء التمرين، بملمس حريري مطفي يمتص الرطوبة فوراً.",
    price: 1150,
    oldPrice: 1320,
    category: "leggings",
    gender: "womens",
    isNew: false,
    sortOrder: 6,
    badge: "Squat-Proof",
    badgeTone: "crimson",
    fabric: "74% نايلون سكالبت غير لامع · 26% لايكرا",
    fitType: "High-Waist Sculpt — خصر عالٍ داعم",
    compressionLevel: 5,
    flexibilityLevel: 5,
    sizes: ["XS", "S", "M", "L", "XL"],
    defaultSize: "M",
    stock: 39,
    completeLookId: "sand-street-tee",
    image: "images/image_6.png",
    gallery: ["images/image_6.png", "images/image_1.png"],
    colors: [
      { name: "أسود فحمي", hex: "#0F1115", swatchClass: "bg-obsidian", image: "images/image_6.png", imgVariantClass: "" },
      { name: "زيتي غامق", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_1.png", imgVariantClass: "" }
    ]
  },
  {
    id: "aero-womens-striped-set",
    sku: "ARK-LEG-02",
    name: "طقم استريتش أيرو المخطط + توب",
    subtitle: "دعم عالي 5/5 · خطوط جانبية بيضاء انسيابية",
    description:
      "إطلالة نسائية رياضية متكاملة تجمع بين الاستريتش الضاغط المزود بشريط جانبي أبيض وتوب رياضي داعم بلون زيتي غامق أو أسود فحمي.",
    price: 1390,
    oldPrice: 1580,
    category: "leggings",
    gender: "womens",
    isNew: true,
    sortOrder: 7,
    badge: "وصلنا حديثاً",
    badgeTone: "olive",
    fabric: "78% نايلون تبريد فائق · 22% إيلاستين",
    fitType: "Performance Contour — ثبات فائق",
    compressionLevel: 5,
    flexibilityLevel: 5,
    sizes: ["XS", "S", "M", "L"],
    defaultSize: "S",
    stock: 22,
    completeLookId: "sand-striped-beige",
    image: "images/image_1.png",
    gallery: ["images/image_1.png", "images/image_6.png"],
    colors: [
      { name: "زيتي وأسود مخطط", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_1.png", imgVariantClass: "" },
      { name: "أسود فحمي كامل", hex: "#0F1115", swatchClass: "bg-obsidian", image: "images/image_6.png", imgVariantClass: "" }
    ]
  },
  {
    id: "pro-mens-compression-tights",
    sku: "ARK-LEG-03",
    name: "استريتش كومبريشن شبابي للتمارين",
    subtitle: "دعم عضلي 4/5 · مثالي للجري والحديد",
    description:
      "استريتش ضاغط للشباب مصمم لتنشيط الدورة الدموية وتقليل إجهاد العضلات أثناء الجري وتمارين الحديد، بتفاصيل جانبية متباينة وخياطة مقواة.",
    price: 960,
    oldPrice: null,
    category: "leggings",
    gender: "mens",
    isNew: true,
    sortOrder: 8,
    badge: "أداء احترافي",
    badgeTone: "crimson",
    fabric: "80% بوليستر ضاغط · 20% سباندكس رياضي",
    fitType: "Base-Layer Compression — طبقة ضاغطة",
    compressionLevel: 4,
    flexibilityLevel: 5,
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "L",
    stock: 27,
    completeLookId: "arkan-pro-tee",
    image: "images/image_1.png",
    gallery: ["images/image_1.png", "images/image_4.png"],
    colors: [
      { name: "أسود / خط أبيض", hex: "#0F1115", swatchClass: "swatch-striped-black-white", image: "images/image_1.png", imgVariantClass: "" },
      { name: "أسود فحمي", hex: "#1A1D24", swatchClass: "bg-charcoal-slate", image: "images/image_4.png", imgVariantClass: "" }
    ]
  }
];
