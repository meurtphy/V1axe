// models/User.js
const fs = require("fs");
const path = require("path");

class User {
  constructor(key, name = "Utilisateur", settings = {}) {
    this.key = key; // identifiant unique ex: "erwan"
    this.name = name;
    this.settings = settings;
  }

  // Chemin vers le répertoire user
  get dir() {
    return path.join(__dirname, "../public/users", this.key);
  }

  // Fichier settings.json
  get settingsFile() {
    return path.join(this.dir, "settings.json");
  }

  // Créer la structure du user avec fichiers par défaut
  init() {
    if (!fs.existsSync(this.dir)) {
      fs.mkdirSync(this.dir, { recursive: true });
    }

    // settings.json par défaut
    if (!fs.existsSync(this.settingsFile)) {
      const defaultSettings = {
        name: this.name,
        preferences: this.settings.preferences || {},
        premium: this.settings.premium || false,
        createdAt: new Date().toISOString()
      };
      fs.writeFileSync(this.settingsFile, JSON.stringify(defaultSettings, null, 2));
    }

    // avatar user_bot.png par défaut
    const avatarPath = path.join(this.dir, "user_bot.png");
    if (!fs.existsSync(avatarPath)) {
      fs.writeFileSync(avatarPath, `PLACEHOLDER - Avatar utilisateur`);
    }
  }

  // Charger settings.json
  load() {
    if (!fs.existsSync(this.settingsFile)) return null;
    return JSON.parse(fs.readFileSync(this.settingsFile, "utf-8"));
  }

  // Sauver settings.json
  save(data) {
    fs.writeFileSync(this.settingsFile, JSON.stringify(data, null, 2));
  }
}

module.exports = User;
