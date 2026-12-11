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

## Abonnements et console super admin (lot 2)

- Plans, modules inclus, quotas, prix (USD, EUR, DJF), coupons, moyens de paiement, factures, paiements,
  compteurs d'usage et options sont en base : rien n'est écrit en dur. Six plans de départ, sans prix.
- Cycle d'un abonnement : essai → actif → délai de grâce → suspendu → résilié. Chaque nuit (pg_cron,
  5 h 15 UTC), la base passe un essai ou une période échue en délai de grâce, puis en suspendu.
  Le statut du client suit celui de son abonnement.
- Quota d'utilisateurs appliqué par la base : au-delà, l'ajout d'un membre est refusé.
- « Agir pour le client » : le super admin agit comme administrateur d'un client pour 5 à 120 minutes,
  avec un motif ; un bandeau reste visible et chaque action est marquée `impersonated_by` dans le journal.
- Console (`/console`, super admin seulement, vérifié aussi par la base) : tableau de bord, clients
  (création en une fois : fiche, sous-domaine `<adresse>.lms.kayddo.com`, essai, invitation de
  l'administrateur), fiche client (abonnement, quotas, image, adresses, invitations), plans et prix, journal.

## Espace client (lot 3)

- Chaque établissement s'ouvre à son adresse `<adresse>.lms.kayddo.com`, ou à une adresse à lui une fois
  vérifiée par Kayddo. `console.lms.kayddo.com` ouvre la console. Sur une adresse de client, seuls ses
  membres entrent. En local, `?client=<adresse>` choisit l'établissement (ex. `http://localhost:5173/?client=demo`).
- Image du client appliquée partout : nom, couleur, logo, photo et phrase d'accueil de la page de connexion.
  Les fichiers vont dans le stockage `tenant-assets/<id du client>/`, 2 Mo au plus.
- Modules hors plan grisés avec un cadenas ; ouvrir l'un d'eux affiche « Passez au plan supérieur ».
- Langue : celle choisie par la personne, sinon celle par défaut de l'établissement. L'arabe s'affiche de droite à gauche.
- Administration (`/admin`, administrateurs du client seulement, vérifié aussi par la base) : établissement et image,
  utilisateurs et invitations, rôles et droits, abonnement (lecture seule), adresses web, journal.
- Invitations : lien `/invitation?t=…` valable 14 jours, qui ne sert qu'avec l'adresse e-mail invitée, confirmée.
  Le quota d'utilisateurs est vérifié dès l'invitation. Un établissement garde toujours au moins un administrateur actif.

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
| `/connexion` | Connexion, inscription, mot de passe oublié |
| `/console` | Console du super admin : tableau de bord, clients, plans et prix, journal |
| `/admin` | Administration d'un établissement : réglages et image, utilisateurs, rôles, abonnement, adresses, journal |
| `/invitation?t=…` | Accepter une invitation |

Langues : français, anglais et arabe (de droite à gauche), via le sélecteur FR / EN / عربي.

## Organisation

- `src/tenant/` : établissement ouvert (adresse, image, plan, droits), lu dans Supabase. `src/config/client.ts` sert seulement en mode démonstration, sans base.
- `src/index.css` : couche Kayddo fixe (couleurs, polices, verre, relief 3D, menu latéral).
- `src/i18n/` : textes FR, EN, AR.
- `src/data/` : modules, icônes et données d'exemple. `moduleConfigs.ts` décrit le menu, les chiffres, le graphique et le tableau de chaque module : pour changer un module, on modifie ce fichier.
- `src/components/` : tuiles 3D, cartes de chiffres clés, tableau, Kaly, barre du haut, menu latéral.
- `src/pages/` et `src/layouts/` : les écrans.
- `src/console/` : console du super admin.
- `src/admin/` : administration d'un établissement.

## Prochaines étapes (chacune avec ton accord)

4. Mode Académique.
5. Mode Formation.
6. Kaly.

Propulsé par kay[dd]o.
