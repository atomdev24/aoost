import type { CardLanguage } from "../model/cards";

/** The words on a staff card, per language (the card's language switch). */
export type CardLabels = { save: string; saveNote: string; call: string; whatsapp: string; email: string; linkedin: string; website: string; shareCard: string; share: string; shareNote: string; copy: string; copied: string; language: string };

export const CARD_LABELS: Record<CardLanguage, CardLabels> = {
  en: { save: "Save contact", saveNote: "To your phone's contacts", call: "Call", whatsapp: "WhatsApp", email: "Email", linkedin: "LinkedIn", website: "Website", shareCard: "Share this card", share: "Share", shareNote: "Send the link", copy: "Copy the link", copied: "Link copied.", language: "Language" },
  es: { save: "Guardar contacto", saveNote: "En los contactos de tu teléfono", call: "Llamar", whatsapp: "WhatsApp", email: "Correo", linkedin: "LinkedIn", website: "Sitio web", shareCard: "Compartir esta tarjeta", share: "Compartir", shareNote: "Enviar el enlace", copy: "Copiar el enlace", copied: "Enlace copiado.", language: "Idioma" },
  pt: { save: "Guardar contacto", saveNote: "Nos contactos do seu telemóvel", call: "Ligar", whatsapp: "WhatsApp", email: "Email", linkedin: "LinkedIn", website: "Site", shareCard: "Partilhar este cartão", share: "Partilhar", shareNote: "Enviar o link", copy: "Copiar o link", copied: "Link copiado.", language: "Idioma" },
  fr: { save: "Enregistrer le contact", saveNote: "Dans les contacts de votre téléphone", call: "Appeler", whatsapp: "WhatsApp", email: "E-mail", linkedin: "LinkedIn", website: "Site web", shareCard: "Partager cette carte", share: "Partager", shareNote: "Envoyer le lien", copy: "Copier le lien", copied: "Lien copié.", language: "Langue" },
  de: { save: "Kontakt speichern", saveNote: "In den Kontakten Ihres Telefons", call: "Anrufen", whatsapp: "WhatsApp", email: "E-Mail", linkedin: "LinkedIn", website: "Website", shareCard: "Diese Karte teilen", share: "Teilen", shareNote: "Den Link senden", copy: "Link kopieren", copied: "Link kopiert.", language: "Sprache" },
  it: { save: "Salva contatto", saveNote: "Nei contatti del tuo telefono", call: "Chiama", whatsapp: "WhatsApp", email: "Email", linkedin: "LinkedIn", website: "Sito web", shareCard: "Condividi questo biglietto", share: "Condividi", shareNote: "Invia il link", copy: "Copia il link", copied: "Link copiato.", language: "Lingua" },
  af: { save: "Stoor kontak", saveNote: "In jou foon se kontakte", call: "Bel", whatsapp: "WhatsApp", email: "E-pos", linkedin: "LinkedIn", website: "Webwerf", shareCard: "Deel hierdie kaart", share: "Deel", shareNote: "Stuur die skakel", copy: "Kopieer die skakel", copied: "Skakel gekopieer.", language: "Taal" },
};
