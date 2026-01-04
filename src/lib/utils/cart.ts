import type { CartModifier } from "@/hooks/useCart";

export const generateCartItemId = (
  productId: string,
  modifiers: CartModifier[] = []
): string => {
  if (!modifiers.length) {
    return productId;
  }

  const modifierKey = modifiers
    .map((modifier) => `${modifier.name}:${modifier.value}`)
    .sort()
    .join("|");

  return `${productId}::${modifierKey}`;
};
