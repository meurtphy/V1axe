README.md
# 🛠️ Projet Bot Commerce & Utilisateur

Ce projet met en place une base pour un système de **bot commerçant** et **bot utilisateur**.  
Il repose sur un backend **Node.js / Express** et une structure de données organisée dans `/public`.

---

## 📂 Structure du projet



.
├── models/
│ ├── Commerce.js # Classe modèle pour un commerce
│ └── User.js # Classe modèle pour un utilisateur
├── public/
│ ├── commerce/ # Dossiers commerces (créés par scripts)
│ └── users/ # Dossiers utilisateurs (créés par scripts)
├── scripts/
│ ├── clearDemo.js # Nettoie les données de test
│ └── setupDemo.js # Crée commerces + users de démo
├── server.js # Serveur Node.js principal
└── README.md


---

## 🚀 Lancer le serveur

1. Installer les dépendances :
```bash
npm install express multer


Démarrer le serveur :

node server.js


Le serveur démarre sur :
👉 http://localhost:3000

🔗 API disponibles
📩 Messages

GET /api/messages → récupère les messages en mémoire

POST /api/messages → envoie un message utilisateur ou bot
Exemple :

{ "user": "erwan", "text": "Bonjour !" }

📸 Upload images

POST /upload → uploader une image liée à une mission

Champ attendu : photo (fichier)

🏪 Commerces

POST /api/commerce → créer un commerce

{
  "key": "pizzeria_napoli",
  "name": "Pizzeria Napoli",
  "description": "Pizza napolitaine cuite au feu de bois 🍕",
  "faq": { "horaires": "11h-23h", "plats": "Margherita", "charger": "Wi-Fi" }
}

👤 Utilisateurs

POST /api/user → créer un utilisateur

{
  "key": "erwan",
  "name": "Erwan",
  "preferences": { "lang": "fr", "food": "pizza" },
  "premium": true
}

🧹 Scripts utilitaires
Nettoyer les données de démo
node scripts/clearDemo.js


➡️ Supprime tous les commerces et utilisateurs dans /public.

Générer des données de démo
node scripts/setupDemo.js


➡️ Crée automatiquement 3 commerces et 3 utilisateurs de test.

Workflow complet (reset + seed)
node scripts/clearDemo.js && node scripts/setupDemo.js

✨ Fonctionnalités actuelles

Gestion Commerce avec data.json, avatar et assets.

Gestion User avec settings.json, avatar.

API REST simple (messages, commerces, users).

Upload d’images via multer.

Scripts de reset et seed pour l’environnement de test.

Logs serveurs lisibles : [User], [Bot], [📸 Upload].

📌 Prochaines étapes

Historique des conversations côté front.

Normalisation des messages (prétraitement tokens).

Mode duel entre bots (sélection et joute verbale).

Gestion premium / gratuit côté users et commerçants.

Animation / UI inspirée jeux vidéo (Nintendo DS vibes 🎮).

👨‍💻 Auteur

Projet en cours de développement collaboratif.
Structure pensée pour évoluer vers une plateforme vivante de bots commerçants et utilisateurs.


---

👉 Ce README documente **installation, API, scripts, et workflow**.  
Veux-tu que je fasse aussi une **version courte TL;DR** en début de README pour ceux qu