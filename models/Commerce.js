// models/Commerce.js
const fs = require("fs");
const path = require("path");

class Commerce {
  constructor(key, name, description = "", faq = {}, missions = []) {
    this.key = key; // identifiant unique ex: "creperie_toulouse"
    this.name = name;
    this.description = description;
    this.faq = faq; // {horaires:"...", plats:"...", charger:"..."}
    this.missions = missions; // missions personnalisées
  }

  // Chemin vers le répertoire commerce
  get dir() {
    return path.join(__dirname, "../public/commerce", this.key);
  }

  // Fichier data.json
  get dataFile() {
    return path.join(this.dir, "data.json");
  }

  // Créer la structure du commerce avec fichiers par défaut
  init() {
    if (!fs.existsSync(this.dir)) {
      fs.mkdirSync(this.dir, { recursive: true });
    }

    // fichiers par défaut si absents
    if (!fs.existsSync(this.dataFile)) {
      const defaultData = {
        name: this.name,
        description: this.description,
        faq: this.faq,
        missions: this.missions
      };
      fs.writeFileSync(this.dataFile, JSON.stringify(defaultData, null, 2));
    }

    const assets = [
      { name: "bg.jpg", desc: "Image de fond par défaut" },
      { name: "commerce_bot.png", desc: "Avatar bot du commerce" }
    ];
    for (const file of assets) {
      const filePath = path.join(this.dir, file.name);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, `PLACEHOLDER - ${file.desc}`);
      }
    }
  }

  // Charger data.json
  load() {
    if (!fs.existsSync(this.dataFile)) return null;
    return JSON.parse(fs.readFileSync(this.dataFile, "utf-8"));
  }

  // Sauver data.json
  save(data) {
    fs.writeFileSync(this.dataFile, JSON.stringify(data, null, 2));
  }
}

module.exports = Commerce;
