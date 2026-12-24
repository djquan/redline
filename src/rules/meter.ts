/** Each coin is available to either player, once. Whoever pays last wins. */
export interface Fare {
  due: number;
  coins: number[];
  paid: number[];
}

export function meter(night: 0 | 1 | 2): Fare {
  return { due: [6, 12, 15][night]!, coins: Array.from({ length: night + 5 }, (_, i) => i + 1), paid: [] };
}

export const change = (fare: Fare) => fare.coins.filter(n => n <= fare.due && !fare.paid.includes(n));

export function pay(fare: Fare, coin: number): Fare {
  if (!change(fare).includes(coin)) throw new Error('No such fare');
  return { ...fare, due: fare.due - coin, paid: [...fare.paid, coin] };
}

/** A forced win leaves the other player no winning move. At most seven coins. */
export function winningCoin(fare: Fare): number | undefined {
  const choices = change(fare);
  return choices.find(n => n === fare.due) ?? choices.find(n => winningCoin(pay(fare, n)) === undefined);
}

/** If cornered, make the smallest move so the other player still has to finish. */
export function reply(fare: Fare): number {
  const coin = winningCoin(fare) ?? change(fare)[0];
  if (!coin) throw new Error('The fare is settled');
  return coin;
}
