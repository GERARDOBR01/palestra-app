// La vista en el navegador con los dobles: en el navegador, la base del teléfono (expo-sqlite) arranca en un worker y
// las llamadas síncronas fallan hasta que termina. Se espera a que abra una vez y luego arranca la app como siempre.
import { openDatabaseAsync } from 'expo-sqlite';

openDatabaseAsync('rolar.db').then(() => require('expo-router/entry-classic'));
