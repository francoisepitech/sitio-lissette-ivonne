/* ==========================================================================
   CONTENU MODIFIABLE — c'est le seul fichier à toucher pour :
     - le lien du reel (YouTube),
     - les textes alternatifs et crédits des photos des galeries,
     - masquer une photo d'une galerie.

   Les galeries se remplissent toutes seules avec les photos de img/<categorie>/
   après avoir lancé :  python tools/optimizar-medios.py
   ========================================================================== */

window.CONTENIDO = {
  // Lien "embed" YouTube du videobook / reel
  reel: "https://www.youtube.com/embed/YIZGvzxrJ1w?autoplay=1&rel=0",

  galerias: {
    teatro: {
      // Plus tard : nom d'une page galerie (ex. "galeria-escena.html") → le bouton
      // « Ver todas las fotos » y mènera. Vide = il ouvre la visionneuse.
      pagina: "",
      // Identifiants = nom du fichier dans media/ sans la taille (voir media/manifest.json)
      ocultar: [],
      // Ordre d'affichage (les photos non listées s'ajoutent à la fin)
      // Les 5 premières s'affichent sur la page d'accueil : les choisir verticales
      orden: [
        "foto-theatre-03",
        "foto-theatre-01",
        "foto-theatre-07",
        "foto-theatre-10",
        "foto-theatre-08",
        "foto-theatre-02",
        "foto-theatre-04",
        "foto-theatre-05",
        "foto-theatre-09",
      ],
      alt: {
        "foto-theatre-01": "Escena con luz roja, Lissette en primer término",
        "foto-theatre-02": "Escena de teatro con vestuario tradicional",
        "foto-theatre-03": "Lissette con cráneo de ciervo y miriñaque de madera",
        "foto-theatre-04": "Escena dramática: Lissette grita sobre una compañera",
        "foto-theatre-05": "Elenco con monos blancos sobre el escenario",
        "foto-theatre-07": "Lissette en escena con sillas de madera, luz cálida",
        "foto-theatre-08": "Escena en blanco y negro con gorguera negra",
        "foto-theatre-09": "Actuación de calle con bailarinas",
        "foto-theatre-10": "Retrato en blanco y negro con vestido negro",
      },
      credito: {},
    },
    danza: {
      ocultar: [],
      orden: [],
      alt: {
        "foto-06": "Lissette y una compañera con vestidos de flecos rojos",
        "photos-danse-noir-et-blanc": "Clase de danza frente al espejo, en blanco y negro",
      },
      credito: {
        "foto-06": "Foto: Victor Escuin Borràs",
      },
      // Nombre minimum de cases : les cases manquantes s'affichent "Foto por venir"
      minimo: 0, // remettre 6 pour afficher des cases « Foto por venir »
    },
  },
};
