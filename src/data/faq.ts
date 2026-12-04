import type { LocalizedText } from '@/types';

export interface FaqGroup {
  id: string;
  title: LocalizedText;
  items: { q: LocalizedText; a: LocalizedText }[];
}

const t = (tk: string, ru: string, en: string): LocalizedText => ({ tk, ru, en });

export const faqGroups: FaqGroup[] = [
  {
    id: 'delivery',
    title: t('Sargyt we eltip bermek', 'Заказ и доставка', 'Orders & delivery'),
    items: [
      {
        q: t('Haýsy şäherlere eltip berýärsiňiz?', 'Куда вы доставляете?', 'Where do you deliver?'),
        a: t(
          'Aşgabat, Arkadag, Änew we Gökdepe şäherlerine eltip berýäris. Salgyňyzy sargyt edeniňizde saýlap bilersiňiz, eltip bermegiň bahasy hem şol ýerde görkezilýär.',
          'Мы доставляем в Ашхабад, Аркадаг, Анев и Гёкдепе. Зону доставки вы выбираете при оформлении заказа — там же отображается стоимость.',
          'We deliver across Ashgabat, Arkadag, Änew and Gökdepe. You choose the delivery zone at checkout, where the fee is shown.',
        ),
      },
      {
        q: t('Eltip bermek näçä durýar?', 'Сколько стоит доставка?', 'How much is delivery?'),
        a: t(
          'Aşgabatda eltip bermek 15 TMT, 150 TMT-den ýokary sargytlar üçin mugt. Beýleki zonalaryň bahasy sargyt sahypasynda görkezilýär.',
          'По Ашхабаду доставка стоит 15 TMT и бесплатна для заказов от 150 TMT. Тарифы других зон указаны при оформлении заказа.',
          'Delivery in Ashgabat is 15 TMT and free for orders over 150 TMT. Fees for other zones are shown at checkout.',
        ),
      },
      {
        q: t('Eltip bermegiň wagtyny saýlap bolýarmy?', 'Можно ли выбрать время доставки?', 'Can I choose a delivery time?'),
        a: t(
          'Hawa. Ýakyn 7 günüň islendik gününi we 3 sagatlyk wagt aralygyny saýlaň. Aşgabatda şol günüň özünde eltip bermek hem elýeterli.',
          'Да. Выберите любой из ближайших 7 дней и трёхчасовой интервал. По Ашхабаду доступна доставка в день заказа.',
          'Yes. Pick any of the next 7 days and a three-hour window. Same-day delivery is available in Ashgabat.',
        ),
      },
      {
        q: t('Sargydymy nädip yzarlap bilerin?', 'Как отследить заказ?', 'How do I track my order?'),
        a: t(
          '«Sargydy yzarlamak» sahypasynda sargyt belgiňizi we telefon belgiňizi giriziň. Hasabyňyza girip, ähli sargytlaryňyzy hem görüp bilersiňiz.',
          'Введите номер заказа и телефон на странице «Отследить заказ». В личном кабинете также видны все ваши заказы.',
          'Enter your order number and phone on the “Track order” page. Signed-in customers can also follow every order from their account.',
        ),
      },
    ],
  },
  {
    id: 'payment',
    title: t('Töleg', 'Оплата', 'Payment'),
    items: [
      {
        q: t('Haýsy töleg usullary elýeterli?', 'Какие способы оплаты доступны?', 'Which payment methods do you accept?'),
        a: t(
          'Eltip berlende nagt ýa-da kuryeriň POS-terminaly arkaly kart bilen töläp bilersiňiz. Onlaýn kart tölegi bank tassyklamasyndan soň hasaba alynýar.',
          'Оплатить можно наличными или картой через POS-терминал курьера при получении. Онлайн-оплата картой засчитывается после подтверждения банка.',
          'Pay in cash or by card on the courier’s POS terminal at delivery. Online card payments are recorded once the bank confirms them.',
        ),
      },
      {
        q: t('Promo kody nädip ulanmaly?', 'Как применить промокод?', 'How do I use a promo code?'),
        a: t(
          'Sebet ýa-da sargyt sahypasynda promo kody giriziň we «Ulan» düwmesine basyň. Arzanladyş jemi bahada derrew görkeziler.',
          'Введите промокод в корзине или при оформлении и нажмите «Применить». Скидка сразу отразится в итоговой сумме.',
          'Enter the code in your cart or at checkout and press “Apply”. The discount shows in the total straight away.',
        ),
      },
    ],
  },
  {
    id: 'freshness',
    title: t('Önümler we täzelik', 'Продукты и свежесть', 'Products & freshness'),
    items: [
      {
        q: t('Önümleriň täzeligine nähili kepil geçýärsiňiz?', 'Как вы гарантируете свежесть?', 'How do you guarantee freshness?'),
        a: t(
          'Her önümiň sahypasynda ýaramlylyk möhleti we saklamak düzgünleri görkezilýär. Gök önümler we miweler sargyt güni ýygnalýar we sowadyjyly ulagda eltilýär.',
          'На странице каждого товара указаны срок годности и условия хранения. Овощи и фрукты собираются в день заказа и доставляются в рефрижераторе.',
          'Every product page shows the best-before date and storage advice. Produce is picked on the day of your order and delivered in chilled vans.',
        ),
      },
      {
        q: t('Haryt gutaran bolsa näme bolýar?', 'Что будет, если товара нет в наличии?', 'What happens if an item is unavailable?'),
        a: t(
          'Sargyt edeniňizde saýlaýarsyňyz: meňzeş haryt bilen çalyşmak, size jaň etmek ýa-da harydy aýyrmak. Önüm sahypasynda hem meňzeş harytlar hödürlenýär.',
          'При оформлении вы выбираете: заменить похожим товаром, позвонить вам или убрать позицию. На странице товара также предлагаются альтернативы.',
          'At checkout you choose: replace with a similar item, call you, or remove it. Product pages also suggest alternatives.',
        ),
      },
      {
        q: t('Harydy yzyna gaýtaryp bolýarmy?', 'Можно ли вернуть товар?', 'Can I return a product?'),
        a: t(
          'Hil talaplaryna laýyk gelmeýän islendik önüm üçin 24 sagadyň dowamynda biziň bilen habarlaşyň — puluňyzy gaýtaryp bereris ýa-da çalyşarys.',
          'Если товар не соответствует качеству, свяжитесь с нами в течение 24 часов — мы вернём деньги или заменим его.',
          'If anything falls short of our standards, contact us within 24 hours and we will refund or replace it.',
        ),
      },
    ],
  },
  {
    id: 'account',
    title: t('Hasap we bonuslar', 'Аккаунт и бонусы', 'Account & rewards'),
    items: [
      {
        q: t('Bonus ballar nähili işleýär?', 'Как работают бонусные баллы?', 'How do loyalty points work?'),
        a: t(
          'Her 1 TMT üçin 1 bal alýarsyňyz. 100 bal 5 TMT arzanladyşa deňdir we sargyt edeniňizde ulanyp bilersiňiz. Täze agzalara 100 bal sowgat.',
          'За каждый 1 TMT вы получаете 1 балл. 100 баллов равны скидке 5 TMT при оформлении заказа. Новым участникам — 100 приветственных баллов.',
          'Earn 1 point for every 1 TMT. 100 points equal 5 TMT off at checkout. New members get 100 welcome points.',
        ),
      },
      {
        q: t('Akylly söwda sanawlary näme?', 'Что такое умные списки покупок?', 'What are smart shopping lists?'),
        a: t(
          'Yzygiderli satyn alýan harytlaryňyzy sanawda saklaň, gaýtalanma ýygylygyny belläň we ähli harytlary bir basyşda sebete goşuň.',
          'Сохраняйте регулярные покупки в списке, задавайте периодичность и добавляйте все товары в корзину одним нажатием.',
          'Save the things you buy regularly, set how often you need them, and add the whole list to your cart in one tap.',
        ),
      },
    ],
  },
];
