/**
 * VELORA — Product Catalog, Metadata & Pricing Helpers
 * Defines the complete 27-piece collection, promo rules, and formatting helpers.
 */
(function (global) {
  'use strict';

  const VELORA = global.VELORA = global.VELORA || {};

  VELORA.COLOR_HEX = {
    Black: '#171717',
    White: '#F7F6F2',
    Grey: '#8D8F94',
    Navy: '#1D2939',
    Olive: '#555D47',
    Beige: '#D8C7B0',
    Blue: '#3B658E',
    Denim: '#2C435E',
    Camel: '#C19A6B',
    Rose: '#C98E92',
    Sage: '#8B9A83',
    Wine: '#6D2434',
    Brown: '#5C3D2E'
  };

  VELORA.CATEGORIES = {
    all: { id: 'all', label: 'All Pieces', subtitle: 'Complete VELORA Autumn / Winter 2026 Wardrobe' },
    men: { id: 'men', label: "Men's Clothing", subtitle: 'Tailored staples & relaxed everyday layers' },
    women: { id: 'women', label: "Women's Clothing", subtitle: 'Fluid silhouettes & refined essentials' },
    winter: { id: 'winter', label: 'Winter Collection', subtitle: 'Insulated outerwear & heavyweight knits' },
    accessories: { id: 'accessories', label: 'Accessories', subtitle: 'Finishing touches crafted to endure' }
  };

  VELORA.PROMOS = {
    VELORA10: { code: 'VELORA10', type: 'percent', value: 10, label: '10% Off First Order' },
    WINTER15: { code: 'WINTER15', type: 'percent', value: 15, label: '15% Winter Exclusive' },
    WELCOME500: { code: 'WELCOME500', type: 'flat', value: 500, label: 'PKR 500 Off' }
  };

  VELORA.SHIPPING = {
    freeThreshold: 8000,
    flatRate: 350
  };

  VELORA.SIZE_GUIDE = [
    { size: 'S', chest: '36–38"', waist: '29–31"', length: '27.5"' },
    { size: 'M', chest: '38–40"', waist: '31–33"', length: '28.5"' },
    { size: 'L', chest: '40–42"', waist: '33–35"', length: '29.5"' },
    { size: 'XL', chest: '42–44"', waist: '35–37"', length: '30.5"' },
    { size: 'XXL', chest: '44–46"', waist: '37–39"', length: '31.5"' }
  ];

  const STD_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
  const ONE_SIZE = ['One Size'];

  VELORA.PRODUCTS = [
    // Men's Clothing (8)
    {
      id: 'men-tshirt',
      name: 'Premium T-Shirt',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 1990,
      description: 'Soft combed cotton, relaxed everyday fit.',
      sizes: STD_SIZES,
      colors: ['Black', 'White', 'Grey'],
      image: 'images/men/tshirt.jpg',
      badge: 'Essential',
      trending: false,
      fabric: '100% Combed Ring-Spun Cotton (220 GSM)',
      fit: 'Relaxed Tailored Fit',
      care: 'Machine wash cold inside out, dry flat'
    },
    {
      id: 'men-polo',
      name: 'Polo Shirt',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 2490,
      description: 'Piqué knit polo with a refined collar.',
      sizes: STD_SIZES,
      colors: ['Navy', 'White'],
      image: 'images/men/polo.jpg',
      badge: '',
      trending: false,
      fabric: 'Breathable Honeycomb Cotton Piqué',
      fit: 'Classic Smart-Casual Fit',
      care: 'Gentle cold wash, steam press'
    },
    {
      id: 'men-casual-shirt',
      name: 'Casual Shirt',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 3290,
      description: 'Breathable weekend shirt in washed cotton.',
      sizes: STD_SIZES,
      colors: ['Olive', 'Beige'],
      image: 'images/men/casual-shirt.jpg',
      badge: '',
      trending: false,
      fabric: 'Garment-Washed Organic Twill Cotton',
      fit: 'Easy Modern Cut',
      care: 'Cold wash, tumble dry low'
    },
    {
      id: 'men-formal-shirt',
      name: 'Formal Shirt',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 3990,
      description: 'Crisp, wrinkle-resistant office essential.',
      sizes: STD_SIZES,
      colors: ['White', 'Blue'],
      image: 'images/men/formal-shirt.jpg',
      badge: 'Signature',
      trending: false,
      fabric: '2-Ply Long-Staple Poplin Weave',
      fit: 'Tailored Silhouette',
      care: 'Machine wash warm, warm iron'
    },
    {
      id: 'men-hoodie',
      name: 'Hoodie',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 4490,
      description: 'Heavyweight fleece with kangaroo pocket.',
      sizes: STD_SIZES,
      colors: ['Grey', 'Black'],
      image: 'images/men/hoodie.jpg',
      badge: 'Bestseller',
      trending: true,
      fabric: '400 GSM Brushed Cotton-Fleece Blend',
      fit: 'Relaxed Drop-Shoulder',
      care: 'Cold wash gentle cycle, line dry'
    },
    {
      id: 'men-sweatshirt',
      name: 'Sweatshirt',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 3790,
      description: 'Cosy crew neck in brushed cotton.',
      sizes: STD_SIZES,
      colors: ['Beige', 'Navy'],
      image: 'images/men/sweatshirt.jpg',
      badge: '',
      trending: false,
      fabric: '360 GSM French Terry Cotton',
      fit: 'Structured Crew Fit',
      care: 'Cold wash, dry flat'
    },
    {
      id: 'men-jeans',
      name: 'Jeans',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 4990,
      description: 'Straight-fit stretch denim, mid rise.',
      sizes: STD_SIZES,
      colors: ['Denim', 'Black'],
      image: 'images/men/jeans.jpg',
      badge: '',
      trending: false,
      fabric: '12.5 oz Comfort-Stretch Selvedge Denim',
      fit: 'Mid-Rise Straight Leg',
      care: 'Wash sparingly inside out in cold water'
    },
    {
      id: 'men-trousers',
      name: 'Trousers',
      category: 'men',
      categoryLabel: "Men's Clothing",
      price: 4290,
      description: 'Tailored chinos with a clean taper.',
      sizes: STD_SIZES,
      colors: ['Camel', 'Black'],
      image: 'images/men/trousers.jpg',
      badge: '',
      trending: false,
      fabric: 'Stretch Sateen Cotton Twill',
      fit: 'Slim Tapered Chino',
      care: 'Cold gentle wash, hang dry'
    },

    // Women's Clothing (8)
    {
      id: 'women-top',
      name: 'Casual Top',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 1890,
      description: 'Lightweight top for easy daily styling.',
      sizes: STD_SIZES,
      colors: ['Rose', 'White'],
      image: 'images/women/top.jpg',
      badge: '',
      trending: false,
      fabric: 'Soft Modal-Cotton Jersey',
      fit: 'Fluid Everyday Fit',
      care: 'Gentle wash cold, steam lightly'
    },
    {
      id: 'women-kurti',
      name: 'Kurti',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 2990,
      description: 'Elegant straight-cut kurti, soft lawn fabric.',
      sizes: STD_SIZES,
      colors: ['Sage', 'Wine'],
      image: 'images/women/kurti.jpg',
      badge: 'Signature',
      trending: false,
      fabric: 'Fine Combed Swiss Lawn',
      fit: 'Straight Editorial Cut',
      care: 'Hand wash or gentle cold cycle'
    },
    {
      id: 'women-dress',
      name: 'Dress',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 5490,
      description: 'Flowing A-line dress for evenings out.',
      sizes: STD_SIZES,
      colors: ['Wine', 'Black'],
      image: 'images/women/dress.jpg',
      badge: 'Bestseller',
      trending: true,
      fabric: 'Draped Crepe Viscose Blend',
      fit: 'Flattering A-Line Silhouette',
      care: 'Dry clean or delicate cold wash'
    },
    {
      id: 'women-western',
      name: 'Western Wear',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 3990,
      description: 'Modern oversized shirt-style layer.',
      sizes: STD_SIZES,
      colors: ['Beige', 'White'],
      image: 'images/women/western.jpg',
      badge: 'New Arrival',
      trending: false,
      fabric: 'Crisp Linen-Cotton Blend',
      fit: 'Relaxed Oversized Fit',
      care: 'Cold wash, medium steam iron'
    },
    {
      id: 'women-coord',
      name: 'Co-Ord Set',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 5990,
      description: 'Matching top and trouser set.',
      sizes: STD_SIZES,
      colors: ['Olive', 'Beige'],
      image: 'images/women/coord.jpg',
      badge: 'New Arrival',
      trending: false,
      fabric: 'Textured Viscose-Linen Two-Piece',
      fit: 'Relaxed Tailored Co-Ord',
      care: 'Cold gentle wash, hang dry'
    },
    {
      id: 'women-sweater',
      name: 'Sweater',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 3990,
      description: 'Warm knit with a flattering drape.',
      sizes: STD_SIZES,
      colors: ['Camel', 'Grey'],
      image: 'images/women/sweater.jpg',
      badge: '',
      trending: false,
      fabric: 'Soft-Touch Merino Acrylic Knit',
      fit: 'Relaxed Drape',
      care: 'Hand wash cold, reshape & dry flat'
    },
    {
      id: 'women-hoodie',
      name: 'Hoodie',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 4290,
      description: 'Relaxed hoodie in plush fleece.',
      sizes: STD_SIZES,
      colors: ['Rose', 'Grey'],
      image: 'images/women/hoodie.jpg',
      badge: '',
      trending: false,
      fabric: '380 GSM Cloud-Brushed Fleece',
      fit: 'Lounging Relaxed Fit',
      care: 'Cold wash inside out, line dry'
    },
    {
      id: 'women-jeans',
      name: 'Jeans',
      category: 'women',
      categoryLabel: "Women's Clothing",
      price: 4790,
      description: 'High-rise, soft stretch denim.',
      sizes: STD_SIZES,
      colors: ['Denim', 'Black'],
      image: 'images/women/jeans.jpg',
      badge: '',
      trending: false,
      fabric: 'Sculpting Cotton-Elastane Denim',
      fit: 'High-Rise Tailored Straight',
      care: 'Cold wash inside out'
    },

    // Winter Collection (6)
    {
      id: 'winter-jacket',
      name: 'Winter Jacket',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 8990,
      description: 'Insulated, wind-resistant outer layer.',
      sizes: STD_SIZES,
      colors: ['Olive', 'Black'],
      image: 'images/winter/jacket.jpg',
      badge: 'Bestseller',
      trending: true,
      fabric: 'Water-Repellent Shell & Thermal Polyfill',
      fit: 'Structured Layering Fit',
      care: 'Spot clean or gentle cold machine wash'
    },
    {
      id: 'winter-sweatshirt',
      name: 'Sweatshirt',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 3990,
      description: 'Thermal-lined sweatshirt for cold days.',
      sizes: STD_SIZES,
      colors: ['Navy', 'Grey'],
      image: 'images/winter/sweatshirt.jpg',
      badge: '',
      trending: false,
      fabric: '420 GSM Heavy Thermal Fleece',
      fit: 'Classic Warm Fit',
      care: 'Cold wash, dry flat'
    },
    {
      id: 'winter-hoodie',
      name: 'Hoodie',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 4690,
      description: 'Double-layer hoodie with warm lining.',
      sizes: STD_SIZES,
      colors: ['Black', 'Grey'],
      image: 'images/winter/hoodie.jpg',
      badge: 'Limited',
      trending: false,
      fabric: 'Double-Lined Shearling-Touch Cotton',
      fit: 'Boxy Streetwear Cut',
      care: 'Cold wash gentle, line dry'
    },
    {
      id: 'winter-woolen-sweater',
      name: 'Woolen Sweater',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 4490,
      description: 'Pure wool-blend knit, cosy and durable.',
      sizes: STD_SIZES,
      colors: ['Brown', 'Beige'],
      image: 'images/winter/woolen-sweater.jpg',
      badge: '',
      trending: false,
      fabric: 'Lambswool & Fine Combed Yarn Blend',
      fit: 'Classic Ribbed Trim Fit',
      care: 'Hand wash cold with wool detergent'
    },
    {
      id: 'winter-cardigan',
      name: 'Cardigan',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 4990,
      description: 'Button-front knit for easy layering.',
      sizes: STD_SIZES,
      colors: ['Grey', 'Camel'],
      image: 'images/winter/cardigan.jpg',
      badge: 'New Arrival',
      trending: false,
      fabric: 'Chunky Cable-Knit Wool Blend',
      fit: 'Relaxed Open-Layer Fit',
      care: 'Hand wash cold, dry flat'
    },
    {
      id: 'winter-coat',
      name: 'Coat',
      category: 'winter',
      categoryLabel: 'Winter Collection',
      price: 12990,
      description: 'Long tailored coat, statement of the season.',
      sizes: STD_SIZES,
      colors: ['Camel', 'Black'],
      image: 'images/winter/coat.jpg',
      badge: 'Signature',
      trending: true,
      fabric: 'Italian-Inspired Brushed Wool Blend, Satin Lined',
      fit: 'Longline Tailored Overcoat',
      care: 'Dry clean only'
    },

    // Accessories (5)
    {
      id: 'acc-cap',
      name: 'Cap',
      category: 'accessories',
      categoryLabel: 'Accessories',
      price: 1290,
      description: 'Structured six-panel cap.',
      sizes: ONE_SIZE,
      colors: ['Black', 'Navy'],
      image: 'images/accessories/cap.jpg',
      badge: '',
      trending: false,
      fabric: 'Heavy Brushed Cotton Twill, Metal Clasp',
      fit: 'Adjustable One Size',
      care: 'Spot clean with damp cloth'
    },
    {
      id: 'acc-belt',
      name: 'Belt',
      category: 'accessories',
      categoryLabel: 'Accessories',
      price: 1790,
      description: 'Genuine-look leather belt, brass buckle.',
      sizes: ONE_SIZE,
      colors: ['Brown', 'Black'],
      image: 'images/accessories/belt.jpg',
      badge: '',
      trending: false,
      fabric: 'Full-Grain Vegan Hide & Brushed Brass',
      fit: 'Fits Waist 28"–40"',
      care: 'Wipe with dry soft cloth'
    },
    {
      id: 'acc-scarf',
      name: 'Scarf',
      category: 'accessories',
      categoryLabel: 'Accessories',
      price: 1590,
      description: 'Soft woven scarf, generous length.',
      sizes: ONE_SIZE,
      colors: ['Wine', 'Grey'],
      image: 'images/accessories/scarf.jpg',
      badge: 'New Arrival',
      trending: false,
      fabric: 'Cashmere-Feel Brushed Viscose Weave',
      fit: '200cm × 70cm Generous Wrap',
      care: 'Hand wash cold, dry flat'
    },
    {
      id: 'acc-bag',
      name: 'Fashion Bag',
      category: 'accessories',
      categoryLabel: 'Accessories',
      price: 4990,
      description: 'Structured handbag with inner pocket.',
      sizes: ONE_SIZE,
      colors: ['Camel', 'Black'],
      image: 'images/accessories/bag.jpg',
      badge: 'Signature',
      trending: false,
      fabric: 'Pebbled Saffiano-Finish Vegan Leather',
      fit: 'Structured Top-Handle + Crossbody Strap',
      care: 'Store in dust bag away from moisture'
    },
    {
      id: 'acc-wallet',
      name: 'Wallet',
      category: 'accessories',
      categoryLabel: 'Accessories',
      price: 1990,
      description: 'Slim wallet with card slots.',
      sizes: ONE_SIZE,
      colors: ['Black', 'Brown'],
      image: 'images/accessories/wallet.jpg',
      badge: '',
      trending: false,
      fabric: 'Matte Grain Leatherette, 8 Card Slots',
      fit: 'Slim Bifold Profile',
      care: 'Wipe clean with dry cloth'
    }
  ];

  VELORA.formatPKR = function (amount) {
    const num = Math.round(Number(amount) || 0);
    return 'PKR ' + num.toLocaleString('en-PK');
  };

  VELORA.getProductById = function (id) {
    return VELORA.PRODUCTS.find(function (p) { return p.id === id; }) || null;
  };
})(window);
