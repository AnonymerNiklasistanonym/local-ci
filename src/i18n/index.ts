import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import resourcesDe from './resources/de.json' with { type: 'json' };
import resourcesEn from './resources/en.json' with { type: 'json' };

export const SUPPORTED_LANGUAGES = ['de', 'en'] as const;
export const DEFAULT_LANGUAGE = 'en' satisfies (typeof SUPPORTED_LANGUAGES)[number];

export const initI18n = async (locale = DEFAULT_LANGUAGE) => {
  await i18next.use(initReactI18next).init({
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: {
      escapeValue: false,
    },
    lng: locale,
    resources: {
      de: {
        translation: resourcesDe,
      },
      en: {
        translation: resourcesEn,
      },
    },
  });

  return i18next;
};
