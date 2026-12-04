import type { LocalizedText, Recipe, SeasonalCollection } from '@/types';

const q = (tk: string, ru: string, en: string): LocalizedText => ({ tk, ru, en });

export const recipes: Recipe[] = [
  {
    id: 'r-panzanella', slug: 'tomato-panzanella', image: 'images/recipes/panzanella.webp', minutes: 20, servings: 4, difficulty: 'easy',
    title: q('Pomidorly panzanella salaty', 'Панцанелла с томатами', 'Tomato Panzanella'),
    summary: q(
      'Gytyrdaýan turş hamyrly çörek, bişen pomidorlar we ak peýnir bilen tomusky italýan salaty.',
      'Летний итальянский салат с хрустящим хлебом на закваске, спелыми томатами и брынзой.',
      'A summery Italian salad of crisp sourdough, ripe tomatoes and feta.',
    ),
    ingredients: [
      { productId: 'p-tomatoes', quantity: 1, note: q('800 g', '800 г', '800 g') },
      { productId: 'p-cucumbers', quantity: 1, note: q('2 sany', '2 шт', '2 pcs') },
      { productId: 'p-red-onions', quantity: 1, note: q('1 sany', '1 шт', '1 pc') },
      { productId: 'p-sourdough', quantity: 1, note: q('½ çörek', '½ буханки', '½ loaf') },
      { productId: 'p-feta', quantity: 1, note: q('150 g', '150 г', '150 g') },
      { productId: 'p-olive-oil', quantity: 1, note: q('4 nahar çemçesi', '4 ст. л.', '4 tbsp') },
    ],
    pantry: [q('Duz we gara burç', 'Соль и чёрный перец', 'Salt and black pepper'), q('Reýhan', 'Базилик', 'Fresh basil'), q('Şerap sirkesi', 'Винный уксус', 'Red wine vinegar')],
    steps: [
      q('Çöregi iri böleklere bölüň, zeýtun ýagy bilen garyp, peçde 200 °C-da 8 minut gytyrdadyň.', 'Нарежьте хлеб крупными кусками, сбрызните маслом и подсушите в духовке при 200 °C 8 минут.', 'Tear the bread into chunks, toss with oil and toast at 200 °C for 8 minutes.'),
      q('Pomidorlary we hyýarlary dogrannyň, sogany inçejik halkalara bölüň.', 'Нарежьте томаты и огурцы, лук — тонкими кольцами.', 'Chop the tomatoes and cucumbers; slice the onion thinly.'),
      q('Zeýtun ýagy, sirke, duz we burçdan sous taýýarlaň.', 'Смешайте масло, уксус, соль и перец для заправки.', 'Whisk oil, vinegar, salt and pepper into a dressing.'),
      q('Ähli zatlary garyň, 10 minut goýuň we ak peýnir hem reýhan bilen bezäň.', 'Соедините всё, дайте настояться 10 минут и подайте с брынзой и базиликом.', 'Toss everything, rest for 10 minutes and finish with feta and basil.'),
    ],
  },
  {
    id: 'r-shrimp-spaghetti', slug: 'lemon-prawn-spaghetti', image: 'images/recipes/shrimp-spaghetti.webp', minutes: 25, servings: 4, difficulty: 'easy',
    title: q('Krewetkaly limonly spagetti', 'Спагетти с креветками и лимоном', 'Lemon Prawn Spaghetti'),
    summary: q(
      'Sarymsak, limon we pomidor bilen çalt taýýarlanýan, ýeňil we hoşboý makaron.',
      'Быстрая и ароматная паста с чесноком, лимоном и томатами.',
      'A quick, bright pasta with garlic, lemon and blistered tomatoes.',
    ),
    ingredients: [
      { productId: 'p-spaghetti', quantity: 1, note: q('400 g', '400 г', '400 g') },
      { productId: 'p-king-prawns', quantity: 1, note: q('500 g', '500 г', '500 g') },
      { productId: 'p-tomatoes', quantity: 1, note: q('300 g', '300 г', '300 g') },
      { productId: 'p-lemons', quantity: 1, note: q('1 sany', '1 шт', '1 pc') },
      { productId: 'p-butter', quantity: 1, note: q('40 g', '40 г', '40 g') },
      { productId: 'p-olive-oil', quantity: 1, note: q('3 nahar çemçesi', '3 ст. л.', '3 tbsp') },
    ],
    pantry: [q('Sarymsak', 'Чеснок', 'Garlic'), q('Ajy burç', 'Хлопья чили', 'Chilli flakes'), q('Petruşka', 'Петрушка', 'Parsley')],
    steps: [
      q('Spagettini duzly suwda al dente bolýança gaýnadyň.', 'Отварите спагетти в подсоленной воде до состояния al dente.', 'Cook the spaghetti in salted water until al dente.'),
      q('Tabada ýag bilen sarymsagy we ajy burçy 1 minut gowuryň.', 'Обжарьте чеснок и чили на масле 1 минуту.', 'Sizzle the garlic and chilli in oil for a minute.'),
      q('Pomidorlary we krewetkalary goşup, 3–4 minut bişiriň.', 'Добавьте томаты и креветки, готовьте 3–4 минуты.', 'Add the tomatoes and prawns; cook for 3–4 minutes.'),
      q('Makarony, sary ýagy, limon suwuny we gabygyny goşup garyň.', 'Добавьте пасту, сливочное масло, сок и цедру лимона, перемешайте.', 'Toss in the pasta, butter, lemon juice and zest.'),
    ],
  },
  {
    id: 'r-avocado-toast', slug: 'avocado-egg-toast', image: 'images/recipes/avocado-toast.webp', minutes: 15, servings: 2, difficulty: 'easy',
    title: q('Awokadoly we ýumurtgaly tost', 'Тост с авокадо и яйцом пашот', 'Avocado & Poached Egg Toast'),
    summary: q(
      'Turş hamyrly çörek, ezilen awokado we ýumşak ýumurtga bilen doýumly ertirlik.',
      'Сытный завтрак: хлеб на закваске, авокадо и яйцо пашот.',
      'A satisfying breakfast of sourdough, smashed avocado and a soft egg.',
    ),
    ingredients: [
      { productId: 'p-sourdough', quantity: 1, note: q('4 dilim', '4 ломтика', '4 slices') },
      { productId: 'p-avocados', quantity: 1, note: q('2 sany', '2 шт', '2 pcs') },
      { productId: 'p-eggs', quantity: 1, note: q('4 sany', '4 шт', '4 pcs') },
      { productId: 'p-spinach', quantity: 1, note: q('1 ujuply', '1 горсть', '1 handful') },
      { productId: 'p-lemons', quantity: 1, note: q('½ sany', '½ шт', '½ pc') },
    ],
    pantry: [q('Duz we burç', 'Соль и перец', 'Salt and pepper'), q('Ajy burç', 'Хлопья чили', 'Chilli flakes')],
    steps: [
      q('Çöregi tostlaň.', 'Подсушите хлеб в тостере.', 'Toast the bread.'),
      q('Awokadony limon suwy, duz we burç bilen eziň.', 'Разомните авокадо с лимонным соком, солью и перцем.', 'Mash the avocado with lemon juice, salt and pepper.'),
      q('Ýumurtgalary ýuwaşjadan gaýnaýan suwda 3 minut bişiriň.', 'Сварите яйца пашот в слабо кипящей воде 3 минуты.', 'Poach the eggs in barely simmering water for 3 minutes.'),
      q('Tostuň üstüne ysmanak, awokado we ýumurtga goýuň.', 'Выложите на тост шпинат, авокадо и яйцо.', 'Top the toast with spinach, avocado and the egg.'),
    ],
  },
  {
    id: 'r-berry-pancakes', slug: 'strawberry-honey-pancakes', image: 'images/recipes/berry-pancakes.webp', minutes: 30, servings: 4, difficulty: 'easy',
    title: q('Ýertudanaly we bally pankeýkler', 'Панкейки с клубникой и мёдом', 'Strawberry & Honey Pancakes'),
    summary: q(
      'Dag baly we täze ýertudana bilen ýumşak, gabarylan pankeýkler — dynç günleriň ertirligi.',
      'Пышные панкейки с горным мёдом и свежей клубникой — завтрак выходного дня.',
      'Fluffy pancakes with mountain honey and fresh strawberries — a weekend breakfast.',
    ),
    ingredients: [
      { productId: 'p-flour', quantity: 1, note: q('250 g', '250 г', '250 g') },
      { productId: 'p-farm-milk', quantity: 1, note: q('300 ml', '300 мл', '300 ml') },
      { productId: 'p-eggs', quantity: 1, note: q('2 sany', '2 шт', '2 pcs') },
      { productId: 'p-butter', quantity: 1, note: q('50 g', '50 г', '50 g') },
      { productId: 'p-strawberries', quantity: 1, note: q('250 g', '250 г', '250 g') },
      { productId: 'p-mountain-honey', quantity: 1, note: q('4 nahar çemçesi', '4 ст. л.', '4 tbsp') },
    ],
    pantry: [q('Çörek tozy', 'Разрыхлитель', 'Baking powder'), q('Şeker', 'Сахар', 'Sugar'), q('Bir çümmük duz', 'Щепотка соли', 'A pinch of salt')],
    steps: [
      q('Uny, çörek tozuny, şekeri we duzy garyň.', 'Смешайте муку, разрыхлитель, сахар и соль.', 'Mix the flour, baking powder, sugar and salt.'),
      q('Süýdi, ýumurtgalary we eredilen ýagy goşup, ýumşak hamyr ýugruň.', 'Добавьте молоко, яйца и растопленное масло, замесите гладкое тесто.', 'Whisk in the milk, eggs and melted butter to a smooth batter.'),
      q('Gyzgyn tabada her tarapyny 2 minutdan bişiriň.', 'Жарьте на разогретой сковороде по 2 минуты с каждой стороны.', 'Cook on a hot pan for 2 minutes per side.'),
      q('Ýertudana we bal bilen hödürläň.', 'Подавайте с клубникой и мёдом.', 'Serve with strawberries and honey.'),
    ],
  },
  {
    id: 'r-lemon-salmon', slug: 'lemon-butter-salmon', image: 'images/recipes/lemon-salmon.webp', minutes: 35, servings: 2, difficulty: 'medium',
    title: q('Limonly ýag sousundaky losos', 'Лосось в лимонно-сливочном соусе', 'Lemon Butter Salmon'),
    summary: q(
      'Gytyrdaýan derili losos, brokkoli we peçde bişirilen kartoşka bilen.',
      'Лосось с хрустящей корочкой, брокколи и запечённый картофель.',
      'Crisp-skinned salmon with broccoli and roast potatoes.',
    ),
    ingredients: [
      { productId: 'p-salmon-fillet', quantity: 1, note: q('400 g', '400 г', '400 g') },
      { productId: 'p-potatoes', quantity: 1, note: q('500 g', '500 г', '500 g') },
      { productId: 'p-broccoli', quantity: 1, note: q('1 baş', '1 кочан', '1 head') },
      { productId: 'p-lemons', quantity: 1, note: q('1 sany', '1 шт', '1 pc') },
      { productId: 'p-butter', quantity: 1, note: q('40 g', '40 г', '40 g') },
    ],
    pantry: [q('Sarymsak', 'Чеснок', 'Garlic'), q('Şüweüt', 'Укроп', 'Dill'), q('Duz', 'Соль', 'Salt')],
    steps: [
      q('Kartoşkany dilimläp, ýag bilen 200 °C-da 25 minut bişiriň.', 'Нарежьте картофель дольками и запекайте с маслом при 200 °C 25 минут.', 'Cut the potatoes into wedges and roast with oil at 200 °C for 25 minutes.'),
      q('Lososy derisi aşak bolup, tabada 4 minut gowuryň, soň öwrüp 2 minut bişiriň.', 'Обжарьте лосося кожей вниз 4 минуты, переверните и готовьте ещё 2 минуты.', 'Sear the salmon skin-side down for 4 minutes, flip and cook for 2 more.'),
      q('Brokkolini buga 4 minut bişiriň.', 'Приготовьте брокколи на пару 4 минуты.', 'Steam the broccoli for 4 minutes.'),
      q('Sary ýagy limon suwy we sarymsak bilen eredip, lososyň üstüne guýuň.', 'Растопите масло с лимонным соком и чесноком и полейте рыбу.', 'Melt the butter with lemon and garlic and spoon over the fish.'),
    ],
  },
  {
    id: 'r-vegetable-pilaf', slug: 'vegetable-pilaf', image: 'images/recipes/vegetable-pilaf.webp', minutes: 60, servings: 6, difficulty: 'medium',
    title: q('Nohutly gök önüm palowy', 'Овощной плов с нутом', 'Vegetable Pilaf with Chickpeas'),
    summary: q(
      'Käşir, sogan we nohut bilen ýuwaş otda bişirilen, zire bilen hoşboý türkmen palowy.',
      'Туркменский плов с морковью, луком и нутом, томлёный на медленном огне с зирой.',
      'A Turkmen-style pilaf slow-cooked with carrots, onions, chickpeas and cumin.',
    ),
    ingredients: [
      { productId: 'p-basmati-rice', quantity: 1, note: q('500 g', '500 г', '500 g') },
      { productId: 'p-carrots', quantity: 1, note: q('600 g', '600 г', '600 g') },
      { productId: 'p-red-onions', quantity: 1, note: q('2 sany', '2 шт', '2 pcs') },
      { productId: 'p-chickpeas', quantity: 1, note: q('200 g, bir gije ezilen', '200 г, замочить на ночь', '200 g, soaked overnight') },
      { productId: 'p-olive-oil', quantity: 1, note: q('100 ml', '100 мл', '100 ml') },
    ],
    pantry: [q('Zire', 'Зира', 'Cumin seeds'), q('Bütin sarymsak', 'Головка чеснока', 'A whole head of garlic'), q('Duz', 'Соль', 'Salt')],
    steps: [
      q('Gazanda ýagy gyzdyryp, sogany altyn reňkli bolýança gowuryň.', 'Разогрейте масло в казане и обжарьте лук до золотистого цвета.', 'Heat the oil in a heavy pot and fry the onions until golden.'),
      q('Somlap dogralan käşiri goşup, 10 minut gowuryň.', 'Добавьте морковь соломкой и жарьте 10 минут.', 'Add the carrots cut into batons and fry for 10 minutes.'),
      q('Nohudy, zirany, duzy we suwy goşup, 20 minut ýuwaş otda bişiriň.', 'Добавьте нут, зиру, соль и воду, томите 20 минут.', 'Add the chickpeas, cumin, salt and water; simmer for 20 minutes.'),
      q('Ýuwlan tüwini deň ýaýyp, sarymsagy ortasyna basyň we ýapyp 25 minut demläň.', 'Выложите промытый рис ровным слоем, вдавите чеснок и томите под крышкой 25 минут.', 'Spread the rinsed rice on top, press in the garlic and steam, covered, for 25 minutes.'),
    ],
  },
];

export const seasonalCollections: SeasonalCollection[] = [
  {
    season: 'winter', image: 'images/editorial/season-winter.webp',
    title: q('Gyş hasyly', 'Зимний урожай', 'Winter Harvest'),
    subtitle: q('Dekabr — Fewral', 'Декабрь — Февраль', 'December — February'),
    description: q(
      'Sitrus miweler, ýakut narlar, kök gök önümler we ýyly çaý — sowuk günleriň ýylylygy.',
      'Цитрусовые, рубиновые гранаты, корнеплоды и согревающий чай — тепло холодных дней.',
      'Citrus, ruby pomegranates, root vegetables and warming tea — comfort for the cold days.',
    ),
    productIds: ['p-mandarins', 'p-pomegranates', 'p-lemons', 'p-pears', 'p-orange-juice', 'p-carrots', 'p-cabbage', 'p-sourdough', 'p-black-tea', 'p-mountain-honey', 'p-chocolate-truffles', 'p-red-onions'],
  },
  {
    season: 'spring', image: 'images/editorial/season-spring.webp',
    title: q('Bahar täzeligi', 'Весенняя свежесть', 'Spring Greens'),
    subtitle: q('Mart — Maý', 'Март — Май', 'March — May'),
    description: q(
      'Ýaş ýapraklar, ilkinji ýertudana, täze ýumurtga we ýeňil ertirlikler.',
      'Молодая зелень, первая клубника, свежие яйца и лёгкие завтраки.',
      'Young leaves, the first strawberries, fresh eggs and lighter breakfasts.',
    ),
    productIds: ['p-spinach', 'p-strawberries', 'p-broccoli', 'p-cucumbers', 'p-avocados', 'p-eggs', 'p-greek-yogurt', 'p-green-tea'],
  },
  {
    season: 'summer', image: 'images/editorial/season-summer.webp',
    title: q('Tomus bazary', 'Летний базар', 'Summer Market'),
    subtitle: q('Iýun — Awgust', 'Июнь — Август', 'June — August'),
    description: q(
      'Lebap garpyzlary, gün şöhlesinde bişen pomidorlar, grill we sowuk içgiler.',
      'Лебапские арбузы, томаты, созревшие на солнце, гриль и прохладные напитки.',
      'Lebap watermelons, sun-ripened tomatoes, grilling and cool drinks.',
    ),
    productIds: ['p-watermelon', 'p-tomatoes', 'p-bell-peppers', 'p-grill-set', 'p-mint-lemonade', 'p-berry-smoothie', 'p-ice-cream', 'p-berry-popsicles', 'p-strawberry-yogurt'],
  },
  {
    season: 'autumn', image: 'images/editorial/season-autumn.webp',
    title: q('Güýz bagy', 'Осенний сад', 'Autumn Orchard'),
    subtitle: q('Sentýabr — Noýabr', 'Сентябрь — Ноябрь', 'September — November'),
    description: q(
      'Täze ýygnalan almalar, Ahal üzümi, hozlar we ýyly süle ertirlikleri.',
      'Свежие яблоки, ахалский виноград, орехи и тёплые овсяные завтраки.',
      'Freshly picked apples, Ahal grapes, nuts and warm oat breakfasts.',
    ),
    productIds: ['p-red-apples', 'p-grapes', 'p-pears', 'p-pomegranates', 'p-potatoes', 'p-almonds', 'p-rolled-oats', 'p-cookies', 'p-mountain-honey'],
  },
];

export function currentSeason(date = new Date()): SeasonalCollection['season'] {
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}
