# Kayddo LMS (front-end)

Première version de l'interface Kayddo LMS, construite d'après les maquettes validées
(accueil en tuiles 3D, verre léger, Kaly le robot, tableau de bord de module style Caisse Kayddo Commerce).

Les écrans affichent encore des **exemples** (`src/data/mock.ts`). La connexion passe par Supabase Auth
(projet « lms.kayddo ») dès que `.env.local` est renseigné ; sans ce fichier, l'application tourne en mode démonstration.

## Base de données (lot 1 : socle multi-client)

- `supabase/migrations/` : schéma appliqué au projet « lms.kayddo » (clients, domaines, image, profils,
  rôles et permissions, membres, invitations, journal d'audit en ajout seul, super admin unique).
- Chaque table métier porte `tenant_id` ; les règles RLS isolent les clients entre eux.
- Super admin : `expertplus15@gmail.com`, inscrit dans `platform_admins` (modifiable par migration seulement),
  reconnu après confirmation de son adresse e-mail.
- `supabase/tests/rls_isolation.sql` : test d'isolation (deux clients fictifs, tout est annulé à la fin).
  Il doit se terminer par le message `RLS_OK`.

## Configuration

```bash
cp .env.example .env.local   # puis renseigner l'URL et la clé publiable du projet
```

Aucune clé secrète dans le dépôt : seule la clé publiable (`sb_publishable_…`) est utilisée côté navigateur.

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
