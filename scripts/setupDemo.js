// scripts/setupDemo.js
const Commerce = require("../models/Commerce");
const User = require("../models/User");

// --- Commerces de démo ---
const demoCommerces = [
  {
    key: "creperie_toulouse",
    name: "Crêperie Toulouse",
    description: "La meilleure crêperie du centre-ville 🍯",
    faq: {
      horaires: "Tous les jours 10h-22h",
      plats: "Crêpes sucrées, crêpes salées, cidre artisanal",
      charger: "Wi-Fi gratuit et prises disponibles"
    }
  },
  {
    key: "pizzeria_napoli",
    name: "Pizzeria Napoli",
    description: "Pizza napolitaine cuite au feu de bois 🍕",
    faq: {
      horaires: "Tous les jours 11h-23h",
      plats: "Margherita, Quatre Fromages, Sans Gluten",
      charger: "Oui, prises disponibles"
    }
  },
  {
    key: "cafe_lumieres",
    name: "Café des Lumières",
    description: "Un café cosy avec une ambiance rétro ☕",
    faq: {
      horaires: "Lun-Sam 08h-20h",
      plats: "Cafés, thés, pâtisseries maison",
      charger: "Prises et Wi-Fi haut débit"
    }
  }
];

// --- Users de démo ---
const demoUsers = [
  {
    key: "erwan",
    name: "Erwan",
    preferences: { lang: "fr", food: "pizza" },
    premium: true
  },
  {
    key: "alice",
    name: "Alice",
    preferences: { lang: "en", food: "crepe" },
    premium: false
  },
  {
    key: "bob",
    name: "Bob",
    preferences: { lang: "fr", food: "cafe" },
    premium: false
  }
];

// --- Fonction de seed ---
function setupDemo() {
  console.log("🚀 Initialisation des commerces de démo...");
  demoCommerces.forEach((c) => {
    const commerce = new Commerce(c.key, c.name, c.description, c.faq, []);
    commerce.init();
    console.log(`✅ Commerce créé : ${c.name}`);
  });

  console.log("👤 Initialisation des utilisateurs de démo...");
  demoUsers.forEach((u) => {
    const user = new User(u.key, u.name, { preferences: u.preferences, premium: u.premium });
    user.init();
    console.log(`✅ Utilisateur créé : ${u.name}`);
  });

  console.log("✨ Setup terminé !");
}

setupDemo();
