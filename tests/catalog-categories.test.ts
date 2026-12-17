/**
 * 詳細カテゴリー（app/lib/catalog-categories.ts）のテスト。
 * 商品名とタグは 2026-12-17 に Shopify Admin で確認した実際の販売商品のもの。
 * 実行: npm test（node --test）
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_ROOTS,
  buildFacets,
  classifyProduct,
  collectionCrumbs,
  matchesKindParam,
  matchesRoot,
  productCrumbs,
  resolveKindParam,
} from '../app/lib/catalog-categories.ts';

const P = {
  // メンズ
  polo: {title: 'カスタムプリント メンズ ポロシャツ | CS', tags: ['CS', 'POD', 'お急ぎ:小', 'カスタムプリント', 'トップス', 'メンズ', '素材:ポリエステル']},
  mensSet: {title: 'カスタムプリント メンズ キューバカラーシャツ＋サーフパンツ セット | HDFS091', tags: ['HDFS091', 'POD', 'お急ぎ:大', 'カスタムプリント', 'トップス', 'ボトムス', 'メンズ', '素材:ポリエステル']},
  mensPajama: {title: 'カスタムプリント メンズ パジャマ セット | P43', tags: ['P43', 'POD', 'お急ぎ:大', 'カスタムプリント', 'メンズ', 'ルームウェア', '動画あり', '素材:ポリエステル']},
  mensTank: {title: 'カスタムプリント メンズ Vネックタンクトップ | OH1', tags: ['OH1', 'POD', 'お急ぎ:小', 'アウター', 'カスタムプリント', 'メンズ', '動画あり', '素材:ポリエステル']},
  mensVest: {title: 'カスタムプリント メンズ テーラードベストジャケット（ポケット付き） | ZR19', tags: ['POD', 'ZR19', 'お急ぎ:大', 'アウター', 'カスタムプリント', 'メンズ', '素材:ポリエステル']},
  // レディース（AZ30は2026-12-17にタグを ユニセックス→レディース に訂正した後の値）
  az30: {title: 'カスタムプリント レディース リゾート2点セット | AZ30', tags: ['お急ぎ:小', 'レディース', '素材:ポリエステル']},
  womensSetup: {title: 'カスタムプリント レディース ハイネック長袖＋ハイウエストワイドパンツ セット | FZ38', tags: ['レディース']},
  golfPlus: {title: 'カスタムプリント ゴルフ トップス＋スカート | BZA120', tags: ['レディース']},
  dress: {title: 'カスタムプリント レディース キャミソールワンピース | AZ19', tags: ['レディース']},
  nightDress: {title: 'カスタムプリント レディース ポケット付きナイトドレス | X14', tags: ['レディース']},
  womensBag: {title: 'カスタムプリント レディースPUハンドバッグ | AZ96W', tags: ['レディース', 'バッグ']},
  // ユニセックス
  uniPolo: {title: 'カスタムプリント 半袖ポロシャツ（レギュラー） | HDFS063', tags: ['HDFS063', 'POD', 'お急ぎ:小', 'カスタムプリント', 'トップス', 'ユニセックス', '素材:ポリエステル']},
  uniSweatSet: {title: 'カスタムプリント スウェット上下セット（230gsm） | HDFS126', tags: ['HDFS126', 'POD', 'お急ぎ:大', 'カスタムプリント', 'ユニセックス', '動画あり', '素材:ポリエステル']},
  uniSneaker: {title: 'カスタムプリント ハイカット キャンバススニーカー（ベロもプリント可） | WK1B', tags: ['POD', 'WK1B', 'お急ぎ:大', 'カスタムプリント', 'シューズ', 'ユニセックス', '素材:EVA']},
  uniHeadband: {title: 'カスタムプリント スポーツヘッドバンド | P9', tags: ['P9', 'お急ぎ:小', 'カスタムプリント', 'スポーツ', 'ユニセックス', '素材:ポリエステル']},
  uniUniform: {title: 'カスタムプリント サッカーユニフォーム 上下セット（ユニセックス）| SOC-U', tags: ['POD', 'カスタムプリント', 'サッカー', 'スポーツ', 'セット', 'ユニセックス', 'ユニフォーム']},
  // 性別のない雑貨
  bagNoGender: {title: 'カスタムプリント トートバッグ | X1', tags: ['バッグ', 'カスタムプリント']},
};

test('メンズのポロシャツは ホーム › メンズ › トップス › ポロシャツ', () => {
  assert.deepEqual(productCrumbs(P.polo.title, P.polo.tags), [
    {label: 'メンズ', to: '/collections/mens'},
    {label: 'トップス', to: '/collections/mens?kind=tops'},
    {label: 'ポロシャツ', to: '/collections/mens?kind=polo'},
  ]);
});

test('女性用セットアップ AZ30 はレディース › セットアップ（メンズ・ユニセックスに置かない）', () => {
  assert.deepEqual(productCrumbs(P.az30.title, P.az30.tags), [
    {label: 'レディース', to: '/collections/womens'},
    {label: 'セットアップ', to: '/collections/womens?kind=setup'},
  ]);
  const mens = CATEGORY_ROOTS.find((r) => r.handle === 'mens')!;
  assert.equal(matchesRoot(mens, P.az30.tags), false);
});

test('訂正前の AZ30（タグがユニセックス）は、商品名と食い違うので性別の入口を使わない', () => {
  const before = ['お急ぎ:小', 'ユニセックス', '素材:ポリエステル'];
  assert.deepEqual(productCrumbs(P.az30.title, before), []);
});

test('「レディース」の中の文字で性別を判定しない（タグの完全一致）', () => {
  const mens = CATEGORY_ROOTS.find((r) => r.handle === 'mens')!;
  assert.equal(matchesRoot(mens, ['レディース']), false);
  assert.equal(matchesRoot(mens, ['womens']), false);
  assert.equal(matchesRoot(mens, ['メンズ']), true);
});

test('ユニセックス商品は一括除外せず、メンズ一覧の条件にも入り、パンくずはユニセックス', () => {
  const mens = CATEGORY_ROOTS.find((r) => r.handle === 'mens')!;
  assert.equal(matchesRoot(mens, P.uniPolo.tags), true);
  assert.deepEqual(productCrumbs(P.uniPolo.title, P.uniPolo.tags), [
    {label: 'ユニセックス', to: '/collections/unisex'},
    {label: 'トップス', to: '/collections/unisex?kind=tops'},
    {label: 'ポロシャツ', to: '/collections/unisex?kind=polo'},
  ]);
});

test('深さは商品の種類に合わせる', () => {
  // 細かい種類が無いもの：ユニセックス › セットアップ
  assert.deepEqual(productCrumbs(P.uniSweatSet.title, P.uniSweatSet.tags).map((c) => c.label), ['ユニセックス', 'セットアップ']);
  // シューズ
  assert.deepEqual(productCrumbs(P.uniSneaker.title, P.uniSneaker.tags).map((c) => c.label), ['ユニセックス', 'シューズ', 'スニーカー']);
  // 種類の分からない小物は性別までで止める
  assert.deepEqual(productCrumbs(P.uniHeadband.title, P.uniHeadband.tags).map((c) => c.label), ['ユニセックス']);
  // 性別の無いバッグはバッグのコレクションを入口にし、「バッグ › バッグ」と重ねない
  assert.deepEqual(productCrumbs(P.bagNoGender.title, P.bagNoGender.tags), [{label: 'バッグ', to: '/collections/bags'}]);
});

test('種類の判定：セット・パジャマ・ワンピース・ナイトドレス・タンクトップ・ベスト', () => {
  const g = (p: {title: string; tags: string[]}) => classifyProduct(p.title, p.tags)?.group.slug;
  const k = (p: {title: string; tags: string[]}) => classifyProduct(p.title, p.tags)?.kind?.slug ?? null;
  assert.equal(g(P.mensSet), 'setup'); // サーフパンツを含むが上下セット
  assert.equal(g(P.womensSetup), 'setup');
  assert.equal(g(P.golfPlus), 'setup');
  assert.equal(g(P.mensPajama), 'roomwear'); // パジャマのセットはセットアップに入れない
  assert.equal(k(P.mensPajama), 'pajamas');
  assert.equal(k(P.dress), 'onepiece-dress');
  assert.equal(g(P.nightDress), 'roomwear');
  assert.equal(k(P.mensTank), 'tank'); // 既存タグは「アウター」だが商品名で判定する
  assert.equal(k(P.mensVest), 'vest');
  assert.equal(g(P.uniUniform), 'uniform');
  assert.equal(g(P.womensBag), 'bags');
});

test('?kind= の絞り込みはグループと種類の両方で効き、知らない値は無視する', () => {
  const setup = resolveKindParam('setup')!;
  assert.equal(matchesKindParam(setup, P.az30.title, P.az30.tags), true);
  assert.equal(matchesKindParam(setup, P.polo.title, P.polo.tags), false);
  const polo = resolveKindParam('polo')!;
  assert.equal(matchesKindParam(polo, P.uniPolo.title, P.uniPolo.tags), true);
  assert.equal(resolveKindParam('made-up'), null);
});

test('コレクションのパンくず', () => {
  assert.deepEqual(collectionCrumbs('mens', 'メンズ', null), [{label: 'メンズ'}]);
  assert.deepEqual(collectionCrumbs('mens', 'メンズ', resolveKindParam('polo')), [
    {label: 'メンズ', to: '/collections/mens'},
    {label: 'トップス', to: '/collections/mens?kind=tops'},
    {label: 'ポロシャツ'},
  ]);
  assert.deepEqual(collectionCrumbs('womens', 'レディース', resolveKindParam('setup')), [
    {label: 'レディース', to: '/collections/womens'},
    {label: 'セットアップ'},
  ]);
  assert.deepEqual(collectionCrumbs('shoes', 'シューズ', resolveKindParam('sneakers')), [
    {label: 'シューズ', to: '/collections/shoes'},
    {label: 'スニーカー'},
  ]);
});

test('絞り込みの候補は実際に商品があるものだけ', () => {
  const facets = buildFacets([P.polo, P.uniPolo, P.mensSet, P.uniHeadband]);
  assert.deepEqual(
    facets.map((f) => [f.group.slug, f.count, f.kinds.map((k) => [k.kind.slug, k.count])]),
    [
      ['setup', 1, []],
      ['tops', 2, [['polo', 2]]],
    ],
  );
});
