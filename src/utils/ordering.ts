export const moveItem = <Item>(items: readonly Item[], fromIndex: number, toIndex: number): Item[] => {
  const isOutOfRange = (index: number) => index < 0 || index >= items.length;
  if (fromIndex === toIndex || isOutOfRange(fromIndex) || isOutOfRange(toIndex)) return [...items];
  const reordered = [...items];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered;
};
