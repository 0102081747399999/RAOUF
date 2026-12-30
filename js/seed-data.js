/**
 * RAOUF Store — Catalog, Categories, Offers, Design Defaults, Reviews & Settings
 * Owner Phone & WhatsApp: 01023403147
 */

export const OWNER_PHONE_DISPLAY = "01023403147";
export const OWNER_WHATSAPP_INTL = "201023403147";

export const DEFAULT_STORE_SETTINGS = {
  storeName: "RAOUF Store",
  storePhone: "01023403147",
  vodafoneCashNumber: "01023403147",
  whatsappNumber: "201023403147",
  shippingFee: 60,
  freeShippingThreshold: 1500,
  bundleDiscountPercent: 15,
  deliveryPromise: "توصيل سريع لباب البيت لجميع المحافظات خلال 24 - 48 ساعة",
  announcementText: "RAOUF Store · توصيل سريع لجميع المحافظات · شحن مجاني فوق 1,500 EGP · واتساب: 01023403147"
};

export const DEFAULT_DESIGN_SETTINGS = {
  // Hero Section
  heroBadge: "NEW DROP 2026",
  heroTitle: "قوة الأداء وفخامة الاستايل الرياضي",
  heroTag1: "تيشيرتات تقنية",
  heroTag2: "شورتات مخططة",
  heroTag3: "استريتشات",
  heroDeliveryLine: "توصيل سريع لباب البيت لجميع المحافظات (24 - 48 ساعة)",
  heroCtaText: "تسوق الآن",
  heroWhatsappText: "اطلب واتساب",
  heroImage: "images/image_1.png",
  heroCaptionRight: "خامات رياضية احترافية · جيم وشارع",
  heroCaptionLeft: "RAOUF PERFORMANCE",
  heroStat1Val: "24-48h",
  heroStat1Label: "توصيل سريع",
  heroStat2Val: "4.9 ★",
  heroStat2Label: "تقييم العملاء",
  heroStat3Val: "14 يوم",
  heroStat3Label: "ضمان استبدال",

  // Main Sections Headings & Banner Images
  teesBadge: "تيشيرتات RAOUF الرياضية",
  teesTitle: "تيشيرتات الأداء الفائق",
  teesSubtitle: "اختر اللون والمقاس مباشرة من البطاقة مع توصيل سريع لباب البيت.",

  shortsBadge: "شورتات RAOUF المخططة",
  shortsTitle: "شورتات بخطوط جانبية متباينة",
  shortsSubtitle: "خياطة مقواة وجيوب بسحاب خفي لحرية حركة كاملة في الجيم والمشوار.",
  shortsZoomImage: "images/image_5.png",
  shortsZoomCaption: "اضغط لتقريب الخياطة",

  leggingsBadge: "قسم الاستريتشات الضاغطة",
  leggingsTitle: "استريتشات الأداء والدعم العالي",
  leggingsSubtitle: "مرونة رباعية وثبات كامل للشباب والنساء بدون شفافية أثناء التمرين.",

  // Offers Section (shown automatically when active offers exist)
  offersBadge: "عروض حصرية لفترة محدودة",
  offersTitle: "العروض والخصومات الحالية",
  offersSubtitle: "خصومات مفعّلة تلقائياً على القطع المختارة لفترة محدودة.",

  // About & Rating Section
  ratingScore: "4.9 / 5.0",
  ratingLabel: "تقييم RAOUF Store (+1,480 عميل)",
  reviewsTitle: "آراء العملاء والتواصل المباشر",
  aboutTitle: "عن RAOUF Store",
  aboutSubtitle: "ستور الملابس الرياضية الفاخرة",
  aboutDescription:
    "نقدم في RAOUF Store أقوى تشكيلة ملابس رياضية للشباب والنساء بخامات تقنية وتقفيل احترافي، مع توصيل سريع لباب البيت لجميع محافظات مصر خلال 24 - 48 ساعة ودفع عند الاستلام أو فودافون كاش."
};

export const SEED_CATEGORIES = [
  {
    id: "tees",
    name: "تيشيرتات رياضية",
    slug: "tees",
    description: "تيشيرتات تقنية مسامية للأداء العالي والشارع",
    image: "images/image_2.png",
    sectionTheme: "light",
    badgeText: "تيشيرتات RAOUF الرياضية",
    active: true,
    showOnHome: true,
    sortOrder: 1,
    builtIn: true
  },
  {
    id: "shorts",
    name: "شورتات مخططة",
    slug: "shorts",
    description: "شورتات بخطوط جانبية متباينة وجيوب بسحاب خفي",
    image: "images/image_5.png",
    sectionTheme: "sand",
    badgeText: "شورتات RAOUF المخططة",
    active: true,
    showOnHome: true,
    sortOrder: 2,
    builtIn: true
  },
  {
    id: "leggings",
    name: "استريتشات ضاغطة",
    slug: "leggings",
    description: "استريتشات كومبريشن عالية الدعم للشباب والنساء",
    image: "images/image_6.png",
    sectionTheme: "dark",
    badgeText: "قسم الاستريتشات الضاغطة",
    active: true,
    showOnHome: true,
    sortOrder: 3,
    builtIn: true
  }
];

export const CATEGORY_PRESETS = [
  { id: "mens-wear", name: "ملابس رجالي", description: "تشكيلة رياضية متكاملة للشباب والرجال", sectionTheme: "dark", image: "images/image_4.png" },
  { id: "womens-wear", name: "ملابس حريمي", description: "أطقم واستريتشات رياضية فاخرة للنساء", sectionTheme: "sand", image: "images/image_6.png" },
  { id: "sports-shoes", name: "أحذية رياضية", description: "أحذية جري وتمرين مريحة وعالية الأداء", sectionTheme: "light", image: "images/image_1.png" },
  { id: "tracksuits", name: "أطقم رياضية", description: "أطقم متناسقة للجيم والخروج", sectionTheme: "dark", image: "images/image_1.png" },
  { id: "accessories", name: "إكسسوارات رياضية", description: "شنط، جوارب، ومكملات تمرين احترافية", sectionTheme: "sand", image: "images/image_5.png" }
];

export const SEED_REVIEWS = [
  {
    id: "rev-1",
    name: "أحمد طارق — القاهرة",
    rating: 5,
    comment: "خامة التيشيرت الأحمر والشورت المخطط من RAOUF Store فخمة جداً ومظبوطة في اللبس، والتوصيل وصلني تاني يوم.",
    itemBought: "تيشيرت RAOUF برو + شورت مخطط"
  },
  {
    id: "rev-2",
    name: "مريم خالد — الإسكندرية",
    rating: 5,
    comment: "الليجنز الكومبريشن مريح جداً ومش شفاف نهائي في التمرين، والمقاس طلع مضبوط بالمللي.",
    itemBought: "ليجنز سكالبت الضاغط"
  },
  {
    id: "rev-3",
    name: "عمر الشناوي — المنصورة",
    rating: 5,
    comment: "ستور محترم جداً وسرعة في الرد على الواتساب، الخامة تنافس البراندات العالمية وبسعر ممتاز.",
    itemBought: "تيشيرت ساند ستريت البيج"
  }
];

export const SEED_PRODUCTS = [
  {
    id: "arkan-pro-tee",
    sku: "RF-TEE-01",
    name: "تيشيرت RAOUF برو الأدائي",
    subtitle: "تهوية ليزرية · خامة باردة سريعة الجفاف",
    description:
      "مصمم للتمارين عالية الشدة بألياف تقنية طاردة للعرق ومسام تهوية دقيقة تحافظ على برودة الجسم وثبات اللون حتى مع الغسيل المتكرر.",
    price: 890,
    oldPrice: 1050,
    category: "tees",
    gender: "mens",
    isNew: false,
    active: true,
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
      { name: "أحمر داكن", hex: "#B01E38", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" },
      { name: "زيتي غامق", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_4.png", imgVariantClass: "" },
      { name: "بيج رملي", hex: "#EAE0D5", swatchClass: "bg-warm-sand", image: "images/image_3.png", imgVariantClass: "img-variant-beige" },
      { name: "أبيض نقي", hex: "#FFFFFF", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" }
    ]
  },
  {
    id: "sand-street-tee",
    sku: "RF-TEE-02",
    name: "تيشيرت ساند ستريت — بيج",
    subtitle: "قطن تقني ثقيل · قصة عصرية بخط كتف أبيض",
    description:
      "يجمع بين فخامة الإطلالة اليومية وأداء الجيم بفضل نسيج القطن التقني المزدوج الذي يمنح ملمساً ناعماً وشكلاً متماسكاً مع تفاصيل خطوط الكتف البيضاء.",
    price: 850,
    oldPrice: 980,
    category: "tees",
    gender: "mens",
    isNew: true,
    active: true,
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
      { name: "أسود فحمي", hex: "#0B0D11", swatchClass: "bg-obsidian", image: "images/image_3.png", imgVariantClass: "img-variant-black" },
      { name: "أحمر داكن", hex: "#B01E38", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" }
    ]
  },
  {
    id: "olive-compression-tee",
    sku: "RF-TEE-03",
    name: "تيشيرت كومبريشن — زيتي غامق",
    subtitle: "دعم عضلي متوازن · خياطة مسطحة مريحة",
    description:
      "تيشيرت ضاغط مصمم لدعم عضلات الصدر والظهر أثناء التمارين المكثفة، بخياطة مسطحة تمنع الاحتكاك ومرونة رباعية الاتجاهات.",
    price: 940,
    oldPrice: 1100,
    category: "tees",
    gender: "mens",
    isNew: true,
    active: true,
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
      { name: "أسود فحمي", hex: "#0B0D11", swatchClass: "bg-obsidian", image: "images/image_3.png", imgVariantClass: "img-variant-black" },
      { name: "أبيض نقي", hex: "#FFFFFF", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" },
      { name: "أحمر داكن", hex: "#B01E38", swatchClass: "bg-crimson-accent", image: "images/image_2.png", imgVariantClass: "img-variant-crimson" }
    ]
  },
  {
    id: "arkan-striped-white",
    sku: "RF-SHT-01",
    name: "شورت RAOUF المخطط — خط أبيض",
    subtitle: "أسود فحمي بشريط جانبي مزدوج وجيوب بسحاب خفي",
    description:
      "شورت رياضي فاخر بخطوط جانبية محاكة بدقة عالية وتباين بصري حاد بين الأسود الفحمي والأبيض والبيج مع جيوب بسحاب لحفظ الهاتف والمفاتيح.",
    price: 780,
    oldPrice: 920,
    category: "shorts",
    gender: "mens",
    isNew: false,
    active: true,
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
      { name: "أسود / خط أبيض", hex: "#0B0D11", swatchClass: "swatch-striped-black-white", image: "images/image_5.png", imgVariantClass: "" },
      { name: "أسود / خط بيج", hex: "#D4C5B4", swatchClass: "swatch-striped-black-beige", image: "images/image_5.png", imgVariantClass: "" }
    ]
  },
  {
    id: "sand-striped-beige",
    sku: "RF-SHT-02",
    name: "شورت ساند المخطط — خط بيج",
    subtitle: "نسيج مرن خفيف ببطانة مريحة وخياطة مقواة",
    description:
      "مصمم للتمارين الثقيلة والجري بفضل الخياطة المزدوجة المقواة والشريط الجانبي باللون البيج الرملي مع الأسود وخصر مطاطي محكم.",
    price: 820,
    oldPrice: null,
    category: "shorts",
    gender: "mens",
    isNew: true,
    active: true,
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
  {
    id: "sculpt-leggings-womens",
    sku: "RF-LEG-01",
    name: "ليجنز RAOUF سكالبت عالي الخصر",
    subtitle: "دعم عالي 5/5 · مرونة رباعية · غير شفاف",
    description:
      "استريتش حريمي نحتي عالي الخصر يمنح ثباتاً كاملاً ودعماً متدرجاً بدون أي شفافية أثناء التمرين، بملمس حريري مطفي يمتص الرطوبة فوراً.",
    price: 1150,
    oldPrice: 1320,
    category: "leggings",
    gender: "womens",
    isNew: false,
    active: true,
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
      { name: "أسود فحمي", hex: "#0B0D11", swatchClass: "bg-obsidian", image: "images/image_6.png", imgVariantClass: "" },
      { name: "زيتي غامق", hex: "#3D4A30", swatchClass: "bg-olive-badge", image: "images/image_1.png", imgVariantClass: "" }
    ]
  },
  {
    id: "aero-womens-striped-set",
    sku: "RF-LEG-02",
    name: "طقم استريتش أيرو المخطط + توب",
    subtitle: "دعم عالي 5/5 · خطوط جانبية بيضاء انسيابية",
    description:
      "إطلالة نسائية رياضية متكاملة تجمع بين الاستريتش الضاغط المزود بشريط جانبي أبيض وتوب رياضي داعم بلون زيتي غامق أو أسود فحمي.",
    price: 1390,
    oldPrice: 1580,
    category: "leggings",
    gender: "womens",
    isNew: true,
    active: true,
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
      { name: "أسود فحمي كامل", hex: "#0B0D11", swatchClass: "bg-obsidian", image: "images/image_6.png", imgVariantClass: "" }
    ]
  },
  {
    id: "pro-mens-compression-tights",
    sku: "RF-LEG-03",
    name: "استريتش كومبريشن شبابي للتمارين",
    subtitle: "دعم عضلي 4/5 · مثالي للجري والحديد",
    description:
      "استريتش ضاغط للشباب مصمم لتنشيط الدورة الدموية وتقليل إجهاد العضلات أثناء الجري وتمارين الحديد، بتفاصيل جانبية متباينة وخياطة مقواة.",
    price: 960,
    oldPrice: null,
    category: "leggings",
    gender: "mens",
    isNew: true,
    active: true,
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
      { name: "أسود / خط أبيض", hex: "#0B0D11", swatchClass: "swatch-striped-black-white", image: "images/image_1.png", imgVariantClass: "" },
      { name: "أسود فحمي", hex: "#151821", swatchClass: "bg-charcoal-slate", image: "images/image_4.png", imgVariantClass: "" }
    ]
  }
];
