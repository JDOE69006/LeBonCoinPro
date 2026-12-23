# LebonCoinPro

LebonCoinPro est une extension de navigateur qui permet de gérer les annonces Leboncoin depuis le tableau de bord et les pages d’annonce. Cette extension ne demande pas vos identifiants Leboncoin et ne les stockent pas. Il nécessite que vous soyez déjà connecté au site, sur le navigateur ou l'extension est installée.

## Fonctionnalités

- Ajouter des boutons pour republier, modifier ou cloner des annonces depuis le tableau de bord Leboncoin.
- Créer un brouillon à partir d’une annonce existante depuis sa page.
- Enregistrer des **favoris secrets** localement depuis une page d’annonce grâce au bouton flottant. Cette fonctionnalité n’utilise pas les favoris publics de Leboncoin et ne prévient pas le vendeur.
- Accéder directement à la page des favoris secrets avec **Voir**, disponible sur les pages Leboncoin. Les titres et miniatures disponibles ouvrent les annonces dans un nouvel onglet. Les favoris peuvent être supprimés et triés par date ou par titre, dans les deux sens.
- Activer ou désactiver les boutons du tableau de bord, de clonage et des favoris secrets depuis la fenêtre de l’extension.

Les favoris secrets sont enregistrés localement dans le navigateur à l’aide de `chrome.storage.local`. Ils ne sont pas communiqués au vendeur.

## Installation

Consultez [INSTALLATION.md](./INSTALLATION.md) pour savoir comment installer l’extension non empaquetée dans Chrome, Microsoft Edge ou Opera.

## Version actuelle

1.3.9

### 1.3.9

- Affichage du bouton **Voir** des favoris secrets sur toutes les pages Leboncoin, et pas seulement sur les annonces.
- En cas d’échec de suppression de l’ancienne annonce après une republication, affichage d’un avertissement prolongé avec un lien pour la supprimer manuellement.

### 1.3.8

- Refonte visuelle des boutons d’action : dégradé violet et icônes SVG blanches en trait.
- Correction de l’ouverture de la page des favoris secrets depuis le bouton **Voir**.
- Correction de la validation de l’URL de l’onglet pour ouvrir les favoris secrets sans rechargement de la page.
