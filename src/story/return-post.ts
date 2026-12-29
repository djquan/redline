import { supperGift, supperNews } from './playground';
import { hourNote, keptHour } from './hour-post';
import { carNews, workCars, type WorkCar } from './work-car';
import { hillNews, loads, markedLoad, type Load } from './hill-map';
import { isMate, MATES, type Mate } from './companions';
import { lastWord, LAST_STOPS } from './last-word';
import { isEnding, type End } from './letters';
import { gift, GIFTS, service, SERVICES, type Gift, type Service } from './services';
import type { Tale } from './world';

/** Keep the decisions, not a copy of the save or the typeset prose. A guest can
 * receive a card even if they weren't there to earn the Act I envelope. */
export interface ReturnCard {
  end: End;
  word: string;
  to: string;
  desk: Service;
  room: Gift;
  city: keyof typeof streets;
  sign: keyof typeof signatures;
  guest?: Mate;
  hour?: string;
  supper?: string;
  drove: boolean;
  hill?: Load;
  car?: WorkCar;
  dog?: true;
  height?: 'door' | 'ribbon';
}

const streets = {
  flats: 'The bus drivers on Eighth have made Ada a little wooden stop of her own. They put the timetable down where she can read it.',
  roof: 'We can tell when the train’s due on Plover Street. All the cats go up on the roof at once.',
  divide: 'Luz has got the first trunk up from below the market. We put a notice up for the owner. Three people came for it and they were all right.',
  brake: 'They’ve marked the walk up from the lift with little brass feet. The last pair are on the threshold of the bakery.',
};

const news: Record<Service, string> = {
  calls: 'A man used his three minutes at the Night Window to listen to his baby snore. He’s booked again for Tuesday.',
  radio: 'On Radio Plover tonight a woman whistled for her dog. We had to open the doors. We’ve got seventeen of them in here.',
  post: 'A boy sent a drawing of his hand on the Letter Train. A bigger hand came back round it. He’s asked for another sheet for his foot.',
};

const upstairs: Record<Gift, string> = {
  lantern: 'I took the lantern down to clean it. Six people came up to see if I was all right.',
  directory: 'The woman with the bees has brought us our first jar of honey. We’ve put her in the book twice, under B and H.',
  quilt: 'Somebody’s sewn a pocket in the quilt. Every morning I find a clean pair of socks in there for the next person.',
};

const signatures = { family: 'Your family', friends: 'Your oldest friend', local: 'With love from Luz and me' };

const guests: Record<Mate, string> = {
  maren: 'Maren came early. She put the first and last slices of the loaf together and said, “That’s us.”',
  brannoch: 'Brannoch came early. There’s a cup here with your name on it, in very small, very good lettering.',
  grukka: 'Grukka came early with a fish almost as big as the table. Next time I’m hiring a hall.',
  pip: 'Pip came early. He says you know where the jar came from. I’ve washed it out in case anybody asks for it back.',
  fizzwick: 'Fizzwick came early. We had an hour to learn the chorus and I still can’t do the high bit.',
  ilyrene: 'Ilyrene came early. There was a little flower frozen in each piece of ice. I saved you a seed.',
};

const dogNews: Record<WorkCar, string> = {
  kitchen: 'The yellow dog buried the soup stone. Every Friday he digs it up in time for lunch.',
  repairs: 'A wedding ring rolled under the bench. The yellow dog brought it back on the end of his nose.',
  dance: 'Pella’s taught the yellow dog to waltz. She stands on his feet much more often than he stands on hers.',
};

export function newsFromEm(card: ReturnCard) {
  const { desk, room, city, guest, sign, drove } = card;
  const back = [streets[city]];
  if (guest) back.push(guests[guest]);
  const supper = card.supper && supperNews(card.supper);
  if (supper) back.push(supper);
  if (drove) back.push('Your pupil’s teaching two more. They stop the train exactly an inch short. Is that the way you do it?');
  if (card.height === 'door') back.push('Birdie’s grown two inches. There’s a new line on the door every Sunday. The ones with ears are the cat.');
  else if (card.height === 'ribbon') back.push('Birdie’s outgrown the ribbon by two inches. She cut it in half this morning. She’s wearing a bow in each plait.');
  else if (!guest && !drove) back.push('Birdie’s learnt to ride a bicycle. The first morning she rode all the way to school and back. It was Sunday.');
  if (card.hill) back.push(hillNews[card.hill]);
  if (card.car) back.push(card.dog ? dogNews[card.car] : carNews[card.car]);
  return {
    front: [news[desk], upstairs[room]],
    back,
    signed: signatures[sign] + ',',
    enclosure: guest && card.hour ? hourNote(guest, card.hour) : undefined,
  };
}

export function cardWord(card: ReturnCard) {
  return LAST_STOPS[card.end].ways.find(w => w.id === card.word)!;
}

export function validReturnCard(c: ReturnCard): boolean {
  return !!c && isEnding(c.end) && !!cardWord(c) && typeof c.to === 'string' && !!c.to.trim()
    && typeof c.desk === 'string' && Object.hasOwn(SERVICES, c.desk)
    && typeof c.room === 'string' && Object.hasOwn(GIFTS, c.room)
    && typeof c.city === 'string' && Object.hasOwn(streets, c.city)
    && typeof c.sign === 'string' && Object.hasOwn(signatures, c.sign)
    && (c.supper === undefined || (typeof c.supper === 'string' && !!supperNews(c.supper)))
    && (c.car === undefined || workCars.includes(c.car))
    && (c.dog === undefined || (c.dog === true && c.car !== undefined))
    && (c.hill === undefined || loads.includes(c.hill))
    && (c.height === undefined || c.height === 'door' || c.height === 'ribbon')
    && (c.guest === undefined || isMate(c.guest))
    && (c.hour === undefined || (!!c.guest && !!hourNote(c.guest, c.hour))) && typeof c.drove === 'boolean';
}

/** The latest card for each of the eighteen last choices stays on file. */
export function fileCard(book: { returns: ReturnCard[] }, t: Tale) {
  const end = t.ending, word = lastWord(t);
  if (!isEnding(end) || !word) return;
  const has = (id: string) => t.flags.includes(id);
  const desk = service(t.flags), room = gift(t.flags);
  const city = (Object.keys(streets) as ReturnCard['city'][]).find(key => has('city-' + key));
  const sign = (Object.keys(signatures) as ReturnCard['sign'][]).find(key => has('em-' + key));
  if (!desk || !room || !city || !sign) return;
  const guest = MATES.find(m => has('early-' + m) && t.bonds[m].standing !== 'dead');
  const supper = guest || has('send-sign') ? supperGift(t) : undefined;
  const hour = guest && keptHour(guest, t.flags);
  const height = has('height-door') ? 'door' : has('height-ribbon') ? 'ribbon' : undefined;
  const car = has('relief-shift') && workCars.find(key => has('car-' + key));
  const hill = has('map-aboard') && markedLoad(t);
  const card: ReturnCard = { end, word: word.id, to: t.you.name, desk, room, city, sign,
    ...(guest && { guest }), ...(hour && { hour }), ...(supper && { supper }), drove: has('drove-one'), ...(height && { height }), ...(hill && { hill }),
    ...(car && { car }), ...(car && has('yellow-dog') && { dog: true }) };
  book.returns = [card, ...book.returns.filter(c => c.word !== card.word)];
  return card;
}
