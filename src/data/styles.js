// Case styles a shopper can pick for any print. The 3D model and the product pictures follow the choice.
export const styles = [
  { id: 'classic', name: 'Classic', note: 'Grippy frame in a matching colour, raised camera ring' },
  { id: 'slim', name: 'Slim', note: 'Thinner, with a glossy finish and a tone-on-tone edge' },
  { id: 'tough', name: 'Tough', note: 'Thicker black bumper corners for bigger drops' },
  { id: 'luxe', name: 'Luxe', note: 'Gold-tone edge and camera ring with a gloss finish' },
];
export const styleOf = (id) => styles.find((s) => s.id === id) ?? styles[0];
