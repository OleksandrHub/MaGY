const FNV_OFFSET = 0x811c9dc5;

const FNV_PRIME = 0x01000193;

export const hashString = (text: string): string => {
  let hash = FNV_OFFSET;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), FNV_PRIME);
  }
  return (hash >>> 0).toString(36);
};
