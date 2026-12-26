// Läuft täglich um 6 Uhr UTC (7 Uhr Winterzeit, 8 Uhr Sommerzeit) und verschickt
// die fälligen Geburtstags-Benachrichtigungen.

import { pushDienst } from "../../lib/push-dienst";
import { faelligeVersenden, heuteBerlin } from "../../lib/push-server";

export default async (): Promise<void> => {
  const tag = heuteBerlin();
  console.log(`Geburtstage ${tag}:`, await faelligeVersenden(pushDienst(), tag));
};

export const config = { schedule: "0 6 * * *" };
