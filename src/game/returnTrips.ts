import type { Guest, Passenger, Story } from './passengers';

/** A second trip starts with the ending the player actually saw at Fort Totten. */
export const TITLES: Record<Guest, string> = {
  nightshift: 'The Night Nursery', pigeon: 'A Job for Sixpence',
  corner: 'The Quiet Round', supper: 'A Table for One',
};

export function returnTrip({ id, previous }: Passenger): Story {
  if (!previous) throw new Error('A return trip needs a completed first ride.');
  const [first, second, last] = previous;
  switch (id) {
    case 'nightshift': return {
      first: (last ? 'Rosa lets herself into Luz’s flat with her own key.' : 'Rosa walks Luz home from the last stop.') +
        ' By morning she’s back on the line with her granddaughter. “Luz starts nights today. How did I ever get a child to sleep?”',
      second: [
        'The baby is out cold. Three porters at Union watch Rosa ease her onto a pillow. “Could you do that again?” one asks. “Mine’s been up since four.”',
        'The baby gets hold of the talk button. “Over.” A dozen sleepy voices come back at once. Rosa takes off her glasses. “How many of you are up?”',
      ],
      last: [
        'At Brookland, Luz climbs aboard in her work boots. “I’ve got time to make my daughter breakfast,” Rosa whispers. “I don’t know what she likes now.”',
        'The nurse takes the baby. Luz has just come off shift. For the first time in months she sits down beside her mother with both hands free.',
      ],
      questions: [
        [second ? 'Rock the baby to the rhythm of the train.' : 'Turn the paper moon slowly in the light.',
          first ? 'Tap three times on the carriage wall.' : 'Give her the yellow walkie-talkie.'],
        ['Take the radio. You’ll keep watch for the next two stops.', 'Ask the night shift to build a nursery rota.'],
        ['Ask Luz how she likes her eggs.', 'Take the baby. Let them have ten minutes.'],
      ],
      answers: [
        ['A wheel squeaks. A little crease appears between the baby’s eyebrows. Rosa takes a can of oil down the car to have a word.', '“Over,” you say. Her mouth makes a very round O.'],
        ['Rosa puts the set in your hand. There’s a scrap of paper on the back. IN CASE OF TEARS, SING.', 'A nurse puts her name down first. She’s brought a bag of little brown bottles for the grown-ups.'],
        ['“Runny. No pepper.” Rosa writes it in her maintenance book underneath a drawing of a faulty switch.', 'They spend all ten talking about the baby. When you come back, they ask for five more.'],
      ],
      parting: 'Rosa keeps a hand on your shoulder until the train stops moving.',
      ending: [
        ['There’s a pillow on every night train.', 'The baby says “over” at the end of every sentence.'],
        ['The watch changes every other stop.', 'The night roster has a waiting list.'],
        ['The diner keeps a table for three. There’s no pepper on it.', 'Every Friday, mother and daughter get fifteen minutes to themselves.'],
      ],
    };
    case 'pigeon': return {
      first: (last ? 'Ida pulls up the blind. “You can come in now.”' : 'Ida produces the certificate. Your name is still just above the bird’s.') +
        ' Sixpence has brought a wedding invitation back unopened. Hal knows the address. “They pulled that street down in ’62.”',
      second: [
        'The old street is there in the reflection. Sixpence taps her beak against the window of number four. A woman taps back from inside.',
        '“That’s a laundry, Hal. My sister lived upstairs.” The woman opposite traces his map on the window. Number four lights up in the glass. “There she is.”',
      ],
      last: [
        '“I could be ready in five minutes,” calls the woman at number four. She steps through the glass, pinning up her hair. “That’s what she said the first time,” says Ida.',
        'The door of number four opens in the glass. Out steps a woman in a blue dress. Hal offers his hand. “You taught me to dance in that dress.”',
      ],
      questions: [
        [second ? 'Lay peas along the windowsill, one for each house.' : 'Fold a map into a paper plane. Aim it at the glass.',
          first ? 'Buy Hal lunch. Ask him to sketch the way.' : 'Slide along. Let Hal draw the street in the dust.'],
        ['Send Sixpence up with a message. “We’ll wait.”', 'Get the wedding party to knock on every door.'],
        ['Hold the train for the first dance.', 'Take the dance out onto the platform.'],
      ],
      answers: [
        ['The glass ripples. Someone inside has opened a window.', 'He starts with the tram stop. He can still tell you the fare.'],
        ['Ida slips you the spare racing band. “You’re in the post now. Don’t let anybody tell you it’s just for birds.”', 'A chemist in shirtsleeves opens up. He insists on sending a bottle of his best pick-me-up for each of you.'],
        ['The driver winds the clock back five minutes. He does it three times.', 'She teaches Hal the step he never got. He’s been leading with the wrong foot for sixty years.'],
      ],
      parting: 'A folded scrap drops into your pocket. “Same time tomorrow?”',
      ending: [
        ['The old street is visible in the glass on Sundays.', 'Hal puts a map of the street in every car.'],
        ['Sixpence still calls at number four.', 'The neighbours come down in their slippers.'],
        ['The last train runs fifteen minutes late every June.', 'There are two bright patches on the platform where the paint has worn through.'],
      ],
    };
    case 'corner': return {
      first: (last ? 'Your name is still up under NO REMATCHES.' : 'Every pupil in Lou’s gym can duck on the bell.') +
        ' The new boy can’t hear it. Today he’s brought his little sister to tell him when the round ends. She’s got homework.',
      second: [
        'One flash, gloves up. Two flashes, break. It works until the train goes through a tunnel and every bulb in the car blinks at once.',
        'The boy feels the beat through his shoes. Mae has a go. For the first time in forty years, somebody gets past her left.',
      ],
      last: [
        'The boy and his sister teach Mae signs between rounds. She’s got “break” and “water.” There’s one more she wants. She keeps looking over at Lou.',
        'His sister shuts her book. “I finished ages ago. Can I have a turn?” Mae pulls on the pads. “Teach me one more sign first.”',
      ],
      questions: [
        [second ? 'Polish the bottom of the rent tin. Flash a signal.' : 'Ask the evening class to rig a light.',
          first ? 'Have Mae stamp out the count in her working boots.' : 'Take down the old pads. Beat time on the floor.'],
        ['Pass the wraps to the boy. Let him teach the next round.', 'Put the whole carriage in his corner.'],
        ['Ask for the sign for “again.”', 'Ask for the sign for “proud.”'],
      ],
      answers: [
        ['The little girl gets as far as long division without looking up.', 'Three sets of feet join in. Lou has to call a halt before it turns into a dance.'],
        ['He shows you how to tie them so you can still feel the floor with a fist. Mae hands you a pair of your own.', 'The cut man comes down the aisle with a bottle for each of you. “We’re going to need a bigger corner.”'],
        ['Two hands together. His sister signs it so fast Mae has to sit down.', 'Mae practises with her hands behind her back. Then she turns to Lou.'],
      ],
      parting: 'Mae catches your eye and holds up two fingers. “Still in it.”',
      ending: [
        ['There’s a light over the ring.', 'The floorboards wear out before Christmas.'],
        ['The boy takes the beginners on Tuesdays.', 'The whole class learns to count with their feet.'],
        ['His sister wins her first bout and asks for another.', 'Mae tells her daughter after every lesson.'],
      ],
    };
    case 'supper': return {
      first: (last ? 'You catch up with Tomas’s cart on its way back down the line.' : 'You find Tomas at his stall at the top of the stairs.') +
        ' He’s set a place for one. Every night somebody pays in advance. Every morning the chair is empty.',
      second: [
        'A little girl sits down and reads the sign aloud. “For anyone eating alone.” She points at Tomas. “Well, what about him?”',
        'The handwriting is different on every receipt. The girl points to her signature on the last one. “He doesn’t sit down,” she tells you. “We’ve tried.”',
      ],
      last: [
        'Tomas has been sitting for four whole minutes. Three times he’s started to get up. Three times the little girl’s put a hand on his shoulder.',
        'Every pot is washed, every order filled. Tomas has taken the last bowl into a corner. He beckons you over. “It needs something.”',
      ],
      questions: [
        [first ? 'Draw a sunrise over an invitation to sit.' : 'Write an invitation in the steam on the window.',
          second ? 'Look through the receipts tucked in the long menu.' : 'Ask everyone who shared the first pot.'],
        ['Tie on an apron. Take over the stove.', 'Give every passenger one job before supper.'],
        ['Put a second chair beside him.', 'Stand guard. Let him finish one meal in peace.'],
      ],
      answers: [
        ['A hand reaches up from below the sill. “You forgot the price.” Someone writes FREE.', 'A girl in a school uniform brings you a stack of little slips. Each one is good for a single bowl.'],
        ['“Fine. One break.” He lends you the hot tin, then spends half his break explaining why you should keep it.', 'Somebody has brought a case of healing draughts. One apiece, served in coffee cups, very hot.'],
        ['He splits the bread exactly in half. “Now tell me what happened after you left.”', 'The girl makes a very fierce little doorman. You hear a spoon scraping the bottom of a bowl.'],
      ],
      parting: 'Tomas packs your supper to go. He slips in an extra fork.',
      ending: [
        ['The girl writes the specials every night.', 'People still pay for the empty chair.'],
        ['Tomas gets a whole afternoon off.', 'The passengers take turns washing up.'],
        ['The table has room for two now.', 'The cook eats first. It’s written on the wall.'],
      ],
    };
  }
}
