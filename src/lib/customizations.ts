export interface CustomizationChoice {
  id: string;
  name: string;
  price: number;
  description?: string;
}

export interface CustomizationOption {
  id: string;
  name: string;
  type: "single" | "multiple";
  required?: boolean;
  description?: string;
  defaultValue?: string | string[];
  maxSelections?: number;
  options: CustomizationChoice[];
}

type JsonLike = unknown;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const sanitizeChoice = (choice: unknown): CustomizationChoice | null => {
  if (!isRecord(choice)) return null;

  const { id, name, price, description } = choice;

  if (typeof id !== "string" || typeof name !== "string") {
    return null;
  }

  const numericPrice =
    typeof price === "number" && Number.isFinite(price) ? price : 0;

  return {
    id,
    name,
    price: Math.max(0, numericPrice),
    description: typeof description === "string" ? description : undefined,
  };
};

const sanitizeDefaultValue = (
  rawDefault: unknown,
  type: CustomizationOption["type"],
  validChoices: CustomizationChoice[],
  maxSelections?: number
): string | string[] | undefined => {
  if (type === "single") {
    if (typeof rawDefault === "string") {
      return validChoices.some((choice) => choice.id === rawDefault)
        ? rawDefault
        : undefined;
    }
    return undefined;
  }

  if (!Array.isArray(rawDefault)) {
    return [];
  }

  const limit =
    typeof maxSelections === "number" && maxSelections > 0
      ? Math.floor(maxSelections)
      : undefined;

  const filtered = rawDefault.filter(
    (value): value is string =>
      typeof value === "string" &&
      validChoices.some((choice) => choice.id === value)
  );

  if (!filtered.length) {
    return [];
  }

  return limit ? filtered.slice(0, limit) : filtered;
};

const sanitizeOption = (option: unknown): CustomizationOption | null => {
  if (!isRecord(option)) return null;

  const { id, name, type, options, description, required, defaultValue, maxSelections } = option;

  if (typeof id !== "string" || typeof name !== "string") {
    return null;
  }

  if (type !== "single" && type !== "multiple") {
    return null;
  }

  if (!Array.isArray(options) || options.length === 0) {
    return null;
  }

  const sanitizedChoices = options
    .map(sanitizeChoice)
    .filter((choice): choice is CustomizationChoice => choice !== null);

  if (!sanitizedChoices.length) {
    return null;
  }

  const normalizedMaxSelections =
    typeof maxSelections === "number" && maxSelections > 0
      ? Math.floor(maxSelections)
      : undefined;

  const normalizedDefault = sanitizeDefaultValue(
    defaultValue,
    type,
    sanitizedChoices,
    normalizedMaxSelections
  );

  return {
    id,
    name,
    type,
    required: typeof required === "boolean" ? required : undefined,
    description: typeof description === "string" ? description : undefined,
    defaultValue: normalizedDefault,
    maxSelections: normalizedMaxSelections,
    options: sanitizedChoices,
  };
};

const parseCustomizationOptions = (raw: JsonLike): CustomizationOption[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map(sanitizeOption)
    .filter((option): option is CustomizationOption => option !== null);
};

const coffeeCustomizations: CustomizationOption[] = [
  {
    id: "milk",
    name: "Milk Selection",
    type: "single",
    required: true,
    description: "Choose your preferred milk option.",
    defaultValue: "whole",
    options: [
      { id: "whole", name: "Whole Milk", price: 0 },
      { id: "skim", name: "Skim Milk", price: 0 },
      { id: "oat", name: "Oat Milk", price: 0.75 },
      { id: "almond", name: "Almond Milk", price: 0.75 },
      { id: "soy", name: "Soy Milk", price: 0.75 },
    ],
  },
  {
    id: "flavors",
    name: "Flavor Shots",
    type: "multiple",
    description: "Up to two syrup flavors per drink.",
    maxSelections: 2,
    options: [
      { id: "vanilla", name: "Vanilla", price: 0.5 },
      { id: "caramel", name: "Caramel", price: 0.5 },
      { id: "hazelnut", name: "Hazelnut", price: 0.5 },
      { id: "mocha", name: "Mocha", price: 0.5 },
      { id: "pumpkin", name: "Pumpkin Spice", price: 0.75 },
    ],
  },
  {
    id: "temperature",
    name: "Temperature",
    type: "single",
    required: true,
    defaultValue: "hot",
    options: [
      { id: "hot", name: "Hot", price: 0 },
      { id: "iced", name: "Iced", price: 0 },
    ],
  },
  {
    id: "espresso",
    name: "Espresso Intensity",
    type: "single",
    required: true,
    description: "Adjust the number of espresso shots.",
    defaultValue: "standard",
    options: [
      { id: "standard", name: "Standard (2 shots)", price: 0 },
      { id: "extra", name: "Extra Shot", price: 0.75 },
      { id: "double", name: "Double Extra Shot", price: 1.5 },
    ],
  },
  {
    id: "toppings",
    name: "Toppings",
    type: "multiple",
    description: "Add a finishing touch.",
    options: [
      { id: "whipped", name: "Whipped Cream", price: 0.5 },
      { id: "cinnamon", name: "Cinnamon Dusting", price: 0.25 },
      { id: "cocoa", name: "Cocoa Powder", price: 0.25 },
      { id: "nutmeg", name: "Fresh Nutmeg", price: 0.35 },
    ],
  },
];

// Generic beans selector for coffees
const beansOption: CustomizationOption = {
  id: "beans",
  name: "Beans",
  type: "single",
  required: true,
  description: "Choose your preferred beans",
  defaultValue: "house",
  options: [
    { id: "house", name: "House Blend", price: 0 },
    { id: "ethiopia", name: "Ethiopia (Single Origin)", price: 0.5 },
    { id: "colombia", name: "Colombia (Single Origin)", price: 0.5 },
    { id: "decaf", name: "Decaf", price: 0 },
  ],
};

// Fallback presets for specific coffee types when DB modifiers are missing
const pickOption = (options: CustomizationOption[], id: string) =>
  options.find((o) => o.id === id) as CustomizationOption | undefined;

const espressoFallback: CustomizationOption[] = [
  // Espresso: no milk or toppings by default.
  // Keep espresso intensity and allow bean selection.
  (() => {
    const opt = pickOption(coffeeCustomizations, "espresso");
    return opt ? { ...opt } : undefined;
  })(),
  beansOption,
].filter(Boolean) as CustomizationOption[];

const americanoFallback: CustomizationOption[] = [
  // Americano typically no milk/toppings; allow temperature and espresso intensity.
  (() => {
    const t = pickOption(coffeeCustomizations, "temperature");
    return t ? { ...t } : undefined;
  })(),
  (() => {
    const e = pickOption(coffeeCustomizations, "espresso");
    return e ? { ...e } : undefined;
  })(),
].filter(Boolean) as CustomizationOption[];

// Generic size option used when DB doesn't provide one
const sizeFallback: CustomizationOption = {
  id: "size",
  name: "Size",
  type: "single",
  required: true,
  defaultValue: "regular",
  options: [
    { id: "regular", name: "Regular", price: 0 },
    { id: "large", name: "Large", price: 0.7 },
  ],
};

const milkFallback = () => {
  const m = pickOption(coffeeCustomizations, "milk");
  return m ? { ...m } : undefined;
};
const flavorsFallback = () => {
  const f = pickOption(coffeeCustomizations, "flavors");
  return f ? { ...f } : undefined;
};
const temperatureFallback = () => {
  const t = pickOption(coffeeCustomizations, "temperature");
  return t ? { ...t } : undefined;
};
const espressoIntensityFallback = () => {
  const e = pickOption(coffeeCustomizations, "espresso");
  return e ? { ...e } : undefined;
};
const toppingsWhippedOnly: CustomizationOption = {
  id: "toppings",
  name: "Toppings",
  type: "multiple",
  description: "Optional whipped cream topping.",
  maxSelections: 1,
  options: [{ id: "whipped", name: "Whipped Cream", price: 0.5 }],
};

const cloneOptions = (options: CustomizationOption[]): CustomizationOption[] =>
  options.map((option) => ({
    ...option,
    options: option.options.map((choice) => ({ ...choice })),
    defaultValue: Array.isArray(option.defaultValue)
      ? [...option.defaultValue]
      : option.defaultValue,
  }));

const coffeeKeywords = [
  "coffee",
  "latte",
  "cappuccino",
  "espresso",
  "americano",
  "mocha",
  "macchiato",
  "flat white",
];

interface MenuItemLike {
  name?: string;
  categories?: { name?: string | null } | null;
  modifiers?: JsonLike;
}

export const getCustomizationOptions = (
  item: MenuItemLike | null | undefined
): CustomizationOption[] => {
  if (!item) return [];

  if (item.modifiers) {
    const parsed = parseCustomizationOptions(item.modifiers);
    if (parsed.length > 0) {
      return cloneOptions(parsed);
    }
  }

  const text = `${item.name ?? ""} ${item.categories?.name ?? ""}`.toLowerCase();
  const matchesCoffee = coffeeKeywords.some((keyword) =>
    text.includes(keyword)
  );

  if (matchesCoffee) {
    const name = (item.name ?? "").toLowerCase();
    if (name.includes("espresso")) {
      return cloneOptions(espressoFallback);
    }
    if (name.includes("americano")) {
      return cloneOptions([sizeFallback, ...americanoFallback, beansOption]);
    }
    if (name.includes("latte") || name.includes("cappuccino") || name.includes("flat white")) {
      const opts: CustomizationOption[] = [sizeFallback];
      const milk = milkFallback();
      const flavors = flavorsFallback();
      const temp = temperatureFallback();
      const shots = espressoIntensityFallback();
      if (milk) opts.push(milk);
      if (flavors) opts.push(flavors);
      if (temp) opts.push(temp);
      if (shots) opts.push(shots);
      opts.push(beansOption);
      return cloneOptions(opts);
    }
    if (name.includes("mocha") || name.includes("hot chocolate")) {
      const temp = temperatureFallback();
      const milk = milkFallback();
      const flavors = flavorsFallback();
      const opts = [sizeFallback];
      if (milk) opts.push(milk);
      if (flavors) opts.push(flavors);
      opts.push(toppingsWhippedOnly);
      if (temp) opts.push(temp);
      opts.push(beansOption);
      return cloneOptions(opts);
    }
    // Default coffee fallback: basic size + temperature
    const temp = temperatureFallback();
    const basic: CustomizationOption[] = [sizeFallback, beansOption];
    if (temp) basic.push(temp);
    return cloneOptions(basic);
  }

  // Tea: typically hot/iced without milk/toppings by default
  const isTea = (item.categories?.name ?? "").toLowerCase().includes("tea") || (item.name ?? "").toLowerCase().includes("tea");
  if (isTea) {
    const t = temperatureFallback();
    return t ? cloneOptions([t]) : [];
  }

  return [];
};
