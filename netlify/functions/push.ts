// An- und Abmelden für Geburtstags-Benachrichtigungen (Logik in lib/push-server.ts).

import { pushDienst } from "../../lib/push-dienst";
import { verarbeitePush } from "../../lib/push-server";

export default (anfrage: Request): Promise<Response> => verarbeitePush(anfrage, pushDienst());

export const config = { path: "/api/push" };
