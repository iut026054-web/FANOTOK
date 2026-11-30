export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  locale: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', locale: 'en-US', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', locale: 'ur-PK', dir: 'rtl' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', locale: 'ar-AE', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', locale: 'hi-IN', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', locale: 'es-ES', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', locale: 'fr-FR', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe', locale: 'tr-TR', dir: 'ltr' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', locale: 'ja-JP', dir: 'ltr' },
];

type TranslationKey =
  | 'nav.home'
  | 'nav.friends'
  | 'nav.discover'
  | 'nav.create'
  | 'nav.inbox'
  | 'nav.profile'
  | 'feed.stem'
  | 'feed.community'
  | 'feed.following'
  | 'feed.for_you'
  | 'feed.loading_more'
  | 'feed.end'
  | 'profile.follow'
  | 'profile.following'
  | 'profile.edit';

const TRANSLATIONS: Record<string, Record<TranslationKey, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.friends': 'Friends',
    'nav.discover': 'Discover',
    'nav.create': 'Create',
    'nav.inbox': 'Inbox',
    'nav.profile': 'Profile',
    'feed.stem': 'STEM',
    'feed.community': 'Community',
    'feed.following': 'Following',
    'feed.for_you': 'For You',
    'feed.loading_more': 'Loading more videos...',
    'feed.end': "You're all caught up on FANOTOK",
    'profile.follow': 'Follow',
    'profile.following': 'Following',
    'profile.edit': 'Edit Profile',
  },
  ur: {
    'nav.home': 'ہوم',
    'nav.friends': 'دوست',
    'nav.discover': 'دریافت کریں',
    'nav.create': 'بنائیں',
    'nav.inbox': 'ان باکس',
    'nav.profile': 'پروفائل',
    'feed.stem': 'سائنس',
    'feed.community': 'کمیونٹی',
    'feed.following': 'فالوئنگ',
    'feed.for_you': 'آپ کے لیے',
    'feed.loading_more': 'مزید ویڈیوز لوڈ ہو رہی ہیں...',
    'feed.end': 'آپ نے تمام ویڈیوز دیکھ لی ہیں',
    'profile.follow': 'فالو کریں',
    'profile.following': 'فالو کر رہے ہیں',
    'profile.edit': 'پروفائل ترمیم',
  },
  ar: {
    'nav.home': 'الرئيسية',
    'nav.friends': 'الأصدقاء',
    'nav.discover': 'استكشف',
    'nav.create': 'إنشاء',
    'nav.inbox': 'الرسائل',
    'nav.profile': 'الملف',
    'feed.stem': 'العلوم',
    'feed.community': 'المجتمع',
    'feed.following': 'أتابعهم',
    'feed.for_you': 'لك',
    'feed.loading_more': 'جاري تحميل المزيد...',
    'feed.end': 'شاهدت جميع الفيديوهات',
    'profile.follow': 'متابعة',
    'profile.following': 'تتابعه',
    'profile.edit': 'تعديل الملف',
  },
  hi: {
    'nav.home': 'होम',
    'nav.friends': 'दोस्त',
    'nav.discover': 'खोजें',
    'nav.create': 'बनाएं',
    'nav.inbox': 'इनबॉक्स',
    'nav.profile': 'प्रोफ़ाइल',
    'feed.stem': 'STEM',
    'feed.community': 'कम्युनिटी',
    'feed.following': 'फ़ॉलोइंग',
    'feed.for_you': 'आपके लिए',
    'feed.loading_more': 'और वीडियो लोड हो रहे हैं...',
    'feed.end': 'आपने सभी वीडियो देख लिए हैं',
    'profile.follow': 'फ़ॉलो करें',
    'profile.following': 'फ़ॉलो कर रहे हैं',
    'profile.edit': 'प्रोफ़ाइल संपादित करें',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.friends': 'Amigos',
    'nav.discover': 'Descubrir',
    'nav.create': 'Crear',
    'nav.inbox': 'Mensajes',
    'nav.profile': 'Perfil',
    'feed.stem': 'STEM',
    'feed.community': 'Comunidad',
    'feed.following': 'Siguiendo',
    'feed.for_you': 'Para ti',
    'feed.loading_more': 'Cargando más videos...',
    'feed.end': 'Estás al día en FANOTOK',
    'profile.follow': 'Seguir',
    'profile.following': 'Siguiendo',
    'profile.edit': 'Editar perfil',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.friends': 'Amis',
    'nav.discover': 'Découvrir',
    'nav.create': 'Créer',
    'nav.inbox': 'Boîte',
    'nav.profile': 'Profil',
    'feed.stem': 'STEM',
    'feed.community': 'Communauté',
    'feed.following': 'Abonnements',
    'feed.for_you': 'Pour toi',
    'feed.loading_more': 'Chargement...',
    'feed.end': 'Vous êtes à jour sur FANOTOK',
    'profile.follow': 'Suivre',
    'profile.following': 'Abonné',
    'profile.edit': 'Modifier le profil',
  },
  tr: {
    'nav.home': 'Ana Sayfa',
    'nav.friends': 'Arkadaşlar',
    'nav.discover': 'Keşfet',
    'nav.create': 'Oluştur',
    'nav.inbox': 'Mesajlar',
    'nav.profile': 'Profil',
    'feed.stem': 'STEM',
    'feed.community': 'Topluluk',
    'feed.following': 'Takip',
    'feed.for_you': 'Sizin İçin',
    'feed.loading_more': 'Daha fazla video yükleniyor...',
    'feed.end': 'Tüm videoları izlediniz',
    'profile.follow': 'Takip Et',
    'profile.following': 'Takip Ediliyor',
    'profile.edit': 'Profili Düzenle',
  },
  ja: {
    'nav.home': 'ホーム',
    'nav.friends': '友達',
    'nav.discover': '発見',
    'nav.create': '作成',
    'nav.inbox': '受信箱',
    'nav.profile': 'プロフィール',
    'feed.stem': 'STEM',
    'feed.community': 'コミュニティ',
    'feed.following': 'フォロー中',
    'feed.for_you': 'おすすめ',
    'feed.loading_more': '動画を読み込み中...',
    'feed.end': 'すべての動画を視聴しました',
    'profile.follow': 'フォロー',
    'profile.following': 'フォロー中',
    'profile.edit': '編集',
  },
};

export function tLabel(langCode: string | undefined, key: TranslationKey): string {
  const dict = TRANSLATIONS[langCode || 'en'] || TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key];
}

export function getLanguageOption(code?: string): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}
