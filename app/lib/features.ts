import type {BrandId} from '~/lib/brands';

/**
 * トップのヒーロー画像から開く特集ページ（/features/<slug>）の中身。
 * 見出し画像はヒーローの同じスライド（brands.ts の heroSlides の feature）を使う。
 *
 * 商品は handle で指定し、表示のたびに Storefront から最新の価格・在庫を取る。
 * 販売チャネルに公開されていない商品や売り切れの商品は出さない。
 * 2026-12-17に canvaswears.com の custom-print コレクション（1,042点）を見て選んだ。
 * テーマ別のShopifyコレクションは無いため、ここで選んでいる。
 * - gift-ball: 販売中のボール全5点（サッカーボールは販売中の商品が無いので載せない。下書きのBZA138-1も載せない）
 * - hula: 既存タグ「hula-dance」の全28点と、ヒーローで奏者が着ているアロハシャツ
 * - 他: ヒーロー画像に写っている服・小物と同じ種類の商品
 */
export interface Feature {
  brand: BrandId;
  title: string;
  /** 見出しの下に出す短い紹介文 */
  lead: string;
  handles: string[];
}

export const FEATURES: Record<string, Feature> = {
  'gift-ball': {
    brand: 'custom-print',
    title: '記念ボールのギフト',
    lead: '卒業や優勝の記念に、名前や日付、チームのロゴを入れたボールを贈れます。バスケットボール、アメフトボール（ラグビーボール型）、野球ボールから選べます。',
    handles: [
      'custom-print-bz26',
      'custom-print-bz25',
      'custom-print-bz24',
      'custom-print-bza51',
      'custom-print-bza168',
    ],
  },
  corporate: {
    brand: 'custom-print',
    title: '会社のロゴで、オリジナルグッズに',
    lead: '会社やお店のロゴを入れて、スタッフのポロシャツやTシャツ、パーカー、ジャケット、キャップ、エプロンを作れます。トートバッグやリュック、社員証ケース、ペンケース、保温ボトル、コースターなど、配る品や記念品にもどうぞ。',
    // 2026-12-17に拡充：Adminで、販売中・CANVASWEARチャネル公開・custom-print コレクション内を確認した商品
    handles: [
      // 上着・トップス
      'custom-print-z72m',
      'custom-print-oh16g',
      'custom-print-hdfs101',
      'custom-print-bz80',
      'custom-print-hdfs063',
      'custom-print-cs',
      'custom-print-bza89',
      'custom-print-hdfs094',
      'custom-print-czb66',
      // キャップ
      'custom-print-byd1b',
      'custom-print-byd2',
      'custom-print-byd3b',
      // エプロン
      'custom-print-r',
      'custom-print-czc9',
      'custom-print-bzj7',
      // バッグ
      'custom-print-bza10',
      'custom-print-bpne5',
      'custom-print-fzh9',
      'custom-print-z87',
      'custom-print-cza71',
      // デスク・身の回り
      'custom-print-hyl5',
      'custom-print-k',
      'custom-print-hyl3',
      // 配る品・記念品
      'custom-print-cz81',
      'custom-print-w',
    ],
  },
  family: {
    brand: 'custom-print',
    title: '家族とペットで、おそろい',
    lead: '同じ柄で、大人の服、子どもの服、ペットのバンダナやパーカーをそろえられます。形は一人ひとり好きなものを選べます。',
    handles: [
      'custom-print-zr19',
      'custom-print-womens-vest-suit-zr18',
      'v-neck-maxi-dress',
      'hawaiian-shirt',
      'custom-print-fz39',
      'custom-print-x8',
      'custom-print-d84',
      'custom-print-d85',
      'custom-print-p45',
      'custom-print-d86',
    ],
  },
  hula: {
    brand: 'custom-print',
    title: 'フラのチームで',
    lead: 'チームの柄で、ステージ用のワンピースやスカート、練習用のウェアを作れます。同じ柄のまま、形は一人ひとり選べます。',
    handles: [
      'custom-print-mermaid-dress-long-sleeve-al15',
      'custom-print-womens-loose-vest-suit-czc88',
      'custom-print-long-sleeve-waist-dress-fz2',
      'custom-print-vneck-long-sleeve-tie-waist-midi-dress-czc24',
      'custom-print-ym13',
      'custom-print-tight-dress-czy17',
      'custom-print-puff-sleeve-tight-skirt-al10',
      'custom-print-czc46',
      'custom-print-ym12',
      'custom-print-zr4',
      'custom-print-sleeveless-roundneck-irregular-skirt-ym15',
      'custom-print-sleeveless-roundneck-patchwork-skirt-ym14',
      'custom-print-womens-vneck-short-sleeve-dress-czc157',
      'custom-print-yoga-suit-hdfs104',
      'custom-print-sleeveless-plus-size-dress-czb91',
      'custom-print-czc71',
      'custom-print-bikini-cover-up-czs1',
      'custom-print-czy48',
      'custom-print-yoga-pants-with-pockets-czc72',
      'custom-print-long-jacket-hdfs100',
      'custom-print-czs5',
      'custom-print-womens-beach-cover-up-czs3',
      'custom-print-czc140',
      'custom-print-ym9',
      'custom-print-womens-long-sleeve-golf-shirt-czc57',
      'custom-print-womens-short-sleeve-golf-shirt-czc58',
      'custom-print-ym10',
      'custom-print-czc44',
      'hawaiian-shirt',
    ],
  },
  wedding: {
    brand: 'custom-print',
    title: '結婚式のおそろいに',
    lead: '結婚式やパーティーで、同じ柄のベストやロングワンピースをそろえられます。',
    handles: [
      'custom-print-zr19',
      'custom-print-womens-vest-suit-zr18',
      'suit-vest-jacket',
      'custom-print-womens-loose-vest-suit-czc88',
      'custom-print-long-sleeve-waist-dress-fz2',
      'v-neck-maxi-dress',
      'womens-off-the-shoulder-dress',
      'custom-print-x10',
      'custom-print-d63',
      'custom-print-vneck-long-sleeve-tie-waist-midi-dress-czc24',
      'custom-print-fz39',
      'custom-print-x8',
    ],
  },
  'shop-uniform': {
    brand: 'custom-print',
    title: 'お店のユニフォームに',
    lead: 'お店の柄やロゴで、アロハシャツ、Tシャツ、ポロシャツ、エプロン、キャップをそろえられます。',
    handles: [
      'hawaiian-shirt',
      'custom-print-az14',
      'custom-print-czy16',
      'custom-print-oh6',
      'custom-print-cs',
      'custom-print-ym16',
      'custom-print-r',
      'custom-print-czc9',
      'custom-print-bzj7',
      'custom-print-byd1b',
    ],
  },
  goods: {
    brand: 'custom-print',
    title: '雑貨も同じ柄で',
    lead: '服と同じ柄で、クッションカバー、ビーチタオル、ポーチ、トートバッグも作れます。',
    handles: [
      'throw-pillow-case',
      'custom-print-z10',
      'custom-print-bz16',
      'custom-print-gt',
      'custom-print-z8',
      'custom-print-cz3',
      'custom-print-d77',
      'custom-print-bza10',
      'custom-print-bzf26',
      'custom-print-bpne5',
    ],
  },
};

/** handle の一覧を1回の問い合わせで取るクエリを作る（handleは変数で渡す） */
export function buildFeatureProductsQuery(count: number, fragment: string): string {
  const vars = Array.from({length: count}, (_, i) => `$h${i}: String!`).join(', ');
  const fields = Array.from(
    {length: count},
    (_, i) => `p${i}: product(handle: $h${i}) { ...ProductCard availableForSale }`,
  ).join('\n    ');
  return `#graphql
  query FeatureProducts($country: CountryCode, $language: LanguageCode, ${vars})
  @inContext(country: $country, language: $language) {
    ${fields}
  }
  ${fragment}
`;
}
