// scripts/clearDemo.js
const fs = require("fs");
const path = require("path");

const baseDirs = [
  path.join(__dirname, "../public/commerce"),
  path.join(__dirname, "../public/users")
];

// Supprimer un dossier récursivement
function removeDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.readdirSync(dirPath).forEach((file) => {
      const curPath = path.join(dirPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        removeDir(curPath); // récursif
      } else {
        fs.unlinkSync(curPath); // fichier
      }
    });
    fs.rmdirSync(dirPath);
  }
}

// Clear commerce et users
function clearDemo() {
  console.log("🧹 Nettoyage des dossiers de démo...");
  baseDirs.forEach((dir) => {
    if (fs.existsSync(dir)) {
      removeDir(dir);
      console.log(`✅ Supprimé : ${dir}`);
    } else {
      console.log(`ℹ️ Dossier absent : ${dir}`);
    }
  });
  console.log("✨ Nettoyage terminé !");
}

clearDemo();
