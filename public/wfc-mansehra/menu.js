/*
  WFC website settings and menu: the ONE file to edit.

  How to update the menu
  - Each item is one line in WFC_MENU below.
  - id:       short unique name, letters/numbers/hyphens (used for the saved cart, keep it the same once live)
  - category: must be one of WFC_CONFIG.categories
  - name:     what customers see
  - desc:     optional short description ('' for none)
  - price:    number in PKR, e.g. 650. Leave null until WFC confirms it (shows "Price TBC")
  - aiPhoto:  true when the photo is an AI-made demo picture or a free stock demo picture (shows a note in the preview bar)
  - photo:    path to the photo, e.g. 'images/zinger-burger.jpg'. Leave null to show a placeholder
  - group/size: optional, for one item in several sizes (see the pizzas)
  - sample:   true marks an item as a placeholder

  Prices and items come from WFC's menu card (Bat Pall branch prices, confirmed by Hassan on 21 Dec 2026).
  Item photos are cut from that menu card; swap in sharper photos with the same file names.
*/

window.WFC_CONFIG = {
  name: 'Wajidshah Fried Chicken',
  short: 'WFC',
  city: 'Mansehra',
  currency: 'Rs',

  phoneDisplay: '0997-306873',
  phoneTel: '+92997306873',

  whatsappDisplay: '+92 308 8561789',
  whatsappNumber: '923088561789', // international format, digits only, used for wa.me

  instagram: 'wfcmansehra.pk',

  // Home page video: plays muted and repeats on its own (set heroVideoLoop: false to play once
  // with a Replay button instead). Sources are tried in order;
  // if none can play, an animated burger shows instead.
  // wfc-ad.mp4: 33-second cinematic ad (two AI clips made in Canva + blurred ending with the logo).
  heroVideo: ['images/wfc-ad.mp4'],
  heroVideoLoop: true,
  heroPoster: 'images/wfc-ad-poster.jpg',
  heroVideoBackupScript: null, // only loaded if the video file itself can't play

  // PLACEHOLDERS: set these when WFC sends them
  logo: 'images/logo.png',          // full logo (home page and footer)
  logoMark: 'images/logo-mark.png', // small chef-hat mark for the header
  address: null,       // e.g. 'Shop no. 1, Main Road, Mansehra'
  mapEmbedUrl: null,   // Google Maps "Embed a map" src URL
  mapLink: null,       // Google Maps share link for "Open in Google Maps"

  categories: ['Chicken', 'Burgers', 'Pizza', 'Sides']
};

window.WFC_MENU = [
  // Burgers
  { id: 'krunch-burger',        category: 'Burgers', name: 'Krunch Burger',            desc: '',                                                   price: 200,  photo: 'images/krunch-burger.jpg', aiPhoto: true },
  { id: 'krunch-burger-drink',  category: 'Burgers', name: 'Krunch Burger with Drink', desc: 'Krunch burger and a drink',                          price: 265,  photo: 'images/krunch-burger-drink.jpg', aiPhoto: true },
  { id: 'kranchy-combo',        category: 'Burgers', name: 'Kranchy Combo Burger',     desc: 'Combo burger, regular fries and a drink',            price: 350,  photo: 'images/kranchy-combo.jpg', aiPhoto: true },
  { id: 'krunch-chicken-combo', category: 'Burgers', name: 'Krunch Chicken Combo',     desc: 'Crunchy burger, a chicken piece and a drink',        price: 400,  photo: 'images/krunch-chicken-combo.jpg', aiPhoto: true },
  { id: 'mighty-zinger',        category: 'Burgers', name: 'Mighty Zinger',            desc: 'Juicy spicy zinger with cheese, fries and a drink',  price: 460,  photo: 'images/mighty-zinger.jpg', aiPhoto: true },

  // Chicken
  { id: 'chicken-chips',        category: 'Chicken', name: 'Chicken & Chips',          desc: '2 pieces chicken, a dip, fries and a roll',          price: 340,  photo: 'images/chicken-chips.jpg', aiPhoto: true },
  { id: 'twister',              category: 'Chicken', name: 'Twister',                  desc: 'Chicken fillet wrap with pepper mayo, fries and a drink', price: 320, photo: 'images/twister.jpg', aiPhoto: true },
  { id: 'crispy-box',           category: 'Chicken', name: 'Crispy Box',               desc: '2 pieces chicken, fries, a regular drink and salad', price: 495,  photo: 'images/crispy-box.jpg', aiPhoto: true },
  { id: 'crispy-duo-box',       category: 'Chicken', name: 'Crispy Duo Box',           desc: 'Chicken pieces, large fries and 2 regular drinks',   price: 780,  photo: 'images/crispy-duo-box.jpg', aiPhoto: true },
  { id: 'chicky-meal',          category: 'Chicken', name: 'Chicky Meal',              desc: '6 piece nuggets, fries, a drink and salad',          price: 370,  photo: 'images/chicky-meal.jpg', aiPhoto: true },
  { id: 'family-festival-a',    category: 'Chicken', name: 'Family Festival Deal A',   desc: 'Family deal with chicken pieces and zinger burgers', price: 1350, photo: 'images/family-festival.jpg', aiPhoto: true },
  { id: 'family-festival-b',    category: 'Chicken', name: 'Family Festival Deal B',   desc: '4 chicken pieces, 4 zingers, 2 rolls and a 1.5 litre drink', price: 1499, photo: 'images/family-festival-b.jpg', aiPhoto: true },

  // Pizza: items with the same "group" show as one card with a row per size
  { id: 'supreme-s',  category: 'Pizza', group: 'Supreme Pizza',              size: 'Small, 7 inch',   name: 'Supreme Pizza, small 7 inch',              price: 450,  photo: 'images/pizza-supreme.jpg' },
  { id: 'supreme-m',  category: 'Pizza', group: 'Supreme Pizza',              size: 'Medium, 10 inch', name: 'Supreme Pizza, medium 10 inch',            price: 900,  photo: 'images/pizza-supreme.jpg' },
  { id: 'supreme-l',  category: 'Pizza', group: 'Supreme Pizza',              size: 'Large, 13 inch',  name: 'Supreme Pizza, large 13 inch',             price: 1400, photo: 'images/pizza-supreme.jpg' },
  { id: 'tikka-bbq-s',category: 'Pizza', group: 'Chicken Tikka & BBQ Pizza',  size: 'Small, 7 inch',   name: 'Chicken Tikka & BBQ Pizza, small 7 inch',  price: 460,  photo: 'images/pizza-tikka-bbq.jpg' },
  { id: 'tikka-bbq-m',category: 'Pizza', group: 'Chicken Tikka & BBQ Pizza',  size: 'Medium, 10 inch', name: 'Chicken Tikka & BBQ Pizza, medium 10 inch', price: 920, photo: 'images/pizza-tikka-bbq.jpg' },
  { id: 'tikka-bbq-l',category: 'Pizza', group: 'Chicken Tikka & BBQ Pizza',  size: 'Large, 13 inch',  name: 'Chicken Tikka & BBQ Pizza, large 13 inch', price: 1450, photo: 'images/pizza-tikka-bbq.jpg' },
  { id: 'funjeta-s',  category: 'Pizza', group: 'Funjeta Pizza',              size: 'Small, 7 inch',   name: 'Funjeta Pizza, small 7 inch',              price: 430,  photo: 'images/pizza-funjeta.jpg' },
  { id: 'funjeta-m',  category: 'Pizza', group: 'Funjeta Pizza',              size: 'Medium, 10 inch', name: 'Funjeta Pizza, medium 10 inch',            price: 870,  photo: 'images/pizza-funjeta.jpg' },
  { id: 'funjeta-l',  category: 'Pizza', group: 'Funjeta Pizza',              size: 'Large, 13 inch',  name: 'Funjeta Pizza, large 13 inch',             price: 1370, photo: 'images/pizza-funjeta.jpg' },

  // Sides
  { id: 'hot-shots',            category: 'Sides',   name: 'Hot Shots',                desc: '',                                                   price: 300,  photo: 'images/hot-shots.jpg', aiPhoto: true }
];
