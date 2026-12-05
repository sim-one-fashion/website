export type FabricOption = { id: string; name: string; price: number };

export const optionIdPattern = /^[a-z0-9-]{1,100}$/;

export function fabricOptions(value: unknown): FabricOption[] {
  if (!Array.isArray(value)) return [];
  return value.filter((option): option is FabricOption =>
    option && typeof option.id === 'string' && optionIdPattern.test(option.id)
    && typeof option.name === 'string' && Boolean(option.name.trim())
    && Number.isSafeInteger(option.price) && option.price > 0,
  );
}
