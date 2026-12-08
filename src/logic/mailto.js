// "E-Mail vorbereiten" (SPEC §7): a mailto link without any data in the text.
import { TEXTS } from '../texts.de.js';

/** mailto:<email>?subject=EIS-Studie%20P<id>&body=<encoded sentence naming the file> */
export function mailtoHref(email, id) {
  return `mailto:${email}?subject=${encodeURIComponent(TEXTS.emailSubject(id))}`
    + `&body=${encodeURIComponent(TEXTS.emailBody(id))}`;
}
