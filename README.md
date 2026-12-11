# Kayddo LMS (front-end)

Première version de l'interface Kayddo LMS, construite d'après les maquettes validées
(accueil en tuiles 3D, verre léger, Kaly le robot, tableau de bord de module style Caisse Kayddo Commerce).

Les données sont des **exemples** (`src/data/mock.ts`). Rien n'est encore relié à Supabase ni à GitHub.

## Lancer l'application

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée (en général http://localhost:5173).

Pour vérifier la version de production : `npm run build` puis `npm run preview`.

## Pages

| Adresse | Écran |
| --- | --- |
| `/` | Accueil des modules (tuiles 3D par catégorie, Kaly) |
| `/modules/programs` | Tableau de bord « Programmes et cours » (menu sombre, chiffres clés, tableau des cours) |
| `/modules/programs/programmes` | Programmes (cartes par parcours) |
| `/modules/programs/cours` | Tous les cours (tableau complet) |
| `/modules/programs/lecons` | Leçons et ressources (vidéos, documents, quiz, liens) |
| `/modules/programs/brouillons` | Cours en brouillon |
| `/modules/programs/calendrier` | Calendrier des cours (semaine type) |
| `/modules/<module>` | Les 13 autres modules : tableau de bord (chiffres clés, graphique, activité, tableau de données) et leurs pages de menu |
| `/modules/my-space` (tuile « Mon espace ») | Ouvre l'espace étudiant |
| `/etudiant` | Espace étudiant |
| `/connexion` | Connexion (démo, aucun compte vérifié) |

Langues : français, anglais et arabe (de droite à gauche), via le sélecteur FR / EN / عربي.

## Organisation

- `src/config/client.ts` : couche client (nom de l'établissement, couleur d'accent, campus, années). Viendra de Supabase plus tard.
- `src/index.css` : couche Kayddo fixe (couleurs, polices, verre, relief 3D, menu latéral).
- `src/i18n/` : textes FR, EN, AR.
- `src/data/` : modules, icônes et données d'exemple. `moduleConfigs.ts` décrit le menu, les chiffres, le graphique et le tableau de chaque module : pour changer un module, on modifie ce fichier.
- `src/components/` : tuiles 3D, cartes de chiffres clés, tableau, Kaly, barre du haut, menu latéral.
- `src/pages/` et `src/layouts/` : les écrans.

## Prochaines étapes (chacune avec ton accord)

1. Créer le dépôt GitHub et y envoyer ce code.
2. Créer le projet Supabase : comptes, établissements, cours, inscriptions.
3. Remplacer les données d'exemple par les vraies données.

Propulsé par kay[dd]o.
