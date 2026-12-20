import type { UiLanguage } from '../types/accessibility';

export interface Translations {
  nav: {
    home: string;
    dashboard: string;
    read: string;
    captions: string;
    images: string;
    simplify: string;
    keyReading: string;
    settings: string;
    about: string;
    privacy: string;
    openWorkspace: string;
  };
  hero: {
    tagline: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  common: {
    copy: string;
    copied: string;
    listen: string;
    stopAudio: string;
    clear: string;
    download: string;
    darkMode: string;
    lightMode: string;
    highContrast: string;
    skipToContent: string;
    backToHome: string;
    resetSettings: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    typography: string;
    motionFocus: string;
    language: string;
    shortcuts: string;
  };
}

export const LANGUAGE_OPTIONS: Array<{ code: UiLanguage; label: string; nativeLabel: string }> = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export const TRANSLATIONS: Record<UiLanguage, Translations> = {
  en: {
    nav: {
      home: 'Home',
      dashboard: 'Dashboard',
      read: 'Read Anything',
      captions: 'Live Captions',
      images: 'Image Understanding',
      simplify: 'Easy Reading',
      keyReading: 'Key Reading',
      settings: 'Settings',
      about: 'About',
      privacy: 'Privacy',
      openWorkspace: 'Open Workspace',
    },
    hero: {
      tagline: 'One Digital World. Accessible to Everyone.',
      title: 'Make text, speech, and images clear for every reader',
      subtitle:
        'A calm, reliable accessibility workspace combining browser-native speech tools with server-side AI image descriptions and plain-language simplification.',
      primaryCta: 'Open Accessibility Workspace',
      secondaryCta: 'Explore how it works',
    },
    common: {
      copy: 'Copy',
      copied: 'Copied',
      listen: 'Listen',
      stopAudio: 'Stop',
      clear: 'Clear',
      download: 'Download .txt',
      darkMode: 'Dark mode',
      lightMode: 'Light mode',
      highContrast: 'High contrast',
      skipToContent: 'Skip to main content',
      backToHome: 'Back to Home',
      resetSettings: 'Reset all settings',
    },
    settings: {
      title: 'Accessibility Settings',
      subtitle:
        'Adjust typography, contrast, motion, focus indicators, and language. Every option applies across the entire application immediately.',
      appearance: 'Display & Contrast',
      typography: 'Text Size & Font',
      motionFocus: 'Motion & Focus',
      language: 'Interface Language',
      shortcuts: 'Keyboard Shortcuts',
    },
  },
  es: {
    nav: {
      home: 'Inicio',
      dashboard: 'Panel',
      read: 'Leer texto',
      captions: 'Subtítulos',
      images: 'Imágenes',
      simplify: 'Lectura fácil',
      keyReading: 'Lectura clave',
      settings: 'Ajustes',
      about: 'Acerca de',
      privacy: 'Privacidad',
      openWorkspace: 'Abrir espacio',
    },
    hero: {
      tagline: 'Un Mundo Digital. Accesible para Todos.',
      title: 'Haz que textos, voz e imágenes sean claros para todos',
      subtitle:
        'Un espacio de accesibilidad que combina lectura y transcripción en el navegador con descripciones de imágenes y simplificación de texto mediante IA.',
      primaryCta: 'Abrir espacio de accesibilidad',
      secondaryCta: 'Cómo funciona',
    },
    common: {
      copy: 'Copiar',
      copied: 'Copiado',
      listen: 'Escuchar',
      stopAudio: 'Detener',
      clear: 'Limpiar',
      download: 'Descargar .txt',
      darkMode: 'Modo oscuro',
      lightMode: 'Modo claro',
      highContrast: 'Alto contraste',
      skipToContent: 'Saltar al contenido principal',
      backToHome: 'Volver al inicio',
      resetSettings: 'Restablecer ajustes',
    },
    settings: {
      title: 'Ajustes de accesibilidad',
      subtitle:
        'Ajusta tipografía, contraste, movimiento, indicadores de foco e idioma. Cada cambio se aplica al instante en toda la aplicación.',
      appearance: 'Pantalla y contraste',
      typography: 'Tamaño y fuente',
      motionFocus: 'Movimiento y foco',
      language: 'Idioma de la interfaz',
      shortcuts: 'Atajos de teclado',
    },
  },
  fr: {
    nav: {
      home: 'Accueil',
      dashboard: 'Tableau',
      read: 'Lecture vocale',
      captions: 'Sous-titres',
      images: 'Images',
      simplify: 'Lecture facile',
      keyReading: 'Points clés',
      settings: 'Paramètres',
      about: 'À propos',
      privacy: 'Confidentialité',
      openWorkspace: 'Ouvrir l’espace',
    },
    hero: {
      tagline: 'Un Monde Numérique. Accessible à Tous.',
      title: 'Rendez les textes, la voix et les images clairs pour chacun',
      subtitle:
        'Un espace d’accessibilité associant synthèse et dictée locales du navigateur à des descriptions d’images et une simplification de texte par IA.',
      primaryCta: 'Ouvrir l’espace d’accessibilité',
      secondaryCta: 'Découvrir le fonctionnement',
    },
    common: {
      copy: 'Copier',
      copied: 'Copié',
      listen: 'Écouter',
      stopAudio: 'Arrêter',
      clear: 'Effacer',
      download: 'Télécharger .txt',
      darkMode: 'Mode sombre',
      lightMode: 'Mode clair',
      highContrast: 'Contraste élevé',
      skipToContent: 'Aller au contenu principal',
      backToHome: 'Retour à l’accueil',
      resetSettings: 'Réinitialiser',
    },
    settings: {
      title: 'Paramètres d’accessibilité',
      subtitle:
        'Adaptez la typographie, le contraste, les animations, la mise au point clavier et la langue. Chaque réglage s’applique immédiatement.',
      appearance: 'Affichage et contraste',
      typography: 'Taille et police',
      motionFocus: 'Mouvement et focus',
      language: 'Langue de l’interface',
      shortcuts: 'Raccourcis clavier',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      dashboard: 'डैशबोर्ड',
      read: 'टेक्स्ट सुनें',
      captions: 'लाइव कैप्शन',
      images: 'छवि विवरण',
      simplify: 'सरल भाषा',
      keyReading: 'मुख्य बिंदु',
      settings: 'सेटिंग्स',
      about: 'परिचय',
      privacy: 'गोपनीयता',
      openWorkspace: 'वर्कस्पेस खोलें',
    },
    hero: {
      tagline: 'एक डिजिटल दुनिया। सबके लिए सुलभ।',
      title: 'हर पाठक के लिए टेक्स्ट, आवाज़ और छवियों को सरल बनाएं',
      subtitle:
        'ब्राउज़र-आधारित स्पीच टूल्स और सर्वर-साइड AI छवि विवरण व सरल भाषा सुविधाओं वाला एक विश्वसनीय एक्सेसिबिलिटी प्लेटफ़ॉर्म।',
      primaryCta: 'एक्सेसिबिलिटी वर्कस्पेस खोलें',
      secondaryCta: 'यह कैसे काम करता है',
    },
    common: {
      copy: 'कॉपी करें',
      copied: 'कॉपी हुआ',
      listen: 'सुनें',
      stopAudio: 'रोकें',
      clear: 'साफ़ करें',
      download: '.txt डाउनलोड',
      darkMode: 'डार्क मोड',
      lightMode: 'लाइट मोड',
      highContrast: 'उच्च कंट्रास्ट',
      skipToContent: 'मुख्य सामग्री पर जाएं',
      backToHome: 'होम पर लौटें',
      resetSettings: 'सेटिंग्स रीसेट करें',
    },
    settings: {
      title: 'एक्सेसिबिलिटी सेटिंग्स',
      subtitle:
        'फ़ॉन्ट आकार, कंट्रास्ट, मोशन, फ़ोकस इंडिकेटर और भाषा बदलें। हर विकल्प पूरे ऐप में तुरंत लागू होता है।',
      appearance: 'डिस्प्ले और कंट्रास्ट',
      typography: 'टेक्स्ट आकार और फ़ॉन्ट',
      motionFocus: 'मोशन और फ़ोकस',
      language: 'इंटरफ़ेस भाषा',
      shortcuts: 'कीबोर्ड शॉर्टकट',
    },
  },
};
