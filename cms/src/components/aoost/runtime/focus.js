/* The look of the focus transition, kept apart from the page code so it can be tested.
   e is how far a section is from the middle of the screen, eased: 0 in focus, 1 far away. */
export const SHRINK = .025, DIM = .35, REACH = .9;
export function focusStyle(e){
  if (e < .002) return { transform: '', filter: '' };
  return { transform: `scale(${(1 - SHRINK * e).toFixed(4)})`, filter: `brightness(${(1 - DIM * e).toFixed(3)})` };
}
