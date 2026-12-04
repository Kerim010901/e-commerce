import type { Brand, Category } from '@/types';

const img = (slug: string) => `images/categories/${slug}.webp`;

export const seedCategories: Category[] = [
  {
    id: 'cat-fruits', slug: 'fruits', sortOrder: 1, image: img('fruits'),
    name: { tk: 'Miweler', ru: 'Фрукты', en: 'Fruits' },
    description: {
      tk: 'Köpetdagyň eteklerinden we ygtybarly bagbanlardan her gün getirilýän möwsümleýin miweler.',
      ru: 'Сезонные фрукты, которые каждый день привозят из предгорий Копетдага и от проверенных садоводов.',
      en: 'Seasonal fruit delivered daily from the Köpetdag foothills and trusted orchard growers.',
    },
    storage: {
      tk: 'Otag temperaturasynda ýa-da sowadyjynyň miwe bölüminde saklaň. Iýmezden öň ýuwuň.',
      ru: 'Храните при комнатной температуре или в фруктовом отделе холодильника. Мойте перед употреблением.',
      en: 'Keep at room temperature or in the fruit drawer of the fridge. Wash before eating.',
    },
  },
  {
    id: 'cat-vegetables', slug: 'vegetables', sortOrder: 2, image: img('vegetables'),
    name: { tk: 'Gök önümler', ru: 'Овощи', en: 'Vegetables' },
    description: {
      tk: 'Ýerli fermalardan şol gün ýygnalan gök önümler we täze otlar.',
      ru: 'Овощи и свежая зелень с местных ферм, собранные в день доставки.',
      en: 'Vegetables and fresh greens from local farms, picked on the day of delivery.',
    },
    storage: {
      tk: 'Sowadyjynyň gök önüm bölüminde +2…+6 °C-da saklaň.',
      ru: 'Храните в овощном отделе холодильника при +2…+6 °C.',
      en: 'Store in the vegetable drawer of the fridge at +2…+6 °C.',
    },
  },
  {
    id: 'cat-dairy', slug: 'dairy-eggs', sortOrder: 3, image: img('dairy-eggs'),
    name: { tk: 'Süýt önümleri we ýumurtga', ru: 'Молочные продукты и яйца', en: 'Dairy & Eggs' },
    description: {
      tk: 'Murgap jülgesiniň fermalaryndan täze süýt, gatyk, peýnir we oba ýumurtgasy.',
      ru: 'Свежее молоко, йогурты, сыры и фермерские яйца с ферм Мургабской долины.',
      en: 'Fresh milk, yogurt, cheese and farm eggs from the Murgap valley dairies.',
    },
    storage: {
      tk: 'Sowadyjyda +2…+6 °C-da saklaň. Açylandan soň 3 günüň dowamynda ulanyň.',
      ru: 'Храните в холодильнике при +2…+6 °C. После вскрытия употребите в течение 3 дней.',
      en: 'Keep refrigerated at +2…+6 °C. Once opened, use within 3 days.',
    },
  },
  {
    id: 'cat-meat', slug: 'meat-poultry', sortOrder: 4, image: img('meat-poultry'),
    name: { tk: 'Et we guş eti', ru: 'Мясо и птица', en: 'Meat & Poultry' },
    description: {
      tk: 'Örüde bakylan mallaryň eti we täze guş eti — her gün kesilip gaplanýar.',
      ru: 'Мясо животных пастбищного откорма и свежая птица — разделываются и упаковываются ежедневно.',
      en: 'Pasture-raised meat and fresh poultry, cut and packed every morning.',
    },
    storage: {
      tk: 'Sowadyjynyň iň sowuk ýerinde 0…+4 °C-da saklaň ýa-da doňduryň.',
      ru: 'Храните в самой холодной зоне холодильника при 0…+4 °C или заморозьте.',
      en: 'Store in the coldest part of the fridge at 0…+4 °C, or freeze.',
    },
  },
  {
    id: 'cat-fish', slug: 'fish-seafood', sortOrder: 5, image: img('fish-seafood'),
    name: { tk: 'Balyk we deňiz önümleri', ru: 'Рыба и морепродукты', en: 'Fish & Seafood' },
    description: {
      tk: 'Hazar deňzinden we ygtybarly balykçylardan buzda getirilýän balyk we deňiz önümleri.',
      ru: 'Рыба и морепродукты с Каспия и от проверенных рыбаков, доставляются на льду.',
      en: 'Fish and seafood from the Caspian and trusted fisheries, delivered on ice.',
    },
    storage: {
      tk: 'Buzly gapda ýa-da 0…+2 °C-da saklaň we 24 sagadyň dowamynda taýýarlaň.',
      ru: 'Храните на льду или при 0…+2 °C и приготовьте в течение 24 часов.',
      en: 'Keep on ice or at 0…+2 °C and cook within 24 hours.',
    },
  },
  {
    id: 'cat-bakery', slug: 'bakery', sortOrder: 6, image: img('bakery'),
    name: { tk: 'Çörek önümleri', ru: 'Выпечка', en: 'Bakery' },
    description: {
      tk: 'Her säher biziň nanhanamyzda bişirilýän turş hamyrly çörekler we süýji önümler.',
      ru: 'Хлеб на закваске и сладкая выпечка, которые каждое утро пекутся в нашей пекарне.',
      en: 'Sourdough loaves and pastries baked every morning in our own bakery.',
    },
    storage: {
      tk: 'Kagyz haltada otag temperaturasynda saklaň. Uzak saklamak üçin dilimläp doňduryň.',
      ru: 'Храните в бумажном пакете при комнатной температуре. Для долгого хранения нарежьте и заморозьте.',
      en: 'Keep in a paper bag at room temperature. Slice and freeze for longer storage.',
    },
  },
  {
    id: 'cat-drinks', slug: 'drinks', sortOrder: 7, image: img('drinks'),
    name: { tk: 'Içgiler', ru: 'Напитки', en: 'Drinks' },
    description: {
      tk: 'Täze sykylan şireler, dag çeşme suwy, çaý we kofe.',
      ru: 'Свежевыжатые соки, горная родниковая вода, чай и кофе.',
      en: 'Freshly pressed juices, mountain spring water, tea and coffee.',
    },
    storage: {
      tk: 'Salkyn we gün düşmeýän ýerde saklaň. Täze şireleri sowadyjyda saklaň.',
      ru: 'Храните в прохладном, защищённом от солнца месте. Свежие соки — в холодильнике.',
      en: 'Store in a cool place away from sunlight. Keep fresh juices refrigerated.',
    },
  },
  {
    id: 'cat-snacks', slug: 'snacks-sweets', sortOrder: 8, image: img('snacks-sweets'),
    name: { tk: 'Süýjüler we ýeňil naharlar', ru: 'Снеки и сладости', en: 'Snacks & Sweets' },
    description: {
      tk: 'Hünärmen şokolady, hozlar, dag baly we çaý üçin köke.',
      ru: 'Шоколад ручной работы, орехи, горный мёд и печенье к чаю.',
      en: 'Craft chocolate, nuts, mountain honey and biscuits for tea time.',
    },
    storage: {
      tk: 'Gury we salkyn ýerde +18 °C-dan ýokary bolmadyk temperaturada saklaň.',
      ru: 'Храните в сухом прохладном месте при температуре не выше +18 °C.',
      en: 'Store in a cool, dry place below +18 °C.',
    },
  },
  {
    id: 'cat-grains', slug: 'grains-pasta', sortOrder: 9, image: img('grains-pasta'),
    name: { tk: 'Däneler we makaron', ru: 'Крупы и макароны', en: 'Grains & Pasta' },
    description: {
      tk: 'Tüwi, süle, un, noýbat, makaron we zeýtun ýagy — gündelik aşhana üçin esasy önümler.',
      ru: 'Рис, овсянка, мука, нут, паста и оливковое масло — основа ежедневной кухни.',
      en: 'Rice, oats, flour, chickpeas, pasta and olive oil — the backbone of everyday cooking.',
    },
    storage: {
      tk: 'Açylandan soň berk ýapylýan gapda gury ýerde saklaň.',
      ru: 'После вскрытия храните в плотно закрытой ёмкости в сухом месте.',
      en: 'Once opened, keep in an airtight container in a dry place.',
    },
  },
  {
    id: 'cat-frozen', slug: 'frozen', sortOrder: 10, image: img('frozen'),
    name: { tk: 'Doňdurylan önümler', ru: 'Замороженные продукты', en: 'Frozen Foods' },
    description: {
      tk: 'Doňdurma, öýde taýýarlanan samsa we çalt taýýarlanýan naharlar.',
      ru: 'Мороженое, домашняя самса и быстрые блюда из морозилки.',
      en: 'Ice cream, homemade samsa and quick meals for the freezer.',
    },
    storage: {
      tk: '−18 °C-da saklaň. Eredilenden soň gaýtadan doňdurmaň.',
      ru: 'Храните при −18 °C. Не замораживайте повторно после разморозки.',
      en: 'Store at −18 °C. Do not refreeze once thawed.',
    },
  },
  {
    id: 'cat-household', slug: 'household', sortOrder: 11, image: img('household'),
    name: { tk: 'Öý hojalyk harytlary', ru: 'Товары для дома', en: 'Household Essentials' },
    description: {
      tk: 'Tebigy düzümli arassalaýjy serişdeler, sabyn we gündelik hojalyk harytlary.',
      ru: 'Чистящие средства на натуральной основе, мыло и товары для дома.',
      en: 'Plant-based cleaners, soap and everyday home essentials.',
    },
    storage: {
      tk: 'Çagalaryň elýetmez ýerinde, iýmitden aýry saklaň.',
      ru: 'Храните в недоступном для детей месте, отдельно от продуктов.',
      en: 'Keep out of reach of children and away from food.',
    },
  },
];

export const seedBrands: Brand[] = [
  { id: 'br-fresora', slug: 'fresora-select', name: 'Fresora Select', featured: true,
    origin: { tk: 'Türkmenistan', ru: 'Туркменистан', en: 'Turkmenistan' },
    description: { tk: 'FRESORA-nyň öz saýlan hil belgisi.', ru: 'Собственная марка FRESORA с отборным качеством.', en: 'FRESORA’s own label for hand-picked quality.' } },
  { id: 'br-kopetdag', slug: 'kopetdag-orchards', name: 'Köpetdag Orchards', featured: true,
    origin: { tk: 'Ahal welaýaty', ru: 'Ахалский велаят', en: 'Ahal province' },
    description: { tk: 'Dag eteklerindäki maşgala baglary.', ru: 'Семейные сады в предгорьях.', en: 'Family orchards in the mountain foothills.' } },
  { id: 'br-murgap', slug: 'murgap-dairy', name: 'Murgap Dairy', featured: true,
    origin: { tk: 'Mary welaýaty', ru: 'Марыйский велаят', en: 'Mary province' },
    description: { tk: 'Örüde bakylýan sygyrlaryň süýdünden önümler.', ru: 'Молочные продукты от коров пастбищного содержания.', en: 'Dairy from pasture-grazed herds.' } },
  { id: 'br-caspian', slug: 'caspian-catch', name: 'Caspian Catch', featured: true,
    origin: { tk: 'Balkan welaýaty', ru: 'Балканский велаят', en: 'Balkan province' },
    description: { tk: 'Jogapkärli tutulan balyk we deňiz önümleri.', ru: 'Рыба и морепродукты ответственного вылова.', en: 'Responsibly caught fish and seafood.' } },
  { id: 'br-altyn', slug: 'altyn-bakery', name: 'Altyn Bakery', featured: true,
    origin: { tk: 'Aşgabat', ru: 'Ашхабад', en: 'Ashgabat' },
    description: { tk: 'Turş hamyrly çörekler we fransuz süýji önümleri.', ru: 'Хлеб на закваске и французская выпечка.', en: 'Sourdough breads and French pastry.' } },
  { id: 'br-meadow', slug: 'green-meadow', name: 'Green Meadow', featured: true,
    origin: { tk: 'Daşoguz welaýaty', ru: 'Дашогузский велаят', en: 'Dashoguz province' },
    description: { tk: 'Organiki gök önüm ösdürýän fermalar.', ru: 'Органические овощные фермы.', en: 'Certified organic vegetable farms.' } },
  { id: 'br-spring', slug: 'pure-spring', name: 'Pure Spring', featured: true,
    origin: { tk: 'Köpetdag', ru: 'Копетдаг', en: 'Köpetdag' },
    description: { tk: 'Dag çeşme suwy we täze şireler.', ru: 'Горная родниковая вода и свежие соки.', en: 'Mountain spring water and fresh juices.' } },
  { id: 'br-steppe', slug: 'steppe-farm', name: 'Steppe Farm', featured: true,
    origin: { tk: 'Lebap welaýaty', ru: 'Лебапский велаят', en: 'Lebap province' },
    description: { tk: 'Örüde bakylan mallaryň eti we guş eti.', ru: 'Мясо и птица пастбищного откорма.', en: 'Pasture-raised meat and poultry.' } },
  { id: 'br-terra', slug: 'terra-pantry', name: 'Terra Pantry', featured: false,
    origin: { tk: 'Ýewropa', ru: 'Европа', en: 'Europe' },
    description: { tk: 'Saýlanan däneler, makaron we ýaglar.', ru: 'Отборные крупы, паста и масла.', en: 'Selected grains, pasta and oils.' } },
  { id: 'br-oasis', slug: 'sweet-oasis', name: 'Sweet Oasis', featured: false,
    origin: { tk: 'Türkmenistan', ru: 'Туркменистан', en: 'Turkmenistan' },
    description: { tk: 'Hünärmen şokolady, bal we hozlar.', ru: 'Шоколад ручной работы, мёд и орехи.', en: 'Craft chocolate, honey and nuts.' } },
  { id: 'br-polar', slug: 'polar-fresh', name: 'Polar Fresh', featured: false,
    origin: { tk: 'Türkmenistan', ru: 'Туркменистан', en: 'Turkmenistan' },
    description: { tk: 'Doňdurylan naharlar we doňdurma.', ru: 'Замороженные блюда и мороженое.', en: 'Frozen meals and ice cream.' } },
  { id: 'br-nest', slug: 'clean-nest', name: 'Clean Nest', featured: false,
    origin: { tk: 'Türkiýe', ru: 'Турция', en: 'Türkiye' },
    description: { tk: 'Ösümlik esasly arassalaýjy serişdeler.', ru: 'Чистящие средства на растительной основе.', en: 'Plant-based cleaning products.' } },
];
