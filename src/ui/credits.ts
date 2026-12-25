import { h } from './dom';

export function credits(back: () => void): HTMLElement {
  return h('section', { class: 'screen sheet-screen' }, h('div', { class: 'panel prose' },
    h('h1', {}, 'Credits'),
    h('h2', {}, 'Rules'),
    h('p', {}, 'This product is licensed under the ORC License located at the Library of Congress at TX 9-307-067 and available online at various locations. All warranties are disclaimed as set forth therein.'),
    h('p', {}, 'It is based on Pathfinder Player Core (© 2023), GM Core (© 2023), Monster Core (© 2024), and NPC Core (© 2025), all Paizo Inc. Player Core was designed by Logan Bonner, Jason Bulmahn, Stephen Radney-MacFarland, and Mark Seifter.'),
    h('p', {}, 'Reserved Material includes the title and story, all characters, deities, place names, dialogue, scene designs, source code, and visual design. Red Line is not published, endorsed, or approved by Paizo Inc., and has nothing to do with the Washington Metropolitan Area Transit Authority.'),
    h('h2', {}, 'Models and animation'), h('p', {}, 'KayKit by Kay Lousberg, released under CC0 1.0.'),
    h('h2', {}, 'Type'), h('p', {}, 'Alegreya and Alegreya SC by Juan Pablo del Peral, and Overpass by Delve Withrington, Dave Bailey, and Thomas Jockin, under the SIL Open Font License 1.1.'),
    h('h2', {}, 'Built with'), h('p', {}, 'three.js, under the MIT License.'),
    h('h2', {}, 'How it was made'), h('p', {}, 'An AI assistant wrote the code, the story, and the music, and laid out the scenes, directed by a person. The models, animation, and type are the human work credited above.'),
    h('p', {}, h('a', { href: 'licenses.txt', target: '_blank', rel: 'noopener' }, 'Licenses and credits')),
    h('div', { class: 'row done' }, h('button', { class: 'primary', 'data-back': true, onclick: back }, 'Done'))));
}
