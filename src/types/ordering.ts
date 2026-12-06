export type MoveDirection = (typeof MoveDirection)[keyof typeof MoveDirection];

export const MoveDirection = {
  Up: 'up',
  Down: 'down',
} as const;
