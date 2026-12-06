// Catalogue initial issu du site et vérifié contre les prix serveur.
export const BASE_PRODUCTS = [
  {
    "id": "vpn-premium",
    "icon": "fa-shield-halved",
    "name": "CONNEXION ILLIMITÉ 🇧🇫🇳🇪🇹🇬🇨🇮",
    "price": 700,
    "cat": "vpn",
    "badge": "vpn",
    "short": "Connexion premium illimitée Orange, Moov-Africa, MTN.",
    "desc": "Service VPN Premium haute performance via Orange, Moov-Africa, MTN sur les pays Burkina Faso, Togo, Niger, Cameroun, RD Congo. Compatible Dark Tunnel, NPV Tunnel, HTTP Custom, SSH Custom, Netmod.",
    "grad": "linear-gradient(135deg,#d01414,#7c3aed)",
    "tags": [
      "<i class=\"fa-solid fa-bolt\"></i> Premium haute vitesse",
      "<i class=\"fa-solid fa-earth-africa\"></i> Burkina Faso, Togo, Niger, Cameroun, RD Congo",
      "<i class=\"fa-solid fa-shield-halved\"></i> Dark Tunnel • NPV"
    ],
    "vpnOptions": [
      {
        "label": "1 Semaine",
        "price": 700,
        "wa": "Bonjour, je veux commander CONNEXION ILLIMITÉ 1 Semaine à 700 XOF"
      },
      {
        "label": "2 Semaines",
        "price": 1000,
        "wa": "Bonjour, je veux commander CONNEXION ILLIMITÉ 2 Semaines à 1000 XOF"
      },
      {
        "label": "1 Mois",
        "price": 1500,
        "wa": "Bonjour, je veux commander CONNEXION ILLIMITÉ 1 Mois à 1500 XOF"
      }
    ],
    "wa": "Bonjour, je veux commander CONNEXION ILLIMITÉ"
  },
  {
    "id": "script-vps-multiprotocole",
    "icon": "fa-server",
    "name": "SCRIPT VPS A MULTIPROTOCOLE",
    "price": 15000,
    "cat": "vpn",
    "badge": "new",
    "short": "Script VPS multiprotocole pour vos configurations réseau.",
    "desc": "Script VPS à multiprotocole pour la configuration de plusieurs protocoles sur votre serveur VPS.",
    "grad": "linear-gradient(135deg,#0f172a,#0e7490)",
    "tags": [
      "<i class=\"fa-solid fa-server\"></i> VPS",
      "<i class=\"fa-solid fa-network-wired\"></i> Multiprotocole",
      "<i class=\"fa-solid fa-gears\"></i> Configuration"
    ],
    "wa": "Bonjour, je veux commander SCRIPT VPS A MULTIPROTOCOLE à 15000 XOF"
  },
  {
    "id": "telegram-sans-frais",
    "icon": "fa-paper-plane",
    "name": "TELEGRAM SANS FRAIS",
    "price": 5000,
    "cat": "formation",
    "badge": "form",
    "short": "Formation : 5 000 XOF. Récupération de votre compte : 2 000 XOF.",
    "desc": "Choisissez entre la formation Telegram sans frais à 5 000 XOF et l'accompagnement pour récupérer votre propre compte Telegram à 2 000 XOF.",
    "grad": "linear-gradient(135deg,#0088cc,#0f766e)",
    "tags": [
      "<i class=\"fa-solid fa-graduation-cap\"></i> Formation",
      "<i class=\"fa-solid fa-user-shield\"></i> Récupération de compte"
    ],
    "vpnOptions": [
      {
        "label": "Formation",
        "price": 5000,
        "wa": "Bonjour, je veux commander la formation TELEGRAM SANS FRAIS à 5000 XOF"
      },
      {
        "label": "Récupération de compte",
        "price": 2000,
        "wa": "Bonjour, je veux récupérer mon compte TELEGRAM SANS FRAIS à 2000 XOF"
      }
    ],
    "wa": "Bonjour, je veux commander TELEGRAM SANS FRAIS"
  },
  {
    "id": "creation-video-ia",
    "icon": "fa-video",
    "name": "CRÉATION DE VIDÉO OU PUB AVEC L'IA",
    "price": 5000,
    "cat": "ia",
    "badge": "new",
    "short": "Création de vidéos et de publicités avec l'intelligence artificielle.",
    "desc": "Service de création de vidéos ou de publicités à l'aide de l'intelligence artificielle, au prix de 5 000 XOF.",
    "grad": "linear-gradient(135deg,#6d28d9,#db2777)",
    "tags": [
      "<i class=\"fa-solid fa-wand-magic-sparkles\"></i> Intelligence artificielle",
      "<i class=\"fa-solid fa-film\"></i> Vidéo & Publicité"
    ],
    "wa": "Bonjour, je veux commander CRÉATION DE VIDÉO OU PUB AVEC L'IA à 5000 XOF"
  },
  {
    "id": "bibliotheque-apk-premium",
    "icon": "fa-mobile-screen",
    "name": "BIBLIOTHÈQUE D'APK PREMIUM",
    "price": 4000,
    "cat": "ia",
    "badge": "new",
    "short": "Bibliothèque d'applications APK premium.",
    "desc": "Accès à une bibliothèque d'applications APK premium à 4 000 XOF.",
    "grad": "linear-gradient(135deg,#047857,#0d9488)",
    "tags": [
      "<i class=\"fa-solid fa-mobile-screen-button\"></i> APK",
      "<i class=\"fa-solid fa-box-archive\"></i> Bibliothèque premium"
    ],
    "wa": "Bonjour, je veux commander BIBLIOTHÈQUE D'APK PREMIUM à 4000 XOF"
  },
  {
    "id": "dark-gpt",
    "icon": "fa-robot",
    "name": "DARK GPT",
    "price": 5000,
    "cat": "ia",
    "badge": "new",
    "short": "IA sans restriction — posez n'importe quelle question.",
    "desc": "Dark GPT à 5000 FCFA. Une intelligence artificielle sans limites qui répond à n'importe quelle question sans restriction. Idéal pour les professionnels cherchant des réponses sans filtre.",
    "grad": "linear-gradient(135deg,#111827,#374151)",
    "tags": [
      "<i class=\"fa-solid fa-unlock\"></i> Sans restriction",
      "<i class=\"fa-solid fa-infinity\"></i> Réponses illimitées",
      "<i class=\"fa-solid fa-robot\"></i> IA avancée"
    ],
    "wa": "Bonjour, je veux commander DARK GPT à 5000 XOF"
  },
  {
    "id": "bot-telegram",
    "icon": "fa-paper-plane",
    "name": "FORMATION BOT TELEGRAM",
    "price": 8000,
    "cat": "formation",
    "badge": "form",
    "short": "Formation complète création et développement de bot Telegram.",
    "desc": "Formation et création de bot Telegram à 8000 FCFA. Apprenez à créer des bots Telegram puissants de A à Z. Automatisez vos canaux, créez des boutiques, gérez votre communauté.",
    "grad": "linear-gradient(135deg,#0088cc,#006ba8)",
    "tags": [
      "<i class=\"fa-solid fa-graduation-cap\"></i> Formation complète",
      "<i class=\"fa-solid fa-robot\"></i> Bot professionnel",
      "<i class=\"fa-solid fa-gears\"></i> Automatisation"
    ],
    "wa": "Bonjour, je veux commander FORMATION BOT TELEGRAM à 8000 XOF"
  },
  {
    "id": "modif-apps",
    "icon": "fa-gear",
    "name": "MODIFICATEUR D'APPLICATIONS",
    "price": 4000,
    "cat": "ia",
    "badge": "new",
    "short": "Outil de modification d'applications mobiles.",
    "desc": "Outil Modificateur d'Applications à 4000 FCFA. Modifiez et personnalisez vos applications mobiles selon vos besoins. Débloquez des fonctionnalités premium, personnalisez l'interface et bien plus.",
    "grad": "linear-gradient(135deg,#059669,#047857)",
    "tags": [
      "<i class=\"fa-solid fa-wrench\"></i> Apps modifiées",
      "<i class=\"fa-solid fa-star\"></i> Fonctions premium",
      "<i class=\"fa-solid fa-mobile-screen\"></i> Android & iOS"
    ],
    "wa": "Bonjour, je veux commander MODIFICATEUR D'APPLICATIONS à 4000 XOF"
  },
  {
    "id": "boost-social-form",
    "icon": "fa-chart-line",
    "name": "FORMATION BOOSTAGE DE COMPTE",
    "price": 20000,
    "cat": "formation",
    "badge": "form",
    "short": "Formation complète stratégie de boostage sur les réseaux sociaux.",
    "desc": "Formation Boostage de Compte à 20000 FCFA. Maîtrisez toutes les stratégies de croissance sur Instagram, Facebook, TikTok et YouTube. Techniques avancées d'acquisition d'audience et de monétisation.",
    "grad": "linear-gradient(135deg,#f59e0b,#d97706)",
    "tags": [
      "<i class=\"fa-solid fa-share-nodes\"></i> Instagram • TikTok • FB",
      "<i class=\"fa-solid fa-lightbulb\"></i> Stratégies avancées",
      "<i class=\"fa-solid fa-coins\"></i> Monétisation"
    ],
    "wa": "Bonjour, je veux commander FORMATION BOOSTAGE DE COMPTE à 20000 XOF"
  },
  {
    "id": "paypal",
    "icon": "fa-briefcase",
    "name": "PAYPAL PROFESSIONNEL",
    "price": 4000,
    "cat": "comptes",
    "badge": "hot",
    "short": "Compte PayPal vérifié, limites élevées, accepté mondialement.",
    "desc": "Compte PayPal professionnel entièrement vérifié avec des limites élevées. Accepté dans 200+ pays pour vos transactions en ligne, e-commerce et paiements internationaux.",
    "grad": "linear-gradient(135deg,#003087,#009cde)",
    "tags": [
      "<i class=\"fa-solid fa-circle-check\"></i> Vérifié",
      "<i class=\"fa-solid fa-earth-africa\"></i> Mondial",
      "<i class=\"fa-solid fa-bolt\"></i> Rapide"
    ],
    "wa": "Bonjour, je veux commander PAYPAL PROFESSIONNEL (4000 XOF)"
  },
  {
    "id": "tiktok",
    "icon": "fa-music",
    "name": "MONÉTISATION DE COMPTE SOCIAL",
    "price": 2500,
    "cat": "social",
    "badge": "hot",
    "short": "Compte TikTok prêt pour la monétisation, Creator Fund activé.",
    "desc": "Compte TikTok prêt pour la monétisation via le Creator Fund. Followers actifs, engagement naturel, idéal pour lancer votre carrière créative sur TikTok.",
    "grad": "linear-gradient(135deg,#010101,#69c9d0)",
    "tags": [
      "<i class=\"fa-solid fa-clapperboard\"></i> Creator Fund",
      "<i class=\"fa-solid fa-users\"></i> Followers actifs"
    ],
    "wa": "Bonjour, je veux commander MONÉTISATION DE COMPTE SOCIAL (2500 XOF)"
  },
  {
    "id": "whatsapp-bot",
    "icon": "fa-comment-dots",
    "name": "DEPLOYEMENT BOT WHATSAPP",
    "price": 1000,
    "cat": "ia",
    "badge": "new",
    "short": "Bot WhatsApp + Formation complète. Automatisez vos messages.",
    "desc": "Déploiement de Bot WhatsApp professionnel avec formation complète incluse. Automatisez vos messages, configurez des réponses automatiques et faites des envois en masse. Idéal pour entrepreneurs et PME.",
    "grad": "linear-gradient(135deg,#25d366,#128c7e)",
    "tags": [
      "<i class=\"fa-solid fa-robot\"></i> Automatisation",
      "<i class=\"fa-solid fa-book-open\"></i> Formation incluse"
    ],
    "vpnOptions": [
      {
        "label": "1 mois",
        "price": 1000,
        "wa": "Bonjour, je veux commander DEPLOYEMENT BOT WHATSAPP — 1 mois (1000 XOF)"
      },
      {
        "label": "2 mois",
        "price": 2000,
        "wa": "Bonjour, je veux commander DEPLOYEMENT BOT WHATSAPP — 2 mois (2000 XOF)"
      },
      {
        "label": "3 mois",
        "price": 3000,
        "wa": "Bonjour, je veux commander DEPLOYEMENT BOT WHATSAPP — 3 mois (3000 XOF)"
      }
    ]
  },
  {
    "id": "numero",
    "icon": "fa-phone",
    "name": "NUMÉRO VIRTUEL ILLIMITÉ",
    "price": 4000,
    "cat": "comptes",
    "badge": null,
    "short": "Numéro étranger 100% anonyme pour communications confidentielles.",
    "desc": "Numéro de téléphone virtuel illimité et 100% anonyme pour vos communications confidentielles. Compatible WhatsApp, Telegram, Snapchat. Idéal pour créer des comptes ou préserver votre vie privée.",
    "grad": "linear-gradient(135deg,#434343,#000)",
    "tags": [
      "<i class=\"fa-solid fa-lock\"></i> Anonyme",
      "<i class=\"fa-solid fa-mobile-screen\"></i> Multi-apps",
      "<i class=\"fa-solid fa-bolt\"></i> Livraison immédiate"
    ],
    "wa": "Bonjour, je veux commander NUMÉRO VIRTUEL ILLIMITÉ (4000 XOF)"
  },
  {
    "id": "cybersec",
    "icon": "fa-user-secret",
    "name": "FORMATION HACKING",
    "price": 3500,
    "cat": "formation",
    "badge": "form",
    "short": "Formation en cybersécurité éthique. Techniques avancées.",
    "desc": "Formation complète en cybersécurité éthique. Apprenez les techniques des hackers pour mieux protéger vos systèmes. Du niveau débutant à expert, avec outils professionnels.",
    "grad": "linear-gradient(135deg,#0f0c29,#302b63)",
    "tags": [
      "<i class=\"fa-solid fa-book\"></i> Formation complète",
      "<i class=\"fa-solid fa-shield-halved\"></i> Éthique",
      "<i class=\"fa-solid fa-graduation-cap\"></i> Certificat"
    ],
    "wa": "Bonjour, je veux commander FORMATION HACKING (3500 XOF)"
  },
  {
    "id": "boost",
    "icon": "fa-arrow-trend-up",
    "name": "BOOSTAGE RÉSEAUX SOCIAUX",
    "price": 2000,
    "cat": "social",
    "badge": null,
    "short": "Boostez vos abonnés, likes, vues et commentaires sur tous vos réseaux.",
    "desc": "Boostez votre présence sur Instagram, Facebook, TikTok et YouTube : abonnés, likes, vues et commentaires. Livraison progressive et naturelle, aucun risque de bannissement. Tarifs à partir de 2000 XOF pour 1000 abonnés, 1500 XOF pour 1000 likes et 500 XOF pour 1000 vues. Commentaires disponibles sur devis, nous contacter.",
    "grad": "linear-gradient(135deg,#f7971e,#ffd200)",
    "tags": [
      "<i class=\"fa-solid fa-mobile-screen\"></i> Multi-plateformes",
      "<i class=\"fa-solid fa-circle-check\"></i> Garantis"
    ],
    "vpnOptions": [
      {
        "label": "1000 Abonnés",
        "price": 2000,
        "wa": "Bonjour, je veux commander BOOSTAGE RÉSEAUX SOCIAUX — 1000 Abonnés à 2000 XOF"
      },
      {
        "label": "1000 Likes",
        "price": 1500,
        "wa": "Bonjour, je veux commander BOOSTAGE RÉSEAUX SOCIAUX — 1000 Likes à 1500 XOF"
      },
      {
        "label": "1000 Vues",
        "price": 500,
        "wa": "Bonjour, je veux commander BOOSTAGE RÉSEAUX SOCIAUX — 1000 Vues à 500 XOF"
      }
    ],
    "wa": "Bonjour, je veux commander BOOSTAGE RÉSEAUX SOCIAUX"
  },
  {
    "id": "netflix",
    "icon": "fa-film",
    "name": "APPLICATION NETFLIX CRACKER",
    "price": 2500,
    "cat": "streaming",
    "badge": "hot",
    "short": "Application Netflix Cracker, compatible Android, iOS, PC, Smart TV et tablette.",
    "desc": "Application Netflix Cracker à 2500 FCFA. Compatible Android, iOS, PC, Smart TV et tablette. Profitez de toutes les séries, films et documentaires en illimité sur vos appareils préférés.",
    "grad": "linear-gradient(135deg,#e50914,#831010)",
    "tags": [
      "<i class=\"fa-solid fa-mobile-screen\"></i> Android • iOS • PC",
      "<i class=\"fa-solid fa-tv\"></i> Smart TV & Tablette"
    ],
    "wa": "Bonjour, je veux commander APPLICATION NETFLIX CRACKER (2500 XOF)"
  },
  {
    "id": "formation-trading",
    "icon": "fa-money-bill-trend-up",
    "name": "FORMATION TRADING COMPLET",
    "price": 8000,
    "cat": "formation",
    "badge": "form",
    "short": "Formation complète trading — Forex, crypto, analyse technique.",
    "desc": "Formation Trading Complet à 8000 FCFA. Apprenez le trading de A à Z : analyse technique, gestion du risque, stratégies Forex et crypto. Formation adaptée aux débutants comme aux confirmés.",
    "grad": "linear-gradient(135deg,#10a37f,#065f46)",
    "tags": [
      "<i class=\"fa-solid fa-chart-column\"></i> Analyse technique",
      "<i class=\"fa-solid fa-coins\"></i> Forex & Crypto",
      "<i class=\"fa-solid fa-graduation-cap\"></i> A-Z complet"
    ],
    "wa": "Bonjour, je veux commander FORMATION TRADING COMPLET (8000 XOF)"
  },
  {
    "id": "vpn-formation",
    "icon": "fa-globe",
    "name": "FORMATION VPN ET VPS",
    "price": 35000,
    "cat": "formation",
    "badge": "form",
    "short": "Formation complète VPN/VPS et infrastructure réseau sécurisée.",
    "desc": "Formation complète VPN et VPS et infrastructure réseau sécurisée. Apprenez à configurer vos propres serveurs, créer des tunnels VPN et déployer des applications web sécurisées.",
    "grad": "linear-gradient(135deg,#1a1a2e,#16213e)",
    "tags": [
      "<i class=\"fa-solid fa-book\"></i> A-Z complet",
      "<i class=\"fa-solid fa-desktop\"></i> VPS inclus",
      "<i class=\"fa-solid fa-infinity\"></i> Accès à vie"
    ],
    "wa": "Bonjour, je veux commander FORMATION VPN ET VPS (35000 XOF)"
  },
  {
    "id": "iptv",
    "icon": "fa-tv",
    "name": "INSTALLATION IPTV ILLIMITÉ",
    "price": 4000,
    "cat": "streaming",
    "badge": null,
    "short": "Des milliers de chaînes du monde entier en HD/4K.",
    "desc": "Accédez à plus de 5000 chaînes télévisées du monde entier en HD et 4K. Films, séries, sport en direct, chaînes africaines et internationales. Compatible Android, Smart TV, PC et tablette.",
    "grad": "linear-gradient(135deg,#4facfe,#00f2fe)",
    "tags": [
      "<i class=\"fa-solid fa-satellite-dish\"></i> +5000 chaînes",
      "<i class=\"fa-solid fa-futbol\"></i> Sport LIVE",
      "<i class=\"fa-solid fa-mobile-screen\"></i> Multi-appareils"
    ],
    "wa": "Bonjour, je veux commander INSTALLATION IPTV ILLIMITÉ (4000 XOF)"
  },
  {
    "id": "formation-web",
    "icon": "fa-laptop-code",
    "name": "FORMATION CRÉATION SITE WEB PRO",
    "price": 10000,
    "cat": "formation",
    "badge": "form",
    "short": "HTML, CSS, WordPress, e-commerce — formation complète.",
    "desc": "Formation complète création de site web. Du HTML/CSS aux sites WordPress professionnels avec boutique e-commerce WooCommerce, SEO et référencement naturel inclus.",
    "grad": "linear-gradient(135deg,#667eea,#764ba2)",
    "tags": [
      "<i class=\"fa-solid fa-laptop\"></i> HTML/CSS/JS",
      "<i class=\"fa-solid fa-cart-shopping\"></i> E-commerce",
      "<i class=\"fa-solid fa-magnifying-glass\"></i> SEO inclus"
    ],
    "wa": "Bonjour, je veux commander FORMATION CRÉATION SITE WEB PRO (10000 XOF)"
  },
  {
    "id": "telegram",
    "icon": "fa-paper-plane",
    "name": "TELEGRAM PREMIUM",
    "price": 1500,
    "cat": "comptes",
    "badge": null,
    "short": "Telegram Premium : fichiers 4GB, stories exclusives, sans pubs.",
    "desc": "Telegram Premium avec toutes les fonctionnalités exclusives. Envoi de fichiers jusqu'à 4GB, stories et emoji premium, sans publicités et vitesse de téléchargement boostée.",
    "grad": "linear-gradient(135deg,#0088cc,#004e8f)",
    "tags": [
      "<i class=\"fa-solid fa-folder\"></i> Fichiers 4GB",
      "<i class=\"fa-solid fa-ban\"></i> Sans pubs",
      "<i class=\"fa-solid fa-star\"></i> Premium exclusif"
    ],
    "vpnOptions": [
      {
        "label": "1 Semaine",
        "price": 1500,
        "wa": "Bonjour, je veux commander TELEGRAM PREMIUM 1 Semaine à 1500 XOF"
      },
      {
        "label": "1 Mois",
        "price": 3500,
        "wa": "Bonjour, je veux commander TELEGRAM PREMIUM 1 Mois à 3500 XOF"
      }
    ],
    "wa": "Bonjour, je veux commander TELEGRAM PREMIUM"
  },
  {
    "id": "adblock",
    "icon": "fa-ban",
    "name": "BLOQUEUR DE PUBLICITÉS",
    "price": 1000,
    "cat": "ia",
    "badge": "new",
    "short": "Solution blocage publicités sur tous vos appareils.",
    "desc": "Solution complète de blocage des publicités sur tous vos appareils. Plus de pubs intrusives, navigation plus rapide, économies de données mobiles et protection contre les malwares.",
    "grad": "linear-gradient(135deg,#e74c3c,#c0392b)",
    "tags": [
      "<i class=\"fa-solid fa-mobile-screen\"></i> Android/iPhone/PC",
      "<i class=\"fa-solid fa-bolt\"></i> Vitesse boostée"
    ],
    "wa": "Bonjour, je veux commander BLOQUEUR DE PUBLICITES (1000 XOF)"
  },
  {
    "id": "v2ray",
    "icon": "fa-lock",
    "name": "APPLICATION POUR AVOIR DES COMPTES VLESS, VMESS, ET TROJAN ILLIMITÉ",
    "price": 3500,
    "cat": "vpn",
    "badge": "vpn",
    "short": "Comptes VLESS/VMess/Trojan illimités, navigation ultra-sécurisée.",
    "desc": "Comptes VLESS, VMess et Trojan illimités pour une navigation ultra-sécurisée et anonyme. Contournez toutes les restrictions géographiques avec les protocoles VPN les plus avancés du marché.",
    "grad": "linear-gradient(135deg,#2c3e50,#3498db)",
    "tags": [
      "<i class=\"fa-solid fa-earth-africa\"></i> 50+ pays",
      "<i class=\"fa-solid fa-infinity\"></i> Illimité",
      "<i class=\"fa-solid fa-lock\"></i> Zéro log"
    ],
    "wa": "Bonjour, je veux commander APPLICATION D'ACCÈS VLESS, VMESS, TROJAN ILLIMITÉ (3500 XOF)"
  },
  {
    "id": "vpn-revendeur",
    "icon": "fa-shield-halved",
    "name": "COMPTE REVENDEUR SLOWDNS",
    "price": 3500,
    "cat": "vpn",
    "badge": "vpn",
    "short": "Compte revendeur SlowDNS premium. Revendez et gagnez.",
    "desc": "Compte revendeur SlowDNS premium pour créer votre propre business. Panneau de gestion clients inclus, marges bénéficiaires élevées et support technique prioritaire. Formation business incluse.",
    "grad": "linear-gradient(135deg,#134e5e,#71b280)",
    "tags": [
      "<i class=\"fa-solid fa-briefcase\"></i> Business VPN",
      "<i class=\"fa-solid fa-users\"></i> Gestion clients",
      "<i class=\"fa-solid fa-book\"></i> Formation incluse"
    ],
    "vpnOptions": [
      {
        "label": "15 Utilisateurs",
        "price": 3500,
        "wa": "Bonjour, je veux commander COMPTE REVENDEUR SLOWDNS pour 15 utilisateurs à 3500 XOF"
      },
      {
        "label": "30 Utilisateurs",
        "price": 7000,
        "wa": "Bonjour, je veux commander COMPTE REVENDEUR SLOWDNS pour 30 utilisateurs à 7000 XOF"
      }
    ],
    "wa": "Bonjour, je veux commander COMPTE REVENDEUR SLOWDNS"
  },
  {
    "id": "vps-vierge",
    "icon": "fa-server",
    "name": "VPS VIERGE",
    "price": 3500,
    "cat": "vpn",
    "badge": "new",
    "short": "Serveur VPS vierge, prêt à configurer selon vos besoins.",
    "desc": "VPS Vierge à 3500 FCFA. Serveur privé virtuel entièrement vierge prêt à déployer. Idéal pour héberger vos sites, bots, VPN ou applications. Accès root complet, IP dédiée, bande passante illimitée.",
    "grad": "linear-gradient(135deg,#1a1a2e,#e94560)",
    "tags": [
      "<i class=\"fa-solid fa-desktop\"></i> Accès root complet",
      "<i class=\"fa-solid fa-globe\"></i> IP dédiée",
      "<i class=\"fa-solid fa-bolt\"></i> Haute performance"
    ],
    "wa": "Bonjour, je veux commander VPS VIERGE (3500 XOF)"
  },
  {
    "id": "formation-vps-vpn",
    "icon": "fa-graduation-cap",
    "name": "FORMATION COMPLÈTE VPS ET CONFIGURATION VPN",
    "price": 8000,
    "cat": "formation",
    "badge": "form",
    "short": "Créez et gérez vos propres comptes VPN premium (V2Ray, SSH, Trojan) sur VPS, 3x moins cher qu'un abonnement VPS.",
    "desc": "Fini les abonnements VPS chers ! Formation vidéo complète et détaillée, de A à Z : de la création du VPS jusqu'à la configuration sur les applications VPN. Apprenez la méthode pour créer et gérer facilement vos propres comptes premium V2Ray, SSH, Trojan et bien d'autres pour le freesurf. Que vous soyez passionné, débutant, amateur ou pro, cette formation est faite pour vous.",
    "grad": "linear-gradient(135deg,#134e5e,#71b280)",
    "tags": [
      "<i class=\"fa-solid fa-video\"></i> Vidéo complète A à Z",
      "<i class=\"fa-solid fa-server\"></i> V2Ray / SSH / Trojan",
      "<i class=\"fa-solid fa-graduation-cap\"></i> Débutant à pro",
      "<i class=\"fa-solid fa-money-bill-wave\"></i> 3x moins cher"
    ],
    "wa": "Bonjour, je veux commander FORMATION COMPLÈTE VPS ET CONFIGURATION VPN (8000 XOF)"
  },
  {
    "id": "outil-decryptage-vpn",
    "icon": "fa-unlock",
    "name": "OUTIL DE DÉCRYPTAGE DES FICHIERS VPN",
    "price": 4000,
    "cat": "vpn",
    "badge": "vpn",
    "short": "Outil pratique pour décrypter facilement vos fichiers de configuration VPN.",
    "desc": "Outil de décryptage des fichiers VPN à 4000 FCFA. Permet de décrypter rapidement et facilement vos fichiers de configuration VPN pour en récupérer le contenu. Simple d'utilisation, livraison rapide après commande.",
    "grad": "linear-gradient(135deg,#0f2027,#203a43)",
    "tags": [
      "<i class=\"fa-solid fa-unlock\"></i> Décryptage rapide",
      "<i class=\"fa-solid fa-shield-halved\"></i> Fichiers VPN",
      "<i class=\"fa-solid fa-gauge-high\"></i> Simple d'utilisation"
    ],
    "wa": "Bonjour, je veux commander OUTIL DE DÉCRYPTAGE DES FICHIERS VPN (4000 XOF)"
  },
  {
    "id": "ia-tools-pro",
    "icon": "fa-toolbox",
    "name": "ABONNEMENT D'OUTILS ET DIVERS",
    "cat": "ia",
    "badge": "new",
    "short": "Choisissez votre abonnement et demandez un devis via WhatsApp.",
    "desc": "Abonnements IA, création, musique, streaming et licences Windows : choisissez vos outils et contactez-nous sur WhatsApp. Tarifs et disponibilités à confirmer.",
    "grad": "linear-gradient(135deg,#f953c6,#b91d73)",
    "tags": [
      "<i class=\"fa-solid fa-robot\"></i> Multi-abonnements",
      "<i class=\"fa-solid fa-palette\"></i> Netflix • Claude • ChatGPT",
      "<i class=\"fa-solid fa-infinity\"></i> Windows à vie"
    ],
    "waSelect": [
      "Netflix",
      "Claude Pro",
      "ChatGPT Plus",
      "SuperGrok",
      "Canva Pro",
      "Clé Windows 10",
      "Clé Windows 11",
      "Suno Pro",
      "Gamma Pro",
      "Perplexity AI Pro",
      "Google AI Pro",
      "Crunchyroll",
      "Spotify Premium"
    ]
  }
];
