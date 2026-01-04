/**
 * Translation files for multi-language support
 */

export type Language = 'en' | 'es' | 'fr' | 'de';

export interface Translations {
  // Navigation
  nav: {
    home: string;
    menu: string;
    shop: string;
    loyalty: string;
    cart: string;
    account: string;
    admin: string;
    staff: string;
    signOut: string;
  };
  
  // Common
  common: {
    loading: string;
    error: string;
    success: string;
    search: string;
    filter: string;
    clearFilters: string;
    addToCart: string;
    quantity: string;
    price: string;
    total: string;
    subtotal: string;
    tax: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    view: string;
    download: string;
    print: string;
    reset: string;
  };
  
  // Menu page
  menu: {
    title: string;
    subtitle: string;
    allItems: string;
    soldOut: string;
    vegan: string;
    noItemsFound: string;
  };
  
  // Retail/Shop page
  shop: {
    title: string;
    subtitle: string;
    coffeeBeans: string;
    equipment: string;
    allCountries: string;
    allRoasts: string;
    lightRoast: string;
    mediumRoast: string;
    darkRoast: string;
    bagSize: string;
    grind: string;
    wholeBean: string;
    espresso: string;
    filter: string;
    frenchPress: string;
    noBeans: string;
  };
  
  // Checkout
  checkout: {
    title: string;
    guestInfo: string;
    pickupDetails: string;
    paymentMethod: string;
    loyaltyPoints: string;
    availablePoints: string;
    redeemPoints: string;
    specialInstructions: string;
    placeOrder: string;
    orderSummary: string;
    loyaltyDiscount: string;
  };
  
  // Order Success
  orderSuccess: {
    title: string;
    orderPlaced: string;
    orderId: string;
    downloadReceipt: string;
    estimatedReady: string;
  };
  
  // Account
  account: {
    title: string;
    profile: string;
    loyaltyPoints: string;
    recentOrders: string;
    noOrders: string;
    orderNumber: string;
    cancelOrder: string;
    downloadReceipt: string;
  };
  
  // Loyalty
  loyalty: {
    title: string;
    yourPoints: string;
    nextReward: string;
    howItWorks: string;
    earnPoints: string;
    pointValue: string;
    pointsNeverExpire: string;
    pointsHistory: string;
    noHistory: string;
  };
  
  // Cart
  cart: {
    title: string;
    emptyCart: string;
    continueShopping: string;
    proceedToCheckout: string;
    removeItem: string;
  };
  
  // Accessibility
  accessibility: {
    title: string;
    textSize: string;
    contrastMode: string;
    reduceMotion: string;
    resetSettings: string;
    small: string;
    normal: string;
    large: string;
    highContrast: string;
    normalContrast: string;
  };
  
  // Footer
  footer: {
    aboutUs: string;
    contact: string;
    privacyPolicy: string;
    termsOfService: string;
    allRightsReserved: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    nav: {
      home: 'Home',
      menu: 'Menu',
      shop: 'Shop',
      loyalty: 'Loyalty',
      cart: 'Cart',
      account: 'Account',
      admin: 'Admin',
      staff: 'Staff',
      signOut: 'Sign Out',
    },
    common: {
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      search: 'Search',
      filter: 'Filter',
      clearFilters: 'Clear Filters',
      addToCart: 'Add to Cart',
      quantity: 'Quantity',
      price: 'Price',
      total: 'Total',
      subtotal: 'Subtotal',
      tax: 'Tax',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      view: 'View',
      download: 'Download',
      print: 'Print',
      reset: 'Reset',
    },
    menu: {
      title: 'Our Menu',
      subtitle: 'Discover our carefully crafted selection',
      allItems: 'All Items',
      soldOut: 'Sold Out',
      vegan: 'Vegan',
      noItemsFound: 'No items found',
    },
    shop: {
      title: 'Retail Shop',
      subtitle: 'Take-home premium beans and brew gear',
      coffeeBeans: 'Coffee Beans',
      equipment: 'Equipment',
      allCountries: 'All Countries',
      allRoasts: 'All Roasts',
      lightRoast: 'Light',
      mediumRoast: 'Medium',
      darkRoast: 'Dark',
      bagSize: 'Bag Size',
      grind: 'Grind',
      wholeBean: 'Whole Bean',
      espresso: 'Espresso',
      filter: 'Filter',
      frenchPress: 'French Press',
      noBeans: 'No beans found matching your filters',
    },
    checkout: {
      title: 'Checkout',
      guestInfo: 'Guest Information',
      pickupDetails: 'Pickup Details',
      paymentMethod: 'Payment Method',
      loyaltyPoints: 'Loyalty Points',
      availablePoints: 'Available',
      redeemPoints: 'Redeem points',
      specialInstructions: 'Special Instructions',
      placeOrder: 'Place Order',
      orderSummary: 'Order Summary',
      loyaltyDiscount: 'Loyalty discount',
    },
    orderSuccess: {
      title: 'Order Placed Successfully!',
      orderPlaced: 'Your order was placed successfully',
      orderId: 'Order ID',
      downloadReceipt: 'Download Receipt',
      estimatedReady: 'Estimated ready time',
    },
    account: {
      title: 'My Account',
      profile: 'Profile',
      loyaltyPoints: 'Loyalty Points',
      recentOrders: 'Recent Orders',
      noOrders: 'No orders yet. Browse our menu to get started!',
      orderNumber: 'Order',
      cancelOrder: 'Cancel Order',
      downloadReceipt: 'Download Receipt',
    },
    loyalty: {
      title: 'Loyalty Rewards',
      yourPoints: 'Your Points',
      nextReward: 'Next Reward',
      howItWorks: 'How it Works',
      earnPoints: 'Earn 10 points per €1 spent',
      pointValue: '100 points = €5 off',
      pointsNeverExpire: 'Points never expire',
      pointsHistory: 'Points History',
      noHistory: 'No points history yet. Make your first order to start earning!',
    },
    cart: {
      title: 'Shopping Cart',
      emptyCart: 'Your cart is empty',
      continueShopping: 'Continue Shopping',
      proceedToCheckout: 'Proceed to Checkout',
      removeItem: 'Remove',
    },
    accessibility: {
      title: 'Accessibility Settings',
      textSize: 'Text Size',
      contrastMode: 'Contrast Mode',
      reduceMotion: 'Reduce Motion',
      resetSettings: 'Reset All',
      small: 'Small',
      normal: 'Normal',
      large: 'Large',
      highContrast: 'High Contrast',
      normalContrast: 'Normal Contrast',
    },
    footer: {
      aboutUs: 'About Us',
      contact: 'Contact',
      privacyPolicy: 'Privacy Policy',
      termsOfService: 'Terms of Service',
      allRightsReserved: 'All rights reserved',
    },
  },
  
  es: {
    nav: {
      home: 'Inicio',
      menu: 'Menú',
      shop: 'Tienda',
      loyalty: 'Lealtad',
      cart: 'Carrito',
      account: 'Cuenta',
      admin: 'Admin',
      staff: 'Personal',
      signOut: 'Cerrar Sesión',
    },
    common: {
      loading: 'Cargando...',
      error: 'Error',
      success: 'Éxito',
      search: 'Buscar',
      filter: 'Filtrar',
      clearFilters: 'Limpiar Filtros',
      addToCart: 'Añadir al Carrito',
      quantity: 'Cantidad',
      price: 'Precio',
      total: 'Total',
      subtotal: 'Subtotal',
      tax: 'Impuesto',
      save: 'Guardar',
      cancel: 'Cancelar',
      delete: 'Eliminar',
      edit: 'Editar',
      view: 'Ver',
      download: 'Descargar',
      print: 'Imprimir',
      reset: 'Restablecer',
    },
    menu: {
      title: 'Nuestro Menú',
      subtitle: 'Descubre nuestra selección cuidadosamente elaborada',
      allItems: 'Todos los Artículos',
      soldOut: 'Agotado',
      vegan: 'Vegano',
      noItemsFound: 'No se encontraron artículos',
    },
    shop: {
      title: 'Tienda Retail',
      subtitle: 'Granos premium y equipo de preparación para llevar',
      coffeeBeans: 'Granos de Café',
      equipment: 'Equipo',
      allCountries: 'Todos los Países',
      allRoasts: 'Todos los Tuestes',
      lightRoast: 'Claro',
      mediumRoast: 'Medio',
      darkRoast: 'Oscuro',
      bagSize: 'Tamaño de Bolsa',
      grind: 'Molido',
      wholeBean: 'Grano Entero',
      espresso: 'Espresso',
      filter: 'Filtro',
      frenchPress: 'Prensa Francesa',
      noBeans: 'No se encontraron granos que coincidan con sus filtros',
    },
    checkout: {
      title: 'Pagar',
      guestInfo: 'Información del Invitado',
      pickupDetails: 'Detalles de Recogida',
      paymentMethod: 'Método de Pago',
      loyaltyPoints: 'Puntos de Lealtad',
      availablePoints: 'Disponibles',
      redeemPoints: 'Canjear puntos',
      specialInstructions: 'Instrucciones Especiales',
      placeOrder: 'Realizar Pedido',
      orderSummary: 'Resumen del Pedido',
      loyaltyDiscount: 'Descuento por lealtad',
    },
    orderSuccess: {
      title: '¡Pedido Realizado con Éxito!',
      orderPlaced: 'Su pedido fue realizado con éxito',
      orderId: 'ID del Pedido',
      downloadReceipt: 'Descargar Recibo',
      estimatedReady: 'Tiempo estimado de preparación',
    },
    account: {
      title: 'Mi Cuenta',
      profile: 'Perfil',
      loyaltyPoints: 'Puntos de Lealtad',
      recentOrders: 'Pedidos Recientes',
      noOrders: '¡Aún no hay pedidos. Navegue por nuestro menú para comenzar!',
      orderNumber: 'Pedido',
      cancelOrder: 'Cancelar Pedido',
      downloadReceipt: 'Descargar Recibo',
    },
    loyalty: {
      title: 'Recompensas de Lealtad',
      yourPoints: 'Tus Puntos',
      nextReward: 'Próxima Recompensa',
      howItWorks: 'Cómo Funciona',
      earnPoints: 'Gana 10 puntos por cada €1 gastado',
      pointValue: '100 puntos = €5 de descuento',
      pointsNeverExpire: 'Los puntos nunca caducan',
      pointsHistory: 'Historial de Puntos',
      noHistory: '¡Aún no hay historial de puntos. Haga su primer pedido para comenzar a ganar!',
    },
    cart: {
      title: 'Carrito de Compras',
      emptyCart: 'Tu carrito está vacío',
      continueShopping: 'Continuar Comprando',
      proceedToCheckout: 'Proceder al Pago',
      removeItem: 'Eliminar',
    },
    accessibility: {
      title: 'Configuración de Accesibilidad',
      textSize: 'Tamaño del Texto',
      contrastMode: 'Modo de Contraste',
      reduceMotion: 'Reducir Movimiento',
      resetSettings: 'Restablecer Todo',
      small: 'Pequeño',
      normal: 'Normal',
      large: 'Grande',
      highContrast: 'Alto Contraste',
      normalContrast: 'Contraste Normal',
    },
    footer: {
      aboutUs: 'Sobre Nosotros',
      contact: 'Contacto',
      privacyPolicy: 'Política de Privacidad',
      termsOfService: 'Términos de Servicio',
      allRightsReserved: 'Todos los derechos reservados',
    },
  },
  
  fr: {
    nav: {
      home: 'Accueil',
      menu: 'Menu',
      shop: 'Boutique',
      loyalty: 'Fidélité',
      cart: 'Panier',
      account: 'Compte',
      admin: 'Admin',
      staff: 'Personnel',
      signOut: 'Déconnexion',
    },
    common: {
      loading: 'Chargement...',
      error: 'Erreur',
      success: 'Succès',
      search: 'Rechercher',
      filter: 'Filtrer',
      clearFilters: 'Effacer les Filtres',
      addToCart: 'Ajouter au Panier',
      quantity: 'Quantité',
      price: 'Prix',
      total: 'Total',
      subtotal: 'Sous-total',
      tax: 'Taxe',
      save: 'Enregistrer',
      cancel: 'Annuler',
      delete: 'Supprimer',
      edit: 'Modifier',
      view: 'Voir',
      download: 'Télécharger',
      print: 'Imprimer',
      reset: 'Réinitialiser',
    },
    menu: {
      title: 'Notre Menu',
      subtitle: 'Découvrez notre sélection soigneusement élaborée',
      allItems: 'Tous les Articles',
      soldOut: 'Épuisé',
      vegan: 'Végétalien',
      noItemsFound: 'Aucun article trouvé',
    },
    shop: {
      title: 'Boutique',
      subtitle: 'Grains premium et équipement à emporter',
      coffeeBeans: 'Grains de Café',
      equipment: 'Équipement',
      allCountries: 'Tous les Pays',
      allRoasts: 'Toutes les Torréfactions',
      lightRoast: 'Légère',
      mediumRoast: 'Moyenne',
      darkRoast: 'Foncée',
      bagSize: 'Taille du Sac',
      grind: 'Mouture',
      wholeBean: 'Grain Entier',
      espresso: 'Espresso',
      filter: 'Filtre',
      frenchPress: 'Presse Française',
      noBeans: 'Aucun grain correspondant à vos filtres',
    },
    checkout: {
      title: 'Paiement',
      guestInfo: 'Informations de l\'Invité',
      pickupDetails: 'Détails de Retrait',
      paymentMethod: 'Méthode de Paiement',
      loyaltyPoints: 'Points de Fidélité',
      availablePoints: 'Disponibles',
      redeemPoints: 'Échanger des points',
      specialInstructions: 'Instructions Spéciales',
      placeOrder: 'Passer la Commande',
      orderSummary: 'Résumé de la Commande',
      loyaltyDiscount: 'Réduction fidélité',
    },
    orderSuccess: {
      title: 'Commande Passée avec Succès!',
      orderPlaced: 'Votre commande a été passée avec succès',
      orderId: 'ID de Commande',
      downloadReceipt: 'Télécharger le Reçu',
      estimatedReady: 'Heure estimée de préparation',
    },
    account: {
      title: 'Mon Compte',
      profile: 'Profil',
      loyaltyPoints: 'Points de Fidélité',
      recentOrders: 'Commandes Récentes',
      noOrders: 'Aucune commande pour le moment. Parcourez notre menu pour commencer!',
      orderNumber: 'Commande',
      cancelOrder: 'Annuler la Commande',
      downloadReceipt: 'Télécharger le Reçu',
    },
    loyalty: {
      title: 'Récompenses de Fidélité',
      yourPoints: 'Vos Points',
      nextReward: 'Prochaine Récompense',
      howItWorks: 'Comment ça Marche',
      earnPoints: 'Gagnez 10 points par €1 dépensé',
      pointValue: '100 points = 5€ de réduction',
      pointsNeverExpire: 'Les points n\'expirent jamais',
      pointsHistory: 'Historique des Points',
      noHistory: 'Pas encore d\'historique de points. Passez votre première commande pour commencer à gagner!',
    },
    cart: {
      title: 'Panier d\'Achat',
      emptyCart: 'Votre panier est vide',
      continueShopping: 'Continuer les Achats',
      proceedToCheckout: 'Procéder au Paiement',
      removeItem: 'Supprimer',
    },
    accessibility: {
      title: 'Paramètres d\'Accessibilité',
      textSize: 'Taille du Texte',
      contrastMode: 'Mode de Contraste',
      reduceMotion: 'Réduire le Mouvement',
      resetSettings: 'Tout Réinitialiser',
      small: 'Petit',
      normal: 'Normal',
      large: 'Grand',
      highContrast: 'Contraste Élevé',
      normalContrast: 'Contraste Normal',
    },
    footer: {
      aboutUs: 'À Propos',
      contact: 'Contact',
      privacyPolicy: 'Politique de Confidentialité',
      termsOfService: 'Conditions d\'Utilisation',
      allRightsReserved: 'Tous droits réservés',
    },
  },
  
  de: {
    nav: {
      home: 'Startseite',
      menu: 'Menü',
      shop: 'Shop',
      loyalty: 'Treue',
      cart: 'Warenkorb',
      account: 'Konto',
      admin: 'Admin',
      staff: 'Personal',
      signOut: 'Abmelden',
    },
    common: {
      loading: 'Wird geladen...',
      error: 'Fehler',
      success: 'Erfolg',
      search: 'Suchen',
      filter: 'Filtern',
      clearFilters: 'Filter Löschen',
      addToCart: 'In den Warenkorb',
      quantity: 'Menge',
      price: 'Preis',
      total: 'Gesamt',
      subtotal: 'Zwischensumme',
      tax: 'Steuer',
      save: 'Speichern',
      cancel: 'Abbrechen',
      delete: 'Löschen',
      edit: 'Bearbeiten',
      view: 'Ansehen',
      download: 'Herunterladen',
      print: 'Drucken',
      reset: 'Zurücksetzen',
    },
    menu: {
      title: 'Unser Menü',
      subtitle: 'Entdecken Sie unsere sorgfältig zusammengestellte Auswahl',
      allItems: 'Alle Artikel',
      soldOut: 'Ausverkauft',
      vegan: 'Vegan',
      noItemsFound: 'Keine Artikel gefunden',
    },
    shop: {
      title: 'Einzelhandelsgeschäft',
      subtitle: 'Premium-Bohnen und Brühgeräte zum Mitnehmen',
      coffeeBeans: 'Kaffeebohnen',
      equipment: 'Ausrüstung',
      allCountries: 'Alle Länder',
      allRoasts: 'Alle Röstungen',
      lightRoast: 'Hell',
      mediumRoast: 'Mittel',
      darkRoast: 'Dunkel',
      bagSize: 'Beutelgröße',
      grind: 'Mahlung',
      wholeBean: 'Ganze Bohne',
      espresso: 'Espresso',
      filter: 'Filter',
      frenchPress: 'French Press',
      noBeans: 'Keine Bohnen gefunden, die Ihren Filtern entsprechen',
    },
    checkout: {
      title: 'Kasse',
      guestInfo: 'Gast-Informationen',
      pickupDetails: 'Abholdetails',
      paymentMethod: 'Zahlungsmethode',
      loyaltyPoints: 'Treuepunkte',
      availablePoints: 'Verfügbar',
      redeemPoints: 'Punkte einlösen',
      specialInstructions: 'Spezielle Anweisungen',
      placeOrder: 'Bestellung Aufgeben',
      orderSummary: 'Bestellübersicht',
      loyaltyDiscount: 'Treuerabatt',
    },
    orderSuccess: {
      title: 'Bestellung Erfolgreich Aufgegeben!',
      orderPlaced: 'Ihre Bestellung wurde erfolgreich aufgegeben',
      orderId: 'Bestell-ID',
      downloadReceipt: 'Quittung Herunterladen',
      estimatedReady: 'Geschätzte Zubereitungszeit',
    },
    account: {
      title: 'Mein Konto',
      profile: 'Profil',
      loyaltyPoints: 'Treuepunkte',
      recentOrders: 'Letzte Bestellungen',
      noOrders: 'Noch keine Bestellungen. Schauen Sie sich unser Menü an, um zu beginnen!',
      orderNumber: 'Bestellung',
      cancelOrder: 'Bestellung Stornieren',
      downloadReceipt: 'Quittung Herunterladen',
    },
    loyalty: {
      title: 'Treueprämien',
      yourPoints: 'Ihre Punkte',
      nextReward: 'Nächste Belohnung',
      howItWorks: 'Wie es Funktioniert',
      earnPoints: 'Verdienen Sie 10 Punkte pro ausgegebenem €1',
      pointValue: '100 Punkte = 5€ Rabatt',
      pointsNeverExpire: 'Punkte verfallen nie',
      pointsHistory: 'Punkte-Historie',
      noHistory: 'Noch keine Punkte-Historie. Geben Sie Ihre erste Bestellung auf, um zu beginnen!',
    },
    cart: {
      title: 'Einkaufswagen',
      emptyCart: 'Ihr Warenkorb ist leer',
      continueShopping: 'Weiter Einkaufen',
      proceedToCheckout: 'Zur Kasse Gehen',
      removeItem: 'Entfernen',
    },
    accessibility: {
      title: 'Barrierefreiheitseinstellungen',
      textSize: 'Textgröße',
      contrastMode: 'Kontrastmodus',
      reduceMotion: 'Bewegung Reduzieren',
      resetSettings: 'Alle Zurücksetzen',
      small: 'Klein',
      normal: 'Normal',
      large: 'Groß',
      highContrast: 'Hoher Kontrast',
      normalContrast: 'Normaler Kontrast',
    },
    footer: {
      aboutUs: 'Über Uns',
      contact: 'Kontakt',
      privacyPolicy: 'Datenschutzrichtlinie',
      termsOfService: 'Nutzungsbedingungen',
      allRightsReserved: 'Alle Rechte vorbehalten',
    },
  },
};

