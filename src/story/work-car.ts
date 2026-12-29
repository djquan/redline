export const workCars = ['kitchen', 'repairs', 'dance'] as const;
export type WorkCar = typeof workCars[number];

export function workCar(id: string) {
  return workCars.find(key => id === 'car-' + key);
}

export const carNews: Record<WorkCar, string> = {
  kitchen: 'They make stone soup on Car Two every Friday. The stone’s got a little wooden box of its own now.',
  repairs: 'A woman brought a kettle to Car Two. They found her wedding ring in the spout. She’d blamed the geese for years.',
  dance: 'Pella taught the night crew to waltz. They’ve worn two circles in the floor of Car Two. One’s no bigger than a pie.',
};

export const yellowDog: Record<WorkCar, string> = {
  kitchen: 'The yellow dog volunteers to wash the bowls. Pella says there’s a second wash after his.',
  repairs: 'A screw drops through a crack in the floor. The yellow dog finds the screws from two other jobs as well.',
  dance: 'The yellow dog has two left feet. Pella says he can lead.',
};
