/**
 * ARKAN | أركان — Initial Sportswear Catalog & Store Settings
 * Automatically seeded into Firebase Firestore (`products` & `settings/store`)
 */

export const DEFAULT_STORE_SETTINGS = {
  storeName: "ARKAN | أركان",
  vodafoneCashNumber: "0109-442-8810",
  whatsappNumber: "201094428810",
  shippingFee: 65,
  freeShippingThreshold: 1500,
  bundleDiscountPercent: 15,
  announcementText: "شحن مجاني للطلبات فوق ١٬٥٠٠ ج.م · استبدال فوري خلال ١٤ يوماً · الدفع عند الاستلام أو فودافون كاش"
};

export const SEED_PRODUCTS = [
  // ======================== 1. قسم التيشيرتات الرياضية ========================
  {
    id: "arkan-pro-tee",
    sku: "ARK-TEE-01",
    name: "تيشيرت أركان برو الأدائي",
    subtitle: "قصة رياضية مريحة · تهوية ليزرية · خامة سريعة الجفاف",
    description:
      "مصمم للتمارين عالية الشدة بألياف تقنية طاردة للعرق ومسام تهوية دقيقة تحت الذراعين والظهر، يحافظ على برودة الجسم وثبات اللون حتى مع الغسيل المتكرر.",
    price: 890,
    oldPrice: 1050,
    category: "tees",
    gender: "mens",
    isNew: false,
    featuredSection: "tees",
    sortOrder: 1,
    badge: "الأكثر مبيعاً",
    badgeTone: "crimson",
    fabric: "٨٨٪ مايكرو بوليستر تقني · ١٢٪ إيلاستين مرن",
    fitType: "Athletic Fit — قصة رياضية تبرز الأكتاف",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "M",
    stock: 42,
    completeLookId: "arkan-striped-white",
    image: "images/image_2.png",
    gallery: [
      "images/image_2.png",
      "images/image_1.png",
      "images/image_3.png",
      "images/image_4.png"
    ],
    colors: [
      {
        name: "أحمر داكن",
        hex: "#9E1B32",
        swatchClass: "bg-crimson-accent",
        image: "images/image_2.png",
        imgVariantClass: "img-variant-crimson"
      },
      {
        name: "زيتي غامق",
        hex: "#3D4A30",
        swatchClass: "bg-olive-badge",
        image: "images/image_4.png",
        imgVariantClass: ""
      },
      {
        name: "بيج رملي",
        hex: "#EAE0D5",
        swatchClass: "bg-warm-sand",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-beige"
      },
      {
        name: "أبيض نقي",
        hex: "#FFFFFF",
        swatchClass: "bg-pure-white",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-white"
      }
    ]
  },
  {
    id: "sand-street-tee",
    sku: "ARK-TEE-02",
    name: "تيشيرت ساند ستريت الفاخر",
    subtitle: "قطن تقني ثقيل الوزن · قصة أوفرسايز عصرية بخط كتف أبيض",
    description:
      "يجمع بين فخامة أزياء الشارع وأداء الجيم بفضل نسيج القطن التقني المزدوج الذي يمنح ملمساً ناعماً وشكلاً متماسكاً مع تفاصيل خطوط الكتف البيضاء المتباينة.",
    price: 850,
    oldPrice: null,
    category: "tees",
    gender: "mens",
    isNew: true,
    featuredSection: "tees",
    sortOrder: 2,
    badge: "وصلنا حديثاً",
    badgeTone: "olive",
    fabric: "٧٥٪ قطن مصري ممشط ثقيل · ٢٥٪ ألياف تبريد تقنية",
    fitType: "Relaxed Street Fit — قصة مريحة فاخرة",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "L",
    stock: 35,
    completeLookId: "arkan-striped-white",
    image: "images/image_3.png",
    gallery: [
      "images/image_3.png",
      "images/image_5.png",
      "images/image_2.png"
    ],
    colors: [
      {
        name: "بيج رملي",
        hex: "#EAE0D5",
        swatchClass: "bg-warm-sand",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-beige"
      },
      {
        name: "أبيض نقي",
        hex: "#FFFFFF",
        swatchClass: "bg-pure-white",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-white"
      },
      {
        name: "أسود فحمي",
        hex: "#0F1115",
        swatchClass: "bg-obsidian",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-black"
      },
      {
        name: "أحمر داكن",
        hex: "#9E1B32",
        swatchClass: "bg-crimson-accent",
        image: "images/image_2.png",
        imgVariantClass: "img-variant-crimson"
      }
    ]
  },
  {
    id: "olive-compression-tee",
    sku: "ARK-TEE-03",
    name: "تيشيرت كومبريشن — زيتي غامق",
    subtitle: "دعم عضلي متوازن · خياطة مسطحة ضد الاحتكاك",
    description:
      "تيشيرت ضاغط مصمم لدعم عضلات الصدر والظهر أثناء تمارين الحديد والجري، بخياطة Flatlock المسطحة التي تمنع أي احتكاك مع مرونة رباعية الاتجاهات.",
    price: 940,
    oldPrice: 1100,
    category: "tees",
    gender: "mens",
    isNew: true,
    featuredSection: "tees",
    sortOrder: 3,
    badge: "جديد",
    badgeTone: "crimson",
    fabric: "٨٢٪ نايلون رياضي عالي الكثافة · ١٨٪ سباندكس",
    fitType: "Compression Fit — ملاصق للجسم لدعم العضلات",
    compressionLevel: 4,
    flexibilityLevel: 5,
    sizes: ["S", "M", "L", "XL"],
    defaultSize: "M",
    stock: 28,
    completeLookId: "sand-striped-beige",
    image: "images/image_4.png",
    gallery: [
      "images/image_4.png",
      "images/image_1.png",
      "images/image_2.png"
    ],
    colors: [
      {
        name: "زيتي غامق",
        hex: "#3D4A30",
        swatchClass: "bg-olive-badge",
        image: "images/image_4.png",
        imgVariantClass: ""
      },
      {
        name: "أسود فحمي",
        hex: "#0F1115",
        swatchClass: "bg-obsidian",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-black"
      },
      {
        name: "أبيض نقي",
        hex: "#FFFFFF",
        swatchClass: "bg-pure-white",
        image: "images/image_3.png",
        imgVariantClass: "img-variant-white"
      },
      {
        name: "أحمر داكن",
        hex: "#9E1B32",
        swatchClass: "bg-crimson-accent",
        image: "images/image_2.png",
        imgVariantClass: "img-variant-crimson"
      }
    ]
  },

  // ======================== 2. قسم الشورتات المخططة جانبياً ========================
  {
    id: "arkan-striped-white",
    sku: "ARK-SHT-01",
    name: "شورت أركان المخطط — خط أبيض",
    subtitle: "أسود فحمي مع شريط جانبي مزدوج (أبيض وبيج) وجيوب بسحاب خفي",
    description:
      "شورت رياضي فاخر بخطوط جانبية منسوجة بدقة عالية وتباين بصري حاد بين الأسود الفحمي والأبيض والبيج. مزود بجيوب جانبية بسحاب مخفي لحفظ الهاتف والمفاتيح أثناء التمرين.",
    price: 780,
    oldPrice: 920,
    category: "shorts",
    gender: "mens",
    isNew: false,
    featuredSection: "shorts",
    sortOrder: 4,
    badge: "الأكثر طلباً",
    badgeTone: "crimson",
    fabric: "نسيج 4-Way Stretch خفيف ومقاوم للتجعد",
    fitType: "Above-Knee 7 Inch — طول مثالي لحرية الحركة",
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "M",
    stock: 50,
    completeLookId: "arkan-pro-tee",
    image: "images/image_5.png",
    gallery: [
      "images/image_5.png",
      "images/image_4.png",
      "images/image_1.png"
    ],
    colors: [
      {
        name: "أسود / خط أبيض",
        hex: "#0F1115",
        swatchClass: "swatch-striped-black-white",
        image: "images/image_5.png",
        imgVariantClass: ""
      },
      {
        name: "أسود / خط بيج",
        hex: "#D4C5B4",
        swatchClass: "swatch-striped-black-beige",
        image: "images/image_5.png",
        imgVariantClass: ""
      }
    ]
  },
  {
    id: "sand-striped-beige",
    sku: "ARK-SHT-02",
    name: "شورت ساند المخطط — خط بيج",
    subtitle: "نسيج مرن خفيف مع بطانة داخلية مريحة وخياطة مزدوجة مقواة",
    description:
      "مصمم للتمارين الثقيلة والاسكوات بفضل الخياطة المزدوجة المقواة والشريط الجانبي باللون البيج الرملي مع الأسود، وخصر مطاطي محكم برباط داخلي معدني الأطراف.",
    price: 820,
    oldPrice: null,
    category: "shorts",
    gender: "mens",
    isNew: true,
    featuredSection: "shorts",
    sortOrder: 5,
    badge: "جديد",
    badgeTone: "olive",
    fabric: "٩٠٪ بوليستر منسوج ناعم · ١٠٪ سباندكس ببطانة شبكية",
    fitType: "Athletic Tapered — خصر مريح برباط مخصص",
    sizes: ["S", "M", "L", "XL"],
    defaultSize: "L",
    stock: 31,
    completeLookId: "sand-street-tee",
    image: "images/image_5.png",
    gallery: [
      "images/image_5.png",
      "images/image_4.png"
    ],
    colors: [
      {
        name: "بيج / خط أسود",
        hex: "#EAE0D5",
        swatchClass: "swatch-striped-beige-black",
        image: "images/image_5.png",
        imgVariantClass: ""
      },
      {
        name: "أبيض / خط أسود",
        hex: "#FFFFFF",
        swatchClass: "swatch-striped-white-black",
        image: "images/image_5.png",
        imgVariantClass: "img-variant-white"
      }
    ]
  },

  // ======================== 3. قسم الاستريتشات والملابس الضاغطة ========================
  {
    id: "sculpt-leggings-womens",
    sku: "ARK-LEG-01",
    name: "ليجنز سكالبت الضاغط عالي الخصر",
    subtitle: "درجة الدعم: عالي (٥/٥) · مرونة رباعية · غير شفاف Squat-Proof",
    description:
      "استريتش حريمي نحتي عالي الخصر يمنح ثباتاً كاملاً ودعماً متدرجاً بدون أي شفافية أثناء تمارين الإطالة والاسكوات، مع ملمس حريري مطفي يمتص الرطوبة فوراً.",
    price: 1150,
    oldPrice: 1320,
    category: "leggings",
    gender: "womens",
    isNew: false,
    featuredSection: "leggings",
    sortOrder: 6,
    badge: "دعم عالي · Squat-Proof",
    badgeTone: "crimson",
    fabric: "٧٤٪ نايلون سكالبت غير لامع · ٢٦٪ لايكرا أصلية",
    fitType: "High-Waist Sculpt — خصر عالٍ داعم",
    compressionLevel: 5,
    flexibilityLevel: 5,
    sizes: ["XS", "S", "M", "L", "XL"],
    defaultSize: "M",
    stock: 39,
    completeLookId: "sand-street-tee",
    image: "images/image_6.png",
    gallery: [
      "images/image_6.png",
      "images/image_1.png"
    ],
    colors: [
      {
        name: "أسود فحمي",
        hex: "#0F1115",
        swatchClass: "bg-obsidian",
        image: "images/image_6.png",
        imgVariantClass: ""
      },
      {
        name: "زيتي غامق",
        hex: "#3D4A30",
        swatchClass: "bg-olive-badge",
        image: "images/image_1.png",
        imgVariantClass: ""
      }
    ]
  },
  {
    id: "aero-womens-striped-set",
    sku: "ARK-LEG-02",
    name: "استريتش أيرو المخطط + توب رياضي",
    subtitle: "درجة الدعم: عالي (٥/٥) · خطوط جانبية بيضاء انسيابية",
    description:
      "إطلالة نسائية رياضية متكاملة تجمع بين الاستريتش الضاغط المزود بشريط جانبي أبيض يبرز انسيابية الحركة وتوب رياضي داعم بلون زيتي غامق أو أسود فحمي.",
    price: 1390,
    oldPrice: 1580,
    category: "leggings",
    gender: "womens",
    isNew: true,
    featuredSection: "leggings",
    sortOrder: 7,
    badge: "وصلنا حديثاً",
    badgeTone: "olive",
    fabric: "٧٨٪ نايلون تبريد فائق · ٢٢٪ إيلاستين رباعي التمدد",
    fitType: "Performance Contour — ثبات فائق أثناء الجري",
    compressionLevel: 5,
    flexibilityLevel: 5,
    sizes: ["XS", "S", "M", "L"],
    defaultSize: "S",
    stock: 22,
    completeLookId: "sand-striped-beige",
    image: "images/image_1.png",
    gallery: [
      "images/image_1.png",
      "images/image_6.png"
    ],
    colors: [
      {
        name: "زيتي وأسود مخطط",
        hex: "#3D4A30",
        swatchClass: "bg-olive-badge",
        image: "images/image_1.png",
        imgVariantClass: ""
      },
      {
        name: "أسود فحمي كامل",
        hex: "#0F1115",
        swatchClass: "bg-obsidian",
        image: "images/image_6.png",
        imgVariantClass: ""
      }
    ]
  },
  {
    id: "pro-mens-compression-tights",
    sku: "ARK-LEG-03",
    name: "استريتش كومبريشن شبابي للتمارين",
    subtitle: "درجة الدعم: متوسط-عالي (٤/٥) · مثالي تحت الشورت أو منفرداً",
    description:
      "استريتش ضاغط للشباب مصمم لتنشيط الدورة الدموية وتقليل إجهاد عضلات الساقين أثناء الجري وتمارين الكروس فيت، بتفاصيل جانبية متباينة وخياطة مقواة.",
    price: 960,
    oldPrice: null,
    category: "leggings",
    gender: "mens",
    isNew: true,
    featuredSection: "leggings",
    sortOrder: 8,
    badge: "أداء احترافي",
    badgeTone: "crimson",
    fabric: "٨٠٪ بوليستر ضاغط · ٢٠٪ سباندكس رياضي",
    fitType: "Base-Layer Compression — طبقة ضاغطة خفيفة",
    compressionLevel: 4,
    flexibilityLevel: 5,
    sizes: ["S", "M", "L", "XL", "XXL"],
    defaultSize: "L",
    stock: 27,
    completeLookId: "arkan-pro-tee",
    image: "images/image_1.png",
    gallery: [
      "images/image_1.png",
      "images/image_4.png"
    ],
    colors: [
      {
        name: "أسود / خط أبيض",
        hex: "#0F1115",
        swatchClass: "swatch-striped-black-white",
        image: "images/image_1.png",
        imgVariantClass: ""
      },
      {
        name: "أسود فحمي",
        hex: "#1A1D24",
        swatchClass: "bg-charcoal-slate",
        image: "images/image_4.png",
        imgVariantClass: ""
      }
    ]
  }
];
