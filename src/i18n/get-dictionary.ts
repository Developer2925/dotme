import type { Locale } from "./config";
import en from "./dictionaries/en";
import ja from "./dictionaries/ja";

const dictionaries = { en, ja };

export const getDictionary = (locale: Locale) => dictionaries[locale];
