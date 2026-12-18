/**
 * 商品ページに出す「お届け予定日」の計算。
 * 日付は日本時間で数える（サーバーは UTC で動くため、時差で1日ずれないようにする）。
 * 日数を変えるときは下の DELIVERY_WINDOWS の数字だけを直す。
 */

/** 注文日から数えて何日後〜何日後に届くか */
export const DELIVERY_WINDOWS = {
  /** 通常：約1ヶ月。12/18注文 → 1/22〜25（35〜38日後） */
  standard: {from: 35, to: 38},
  /** お急ぎ仕上げ：データ確認後約2週間。データ確認の数日を足して17〜20日後 */
  express: {from: 17, to: 20},
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 日本時間での今日の年月日を UTC 0時の Date として返す（日付計算用） */
function tokyoToday(now: Date): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day')));
}

/**
 * 「1/22〜25」「1/30〜2/2」の形で返す（「ごろ」は呼び出し側で付ける）。
 * 月をまたぐときだけ終わりの日にも月を付ける。
 */
export function formatDeliveryWindow(
  now: Date,
  window: {from: number; to: number},
): string {
  const today = tokyoToday(now);
  const start = new Date(today.getTime() + window.from * DAY_MS);
  const end = new Date(today.getTime() + window.to * DAY_MS);
  const startText = `${start.getUTCMonth() + 1}/${start.getUTCDate()}`;
  const endText =
    start.getUTCMonth() === end.getUTCMonth()
      ? `${end.getUTCDate()}`
      : `${end.getUTCMonth() + 1}/${end.getUTCDate()}`;
  return `${startText}〜${endText}`;
}
