export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  locale: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', locale: 'en-PK' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', locale: 'en-GB' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', locale: 'en-US' },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', locale: 'en-IN' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', locale: 'en-AE' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', locale: 'en-CA' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', locale: 'ar-SA' },
  { code: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', locale: 'tr-TR' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', locale: 'de-DE' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', locale: 'fr-FR' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', locale: 'ja-JP' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', locale: 'ko-KR' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', locale: 'en-AU' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', locale: 'pt-BR' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', locale: 'en-NG' },
  { code: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', locale: 'id-ID' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', locale: 'ms-MY' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', locale: 'en-SG' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', locale: 'bn-BD' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', locale: 'ar-EG' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', locale: 'en-ZA' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', locale: 'es-ES' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', locale: 'it-IT' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', locale: 'nl-NL' },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', locale: 'sv-SE' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', locale: 'de-CH' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', locale: 'es-MX' },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷', locale: 'es-AR' },
  { code: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', locale: 'ar-QA' },
  { code: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', locale: 'ar-KW' },
  { code: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', locale: 'ar-OM' },
  { code: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', locale: 'ar-BH' },
  { code: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', locale: 'th-TH' },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', locale: 'en-PH' },
  { code: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', locale: 'vi-VN' },
  { code: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', locale: 'pl-PL' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', locale: 'pt-PT' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', locale: 'en-IE' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', locale: 'en-NZ' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', locale: 'en-KE' },
  { code: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', locale: 'en-LK' },
  { code: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', locale: 'ne-NP' },
];

export function getCountryByCode(code?: string): CountryOption {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[2]; // default US if missing
}
