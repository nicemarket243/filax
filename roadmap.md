# Parcours par compte — 8 décembre
- [x] Historique et Analyse limités au compte ouvert ; reçus d’essai rattachés par identifiant, totaux d’essai séparés des vrais soldes
- [x] Dépôt et Retrait : choix Mobile Money/carte, réseaux du pays, numéro, montant et confirmation distincts
- [x] Aucun appel financier des parcours d’essai ; tests automatisés et navigateur isolé : persistance, isolation USD/CDF, PIN d’essai, retrait Mobile Money/carte, réutilisation de carte et anti-doublon ; aucun compte en base touché

# FILAX roadmap

## 8 déc. — Enregistrement du profil invité
- [x] Persister nom, prénom, téléphone et e-mail dans l’espace invité, conserver ID/pays/photo et vérifier le rechargement sans toucher aux comptes : test automatisé et parcours navigateur isolé réussis

## 18 nov. — Balayage complet du nouvel espace
- [ ] Empêcher les anciens soldes, cotisations, identités et photos sur Accueil, Analyse, Groupes, Profil et dans les fenêtres
- [ ] Harmoniser l’ID, le pays et les comptes à zéro entre invitation, inscription complète, Google et création en base
- [ ] Vérifier les deux cartes, toutes les pages et la photo sur mobile et ordinateur, en clair et sombre, sans modifier les anciennes données

## 18 nov. — Nouvel espace client vierge
- [x] Empêcher toute reprise des soldes, cartes, messages et profil de démonstration après une inscription par invitation
- [x] Préremplir le pays autorisé, attribuer l’ID FLX-1234-XY dès l’inscription et garder les nouveaux comptes USD/CDF à zéro
- [x] Permettre le choix et le remplacement de la photo de profil depuis la galerie, sans toucher aux anciens comptes
- [x] Tester le parcours invité et les règles automatisées sans modifier les comptes existants : 91 tests, deux soldes à zéro, ID visible, photo conservée après rechargement et aucune erreur navigateur ; création d’un compte réel de test non autorisée

## 16 nov. — Écran de démarrage plein cadre
- [x] Étendre les dégradés vert et sombre derrière la barre d’état et la navigation, sans changer le logo ni la progression
- [x] Vérifier le rendu mobile sur toute la hauteur et l’absence de régression de compilation : cadre et fond mesurés de 0 à 852 px, affichage derrière les zones système activé, build OK

## 16 nov. — Couleurs automatiques des cartes
- [x] Garder Principal USD en bleu et Principal CDF en vert, avec le design et le balayage inchangés
- [x] Attribuer automatiquement une teinte sombre distincte selon le nom et le visuel, avec 30 couleurs internes
- [x] Retirer le choix manuel de couleur et tester les règles sans modifier les comptes ni leurs données : 83 tests, six cartes réelles aux couleurs distinctes et balayage vérifiés sur mobile simulé

## 14 nov. — Partage compact et taille du texte
- [x] Réduire la hauteur de la fenêtre de partage et rendre le lien directement cliquable pour le copier
- [x] Ajouter dans Apparence un réglage global du texte et des chiffres, de 80 % à 140 %, avec progression et pourcentage
- [x] Vérifier la persistance, les limites et le rendu mobile sans toucher aux comptes : 74 tests, 120 % conservé entre pages et après rechargement, copie directe validée

## 14 nov. — Partager l’application
- [x] Ajouter le partage FILAX sous le slogan des Paramètres, sans modifier le design général
- [x] Relier les canaux demandés à un lien d’invitation unique pointant vers l’accueil et l’inscription simplifiée
- [x] Tester les liens, la copie, la fenêtre et le parcours filleul sans changer de compte ni de données : 69 tests, 7 canaux, Retour et inscription vérifiés sur mobile simulé

## 14 nov. — Carrousel, fenêtres et ouverture à 50 pays
- [x] Rendre le passage entre comptes aussi naturel qu’un défilement de photos, sans gestes accidentels ni changement du design
- [x] Garder tous les tiroirs fermés par défaut et faire fermer la fenêtre active par Retour avant de quitter la page
- [x] Limiter le choix à 50 pays : 20 Afrique, 10 Amérique, 10 Asie et 10 Europe, avec les pays prioritaires demandés
- [x] Tester les règles, la compilation et les parcours mobiles sans toucher aux comptes ni aux données financières : 63 tests, un compte par geste, scroll vertical préservé, Retour vérifié

## 14 nov. — Fluidité et vitesse perçue
- [x] Stabiliser le balayage des cartes : verrouillage d’axe, seuils anti-accident et animations sans à-coup
- [x] Réutiliser instantanément les données privées déjà chargées, puis actualiser en arrière-plan
- [x] Précharger la navigation et réduire les requêtes de groupes et les chargements répétés
- [x] Vérifier tests, build et parcours mobile sans modifier les comptes ; corriger aussi la restauration des anciens libellés dynamiques par i18n

## 14 nov. — Préparation de l’intégration bancaire
- [x] Uniformiser sous chaque montant la typographie des noms de compte et afficher seulement « Solde actif » ou « Solde inactif »
- [x] Toujours afficher le montant réel en grand, y compris sur un compte bloqué, jamais 0,00 à la place
- [x] Remplacer le message technique bas d’accueil par « Votre banque numérique dans la poche »
- [x] Remplacer les affirmations de partenariat officiel par les statuts administrables réels
- [x] Ajouter consentement, référence unique, idempotence et contrôle KYC aux demandes d’ouverture USD/CDF
- [x] Brancher le Profil sur les banques administrables et les demandes privées, sans appel bancaire fictif
- [x] Vérifier sur le compte actuel autorisé, en lecture seule : cartes, slogan, liste des banques et consentement ; aucune demande enregistrée ni donnée modifiée
- [ ] Connecter les API, limites et documents contractuels après accords et autorisations des partenaires

## 12 nov. — Stabilisation du moteur financier interne
- [x] Journal à double entrée équilibré, chaîné et interdit en modification/suppression
- [x] Soldes disponible, réservé et en attente sans changer les soldes existants
- [x] Idempotence persistante sur toutes les sorties, y compris objectifs et cotisations
- [x] Sandbox isolée : succès, attente, refus, annulation et tests de stress
- [x] 45 tests et rapprochement SQL réussis ; aucune session de compte existant
- [x] Concurrence SQL réussie avec deux sessions distinctes d’un nouveau compte source fictif et un nouveau destinataire fictif : une exécution, un doublon, un débit, journaux équilibrés et empreintes valides

## 6 nov. — Factures et reçus
- [ ] Import de factures/reçus, lecture et catégorie par IA, tableau de dépenses exportable
- [x] Tester bout en bout import IA → enregistrement → export CSV sur un nouveau compte isolé, sans session ni compte existant : reçu fictif 42,75 USD, catégorie Alimentation, document joint, persistance après rechargement, CSV UTF-8 à 7 colonnes validé, aucune erreur console
- [ ] Envoyer un code d’inscription réel à 6 chiffres compatible avec le formulaire et tester sa validation sur un nouveau compte isolé, sans toucher aux comptes ou sessions existants
- [ ] Vérifier les protections financières sur un nouveau compte test (autorisé, jamais le compte vitrine)

## 24 oct. — Mission de finalisation indépendante des partenaires
- [x] Auditer le code et les règles financières hébergées en lecture seule (audit initial, non certification exhaustive)
- [x] Corriger le test PDF non reconnu ; 10 tests passent
- [x] Rédiger l'état vérifiable dans docs/finalization-audit-2026-10-24.md
- [x] Plan priorisé approuvé
- [x] Fermer les fonctions SQL de sortie externe avant mutation, bloquer les remboursements internes non compensés et réduire les droits sensibles
- [x] Arrêter la confirmation automatique de contacts sans preuve ; accès rapide désormais découverte, aucune suppression automatique Google
- [x] Tests unitaires : 14 passent ; entrée découverte, blocage dépôt, absence de tokens et rechargement vérifiés au navigateur
- [ ] Vérifier les protections SQL en session test — autorisation d'ouverture du compte FLX-6405AF9C refusée ; aucun remplacement par le compte vitrine
- [ ] Lots ledger, parcours complets, connecteurs et qualification — suite des changements financiers en attente de vérification isolée du lot de sécurité
- Les réalisations historiques ci-dessous ne constituent pas une certification de préparation à la production ; elles seront revalidées dans cette mission.

## 24 oct. — Tunnels d'inscription et de connexion
- [x] Inscription directe : nom, post-nom, téléphone OU e-mail, sans ID ni code, ID FILAX généré automatiquement
- [x] Connexion par téléphone, ID FILAX ou e-mail avec fenêtre de choix du canal et code à 6 chiffres
- [x] Reconnaissance d'appareil : reprise du profil en un clic, mémorisation limitée à 1 mois, jamais de code
- [x] Tester les deux parcours sur des comptes de test sans toucher au compte vitrine (entrée directe, ID généré, doublons refusés, choix du canal, reprise en un clic, session persistante ; 9 tests unitaires)


## 24 oct. — PDF dans FAQ / Documents
- [x] Lister le mémorandum disponible avec consultation, téléchargement, copie et partage
- [x] Vérifier le PDF téléchargé (15 pages), les liens WhatsApp/e-mail, la copie du lien et le passage du fichier au partage natif avec activation ; téléphone sans débordement, aucune écriture financière ni modification de session utilisateur

## 24 oct. — Parcours de transactions sécurisés
- [x] Dépôt : téléphone et montant, confirmation simulée sans PIN ni crédit
- [x] Retrait : destination, montant, PIN puis récapitulatif final sans envoi externe non configuré
- [x] Transfert interne : destinataire résolu, montant et confirmation finale, sans CVV
- [x] Tester les étapes sans mouvement financier ni changement de session (4 tests de règles et navigateur connecté, PIN/annuaire remplacés par réponses de test ; validation financière finale non exécutée)

## 14 oct. — Analyse, pays et cadrage Groupes
- [x] Unifier le dégradé premium Accueil/Analyse et la courbe bleue au repos, rouge/verte au toucher (comparaison des dégradés et des deux couleurs vérifiée)
- [x] Ajouter le choix de 70 pays par région, RDC en vedette et détection automatique non bloquante (IP réelle, repli RDC, choix manuel et format international testés sans SMS)
- [x] Agrandir la bannière de 0,5 cm et contrôler/remplacer les visuels mal cadrés (trois nouveaux panoramas illustratifs ; hauteur mesurée 148,89 px)
- [x] Vérifier les écrans et interactions sans changer les données ni déconnecter le compte vitrine (session restaurée uniquement dans le navigateur de test ; aucun mouvement financier)

## 9 oct. — Fenêtre FILAX et support
- [x] Remplacer la fenêtre du logo par cinq tiroirs détaillés avec guide visuel et liens de support
- [x] Ajouter un assistant IA flottant, conversation unique sans conservation, 1 100 formulations de questions-réponses couvrant 50 sujets
- [x] Vérifier ouverture, fermeture, liens et conversation réelle sans modifier les comptes

## En cours — Tiroirs et Analyse
- [x] Fermeture globale exclusive des tiroirs, au clic extérieur et changement d’onglet
- [x] Objectifs Généraux de tous les comptes avec graphique détaillé
- [x] Historique complet de tous les comptes sans limite de période
- [x] Vérifier le parcours connecté et préserver les données financières

## En cours — Visuels et sous-comptes
- [x] Bibliothèque de 24 photos et suppression de la ligne
- [x] Création rattachée à un Principal, objectif, code dédié et image persistante
- [x] Appui long d’une seconde et changement de photo persistant
- [x] Protection des sorties par code et vérifications de bout en bout

## En cours — Accès public, banques et KYC
- [x] Remplacer les FAQ bancaires inventées par les textes officiels fournis pour Equity BCDC, UBA RDC, BCC, Rawbank et TMB
- [x] Rendre les tiroirs du Profil strictement exclusifs et fermés par défaut
- [x] Créer une page d'accueil publique avec inscription et connexion par téléphone + code SMS
- [x] Conserver et rattacher les profils FILAX existants après connexion téléphonique
- [x] Afficher le statut KYC sur l'accueil et dans la fiche client du back-office
- [x] Vérifier que le back-office affiche uniquement les vrais fichiers KYC téléversés, avec états de chargement/erreur
- [x] Tester un parcours KYC complet avec fichiers explicitement marqués TEST, puis nettoyer les fichiers et données de test

## Fait
- [x] Base de données : profils, banque partenaire, ID FILAX, PIN chiffré, comptes, transactions, micro-frais, groupes, notifications, temps réel
- [x] KYC : submit/validate, back-office admin (KYC, retraits de groupe, clients, gestion des groupes)
- [x] Accueil, Analyse, Groupes, Profil branchés sur la vraie base
- [x] Page publique /user/pseudo

## Plus tard
- [ ] Domaine filax.money : achat mis en pause par l'utilisateur
- [x] Notifications temps réel dans l'app
- [x] Boutons WhatsApp/SMS sur le profil
- [x] Nettoyage du groupe « Test Back-office »

## Fait — 9 oct.
- [x] Notification de dépôt en haut de l'écran (testée avec 1 $)
- [x] Page Vérification d'identité
- [x] Page membres de groupe + solde partagé
- [x] Détail des opérations dans l'historique
- [x] Back-office : comptes FILAX et notifications
- [ ] Compte admin séparé — attend l'e-mail de l'utilisateur

## 9 oct. — Analyse, groupes, profil
- [x] Répartition par moyen en tiroir
- [x] Groupes : badge jours restants retiré, photos membres, historique des contributions, visuel identique aux cartes
- [x] Profil : menu de partage, copie d'ID, tiroir unique « Paramètres du compte »
- [x] Finalisation : KYC 3 états, dépôts en attente, anti-doublon, sous-comptes bloqués (7 j–5 ans, max 10), comptes principaux permanents, limite d'essais du code, back-office Opérations & audit
- [x] IBA retirée de la liste des banques (texte officiel jamais fourni)
- [x] Formulaire client « Signaler » dans Historique → arrive dans Litiges du back-office
- [x] « Enregistrer vos informations » après connexion, effacé automatiquement après 1 mois
- [x] Compte test FLX-12756340 créé sans SMS, parcours complet vérifié (KYC vert, dépôt)

## 14 oct. — Mis de côté par l'utilisateur, à faire plus tard
- [ ] Invitation admin : attend l'adresse e-mail du titulaire, qui choisira lui-même son mot de passe
- [ ] Vérification d'identité automatique : attend le choix et la clé du prestataire (saisie dans une fenêtre sécurisée)
- [ ] Paiements réels Mobile Money / banque : attend le choix et la clé du prestataire (saisie dans une fenêtre sécurisée)
- [ ] Groupes affichés comme cartes sur l'accueil (max 10)

## 14 oct. — Mission finalisée (logique métier)
- [x] Centre de notifications style iOS (cartes translucides, badge, heure relative)
- [x] Seuils minima dépôts/retraits carte et Mobile Money (écran + base)
- [x] Transfert vers un vrai membre par ID FILAX, téléphone ou e-mail
- [x] KYC bleu : délai 24 h à 48 h affiché
- [ ] Code OTP 6 chiffres par SMS/e-mail pour les transferts + blocage 48 h : attend un prestataire SMS/e-mail
- [ ] Dépôts par carte réels : attend le prestataire de paiement (aucune donnée de carte stockée)

## 14 oct. — Mission « Finalisation intégrale »
- [x] KYC : deux captures par caméra en direct uniquement (selfie de face + preuve manuscrite « FILAX RDC » et date), visibles dans le back-office
- [x] Signature « Alvine l'Entrepreneur » dans le mémorandum PDF
- [x] Code PIN 4 chiffres obligatoire pour retraits et transferts (fenêtre sécurisée, création si absent)
- [x] Notifications de réussite / échec avec motif, et ligne « Échouée » dans l'historique
- [ ] E-mail explicatif d'échec : attend la configuration d'un domaine d'envoi d'e-mails
- [x] Étape 1 cahier maître : fenêtres translucides, diaporama 30 photos 10 s, courbe Analyse tactile
- [ ] Étapes 2-5 cahier maître (pays, PIN au dépôt, échéance comptes bloqués)

## Étape 1 — Compléments demandés
- [x] Correction définitive : 30 panoramas illustratifs générés au format 3:1 sans recadrage à l’affichage, texte blanc sans fond, fondu doux ; rotation mesurée à 2,02 secondes, 30 visuels contrôlés, accueil connecté conservé sans modification des comptes
- [x] Bannière Groupes 130 px, coins de carte FILAX, cadrages individuels, aucune commande ni image arrière-plan ; vérifiée sur téléphone et grand écran sans modifier comptes ni session
- [x] Synchroniser chaque slogan avec sa scène ; sous-titres centrés en bas, rotation 5 s, transitions descente/fondu/flou ; testé sur téléphone et grand écran
- [x] Remplacer les visuels générés par 30 photographies Pexels authentiques, sources conservées ; garanties absolues et chiffres non vérifiés reformulés
- [x] Ajuster le diaporama : réussite financière inclusive, trois animations photographiques, rectangle sans cadre/compteur et messages sur 15 visuels ; vérifié sur téléphone et grand écran
- [x] Privilégier des scènes naturelles et un rendu photographique réaliste ; images générées, pas des photographies documentaires
- [x] Simulateurs frontend Push STK et SMS à six chiffres, explicitement sans paiement ni message réel
- [x] Remplacer le diaporama par 30 photos de cotisation, banque et conseil financier
- [x] Vérifier les simulations et le diaporama sans modifier le compte vitrine ni la session : STK accepté/refusé/expiré, OTP incorrect/valide/expiré/renvoyé/bloqué, aucun appel financier, accueil inchangé

## 12 nov. — Continuité démo / nouveaux clients
- [x] Bloquer côté base toute suppression des comptes, historiques et profils de démonstration
- [x] Inscription : USD + CDF automatiques (déjà en place) ; maximum 8 sous-comptes, 10 comptes au total
- [ ] Parcours complet nouveau client : choix de la banque, ouverture, sous-comptes, dépôts/retraits/transferts
- [ ] Transferts « simple et fluide » en mode Sandbox (Mobile Money, banque, carte), sans copie ni annonce officielle avant partenaires
- [ ] Vérifier sur un nouveau compte test (session test en attente de ton accord)

## 12 nov. — Cahier des charges (plan par lots approuvé)
- [x] Lot 1 audit d'écarts (docs/cahier-des-charges-ecarts-2026-11-12.md)
- [~] Lot 2 banques administrables + demandes d'ouverture (base faite, écran d'inscription à brancher)
- [~] Lot 4 grille de frais (base + calcul testé ; écran admin à faire)
- [ ] Lots 3, 5, 6, 8, 9 (affichage soldes, formulaire rouge/vert, Envoyer/Recevoir, Sandbox, test bout en bout)
