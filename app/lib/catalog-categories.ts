/**
 * CANVASWEARS の詳細カテゴリー（パンくず・コレクション内の絞り込み）。
 *
 * ストアには「メンズのトップス」「ポロシャツ」のような種類別コレクションが無い
 * （2026-12-17にAdminで確認）。そこで、
 * - 入口（メンズ・レディースなど）は、Shopifyの既存コレクションと同じ「タグ完全一致」の条件で決め、
 * - その下の種類（トップス › ポロシャツ など）は、販売中の商品名に実際に出てくる語で決める。
 * 種類の語に当たらない商品は、分かる深さまでで止める（推測で細かい種類に入れない）。
 *
 * このファイルはブラウザにも配信されるうえ、tests/ から node --test で直接読み込むので、
 * 他のファイルを import しないこと。
 */

export interface CategoryRoot {
  /** Shopifyのコレクションhandle */
  handle: string;
  label: string;
  /** そのコレクションに入る条件（Shopifyのコレクション条件と同じタグ。どれか1つで入る） */
  tags: string[];
  /** 性別の入口か（性別の入口の下には、服の種類のグループを挟む） */
  gender: boolean;
}

/**
 * 入口にするコレクション。Shopify側の条件（2026-12-17にAdminで確認）と同じタグで判定する。
 * メンズのコレクションは「メンズ」か「ユニセックス」のタグで入るが、
 * ユニセックスの商品はパンくずではユニセックスに置く（メンズ一覧に出ること自体はそのまま）。
 */
export const CATEGORY_ROOTS: CategoryRoot[] = [
  {handle: 'kids', label: 'キッズ・ベビー', tags: ['キッズ', 'ベビー'], gender: true},
  {handle: 'womens', label: 'レディース', tags: ['レディース'], gender: true},
  {handle: 'mens', label: 'メンズ', tags: ['メンズ', 'ユニセックス'], gender: true},
  {handle: 'unisex', label: 'ユニセックス', tags: ['ユニセックス'], gender: true},
  {handle: 'shoes', label: 'シューズ', tags: ['シューズ'], gender: false},
  {handle: 'bags', label: 'バッグ', tags: ['バッグ'], gender: false},
  {handle: 'swimwear', label: '水着', tags: ['水着'], gender: false},
  {handle: 'roomwear', label: 'ルームウェア・パジャマ', tags: ['ルームウェア'], gender: false},
  {
    handle: 'sports',
    label: 'スポーツ・アウトドア',
    tags: ['スポーツ', 'ユニフォーム', 'ヨガ', 'サッカー', '野球', 'バスケットボール'],
    gender: false,
  },
  {handle: 'kitchen', label: 'キッチン・食卓', tags: ['キッチン'], gender: false},
  {handle: 'pet', label: 'ペット', tags: ['ペット'], gender: false},
  {handle: 'goods', label: '雑貨・小物', tags: ['雑貨'], gender: false},
];

export function findRoot(handle: string): CategoryRoot | undefined {
  return CATEGORY_ROOTS.find((r) => r.handle === handle);
}

/** 商品がそのコレクションの条件に当てはまるか（タグの完全一致だけで見る。部分一致はしない） */
export function matchesRoot(root: CategoryRoot, tags: readonly string[]): boolean {
  return root.tags.some((t) => tags.includes(t));
}

export interface CategoryGroup {
  slug: string;
  label: string;
}

export interface CategoryKind {
  slug: string;
  label: string;
  group: string;
}

export const GROUPS: CategoryGroup[] = [
  {slug: 'setup', label: 'セットアップ'},
  {slug: 'onepiece', label: 'ワンピース・オールインワン'},
  {slug: 'tops', label: 'トップス'},
  {slug: 'outer', label: 'アウター'},
  {slug: 'bottoms', label: 'ボトムス'},
  {slug: 'innerwear', label: '下着・インナー'},
  {slug: 'roomwear', label: 'ルームウェア・パジャマ'},
  {slug: 'swimwear', label: '水着・ビーチ'},
  {slug: 'uniform', label: 'スポーツユニフォーム'},
  {slug: 'shoes', label: 'シューズ'},
  {slug: 'bags', label: 'バッグ・財布'},
];

export const KINDS: CategoryKind[] = [
  {slug: 'polo', label: 'ポロシャツ', group: 'tops'},
  {slug: 'tshirt', label: 'Tシャツ', group: 'tops'},
  {slug: 'hoodie', label: 'パーカー', group: 'tops'},
  {slug: 'sweat', label: 'スウェット・プルオーバー', group: 'tops'},
  {slug: 'tank', label: 'タンクトップ・キャミソール', group: 'tops'},
  {slug: 'shirt', label: 'シャツ・ブラウス', group: 'tops'},
  {slug: 'jacket', label: 'ジャケット・ブルゾン', group: 'outer'},
  {slug: 'vest', label: 'ベスト', group: 'outer'},
  {slug: 'cardigan', label: 'カーディガン', group: 'outer'},
  {slug: 'pants', label: 'パンツ', group: 'bottoms'},
  {slug: 'shorts', label: 'ショートパンツ', group: 'bottoms'},
  {slug: 'skirt', label: 'スカート', group: 'bottoms'},
  {slug: 'onepiece-dress', label: 'ワンピース・ドレス', group: 'onepiece'},
  {slug: 'allinone', label: 'オールインワン', group: 'onepiece'},
  {slug: 'pajamas', label: 'パジャマ', group: 'roomwear'},
  {slug: 'sneakers', label: 'スニーカー', group: 'shoes'},
  {slug: 'sandals', label: 'サンダル・スリッパ', group: 'shoes'},
  {slug: 'boots', label: 'ブーツ', group: 'shoes'},
];

export interface Classification {
  group: CategoryGroup;
  kind: CategoryKind | null;
}

const group = (slug: string) => GROUPS.find((g) => g.slug === slug)!;
const kind = (slug: string) => KINDS.find((k) => k.slug === slug)!;
const has = (title: string, re: RegExp) => re.test(title);

/**
 * 商品名（とタグ）から、服の種類のグループと細かい種類を決める。決められなければ null。
 * 上から順に見る（例：「パジャマ セット」はセットアップではなくパジャマ、
 * 「メッシュビーチショーツ」は下着ではなく水着）。
 */
export function classifyProduct(rawTitle: string, tags: readonly string[]): Classification | null {
  // 「カスタムプリント」と末尾の型番（| AZ30）は種類の判定に使わない
  const title = rawTitle.replace(/カスタムプリント/g, ' ').replace(/[|｜].*$/, ' ');
  const tag = (t: string) => tags.includes(t);

  if (tag('ユニフォーム') || has(title, /ユニフォーム/)) return {group: group('uniform'), kind: null};

  if (tag('シューズ') || has(title, /シューズ|スニーカー|サンダル|スリッパ|ブーツ|ローファー|スリッポン/)) {
    if (tag('サンダル・スリッパ') || has(title, /サンダル|スリッパ|ルームシューズ/))
      return {group: group('shoes'), kind: kind('sandals')};
    if (has(title, /ブーツ/)) return {group: group('shoes'), kind: kind('boots')};
    if (has(title, /スニーカー/)) return {group: group('shoes'), kind: kind('sneakers')};
    return {group: group('shoes'), kind: null};
  }

  if (tag('バッグ') || has(title, /バッグ|ポーチ|財布/)) return {group: group('bags'), kind: null};

  if (has(title, /パジャマ|ナイトドレス|バスローブ|ルームウェア|ナイトキャップ|ガウン/) || tag('ルームウェア')) {
    if (has(title, /パジャマ/)) return {group: group('roomwear'), kind: kind('pajamas')};
    return {group: group('roomwear'), kind: null};
  }

  if (tag('水着') || has(title, /水着|カバーアップ/)) return {group: group('swimwear'), kind: null};

  // 上下・2点などのセット（「ゴルフ トップス＋スカート」のように＋でつないだものも含む）。
  // 「キューバカラーシャツ＋サーフパンツ セット」はセットアップに入れたいので、水着の語より先に見る
  if (has(title, /セット|＋/)) return {group: group('setup'), kind: null};

  if (has(title, /サーフパンツ|ビーチショーツ/)) return {group: group('swimwear'), kind: null};

  if (has(title, /ボクサーパンツ|ショーツ/)) return {group: group('innerwear'), kind: null};

  if (has(title, /オールインワン/)) return {group: group('onepiece'), kind: kind('allinone')};
  if (has(title, /ワンピース|ドレス/)) return {group: group('onepiece'), kind: kind('onepiece-dress')};

  // 「テーラードベストジャケット」はベストとして扱う
  if (has(title, /ベスト/)) return {group: group('outer'), kind: kind('vest')};
  if (has(title, /ジャケット|ブルゾン/)) return {group: group('outer'), kind: kind('jacket')};
  if (has(title, /カーディガン/)) return {group: group('outer'), kind: kind('cardigan')};
  if (has(title, /ケープ|コート/)) return {group: group('outer'), kind: null};

  if (has(title, /スカート/)) return {group: group('bottoms'), kind: kind('skirt')};
  if (has(title, /ショートパンツ|ハーフパンツ/)) return {group: group('bottoms'), kind: kind('shorts')};
  if (has(title, /パンツ/)) return {group: group('bottoms'), kind: kind('pants')};

  if (has(title, /ポロシャツ/)) return {group: group('tops'), kind: kind('polo')};
  if (has(title, /Tシャツ|Ｔシャツ/)) return {group: group('tops'), kind: kind('tshirt')};
  if (has(title, /パーカー/)) return {group: group('tops'), kind: kind('hoodie')};
  if (has(title, /スウェット|プルオーバー/)) return {group: group('tops'), kind: kind('sweat')};
  if (has(title, /タンクトップ|キャミソール/)) return {group: group('tops'), kind: kind('tank')};
  if (has(title, /シャツ|ブラウス/)) return {group: group('tops'), kind: kind('shirt')};
  if (has(title, /トップス|チュニック|ボディスーツ|ブラトップ/) || tag('トップス'))
    return {group: group('tops'), kind: null};

  if (tag('ボトムス')) return {group: group('bottoms'), kind: null};
  return null;
}

/**
 * 商品詳細のパンくずの入口（どのコレクションの下に置くか）。
 * 性別はタグの完全一致で決める。商品名に「レディース」「メンズ」とあるのにタグが食い違うときは、
 * 性別の入口を使わない（間違った性別の一覧へ案内しない）。
 * 性別が決まらない商品は、種類のコレクション（バッグ・シューズなど）を入口にする。
 */
export function productRoot(rawTitle: string, tags: readonly string[]): CategoryRoot | null {
  const tag = (t: string) => tags.includes(t);
  const saysWomen = rawTitle.includes('レディース');
  const saysMen = rawTitle.includes('メンズ');

  let gender: string | null = null;
  if (tag('キッズ') || tag('ベビー')) gender = 'kids';
  else if (tag('レディース') && !tag('メンズ')) gender = saysMen ? null : 'womens';
  else if (tag('メンズ') && !tag('レディース')) gender = saysWomen ? null : 'mens';
  else if (tag('ユニセックス')) gender = saysWomen || saysMen ? null : 'unisex';
  if (gender) return findRoot(gender)!;

  return CATEGORY_ROOTS.find((r) => !r.gender && matchesRoot(r, tags)) ?? null;
}

export interface Crumb {
  label: string;
  to?: string;
}

/** 入口のコレクションと同じ意味になるグループ（シューズの下に「シューズ」を重ねない） */
const ROOT_SAME_GROUP: Record<string, string> = {
  shoes: 'shoes',
  bags: 'bags',
  swimwear: 'swimwear',
  roomwear: 'roomwear',
  sports: 'uniform',
};

export function categoryHref(rootHandle: string, slug?: string | null) {
  return slug ? `/collections/${rootHandle}?kind=${slug}` : `/collections/${rootHandle}`;
}

/** 商品詳細のパンくず（ホームと商品名を除いた中間）。例: メンズ › トップス › ポロシャツ */
export function productCrumbs(title: string, tags: readonly string[]): Crumb[] {
  const root = productRoot(title, tags);
  if (!root) return [];
  const crumbs: Crumb[] = [{label: root.label, to: categoryHref(root.handle)}];
  const c = classifyProduct(title, tags);
  if (!c) return crumbs;
  if (ROOT_SAME_GROUP[root.handle] !== c.group.slug)
    crumbs.push({label: c.group.label, to: categoryHref(root.handle, c.group.slug)});
  if (c.kind) crumbs.push({label: c.kind.label, to: categoryHref(root.handle, c.kind.slug)});
  return crumbs;
}

/** ?kind= の値をグループか種類として読む。知らない値は null */
export function resolveKindParam(
  slug: string | null,
): {type: 'group'; group: CategoryGroup} | {type: 'kind'; kind: CategoryKind; group: CategoryGroup} | null {
  if (!slug) return null;
  const g = GROUPS.find((x) => x.slug === slug);
  if (g) return {type: 'group', group: g};
  const k = KINDS.find((x) => x.slug === slug);
  if (k) return {type: 'kind', kind: k, group: group(k.group)};
  return null;
}

/** 商品がグループ／種類の絞り込みに当てはまるか */
export function matchesKindParam(
  param: NonNullable<ReturnType<typeof resolveKindParam>>,
  title: string,
  tags: readonly string[],
): boolean {
  const c = classifyProduct(title, tags);
  if (!c) return false;
  return param.type === 'group' ? c.group.slug === param.group.slug : c.kind?.slug === param.kind.slug;
}

export interface Facet {
  group: CategoryGroup;
  count: number;
  kinds: {kind: CategoryKind; count: number}[];
}

/** コレクション内の商品を数え、実際に商品があるグループ・種類だけを返す（空のリンクは作らない） */
export function buildFacets(products: readonly {title: string; tags: readonly string[]}[]): Facet[] {
  const groupCount = new Map<string, number>();
  const kindCount = new Map<string, number>();
  for (const p of products) {
    const c = classifyProduct(p.title, p.tags);
    if (!c) continue;
    groupCount.set(c.group.slug, (groupCount.get(c.group.slug) ?? 0) + 1);
    if (c.kind) kindCount.set(c.kind.slug, (kindCount.get(c.kind.slug) ?? 0) + 1);
  }
  return GROUPS.filter((g) => groupCount.has(g.slug)).map((g) => ({
    group: g,
    count: groupCount.get(g.slug)!,
    kinds: KINDS.filter((k) => k.group === g.slug && kindCount.has(k.slug)).map((k) => ({
      kind: k,
      count: kindCount.get(k.slug)!,
    })),
  }));
}

/** コレクションページのパンくず（ホームの次から）。例: メンズ › トップス › ポロシャツ */
export function collectionCrumbs(
  rootHandle: string,
  rootLabel: string,
  param: ReturnType<typeof resolveKindParam>,
): Crumb[] {
  if (!param) return [{label: rootLabel}];
  const crumbs: Crumb[] = [{label: rootLabel, to: categoryHref(rootHandle)}];
  const sameAsRoot = ROOT_SAME_GROUP[rootHandle] === param.group.slug;
  if (param.type === 'group') {
    if (sameAsRoot) return [{label: rootLabel}];
    crumbs.push({label: param.group.label});
    return crumbs;
  }
  if (!sameAsRoot) crumbs.push({label: param.group.label, to: categoryHref(rootHandle, param.group.slug)});
  crumbs.push({label: param.kind.label});
  return crumbs;
}
