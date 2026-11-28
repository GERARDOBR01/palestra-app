# 5. Glosario

Las palabras que vas a ver en el código y en estas guías, en una frase cada una.

## Programación

| Palabra | Qué es |
|---|---|
| Tipo / `interface` | La forma que debe tener un dato; TypeScript te avisa si no la cumple |
| Unión de tipos | `'up' \| 'reset'`: el valor solo puede ser uno de esos |
| Función pura | Con los mismos datos da siempre lo mismo y no cambia nada afuera |
| Inmutabilidad | En vez de cambiar un objeto, se crea otro con el cambio (`{ ...d, log }`) |
| `async` / `await` | Esperar algo lento (la red) sin congelar la app |
| Promesa | El valor que va a llegar de algo asíncrono |
| Módulo | Un archivo que exporta funciones para otros (`export function ...`) |

## React y la app

| Palabra | Qué es |
|---|---|
| Componente | Una función que regresa lo que se ve (`<Button />`) |
| Props | Lo que un componente recibe de quien lo usa (`label="Seguir"`) |
| Estado (`useState`) | Un valor que, al cambiar, vuelve a pintar el componente |
| Efecto (`useEffect`) | Código que corre después de pintar: suscribirse, leer de la red |
| Hook | Función que empieza con `use` y usa estado o efectos (`useTemplates`) |
| Contexto | Un valor compartido por toda una rama de componentes (la sesión, el buzón) |
| Ruta | En expo-router, cada archivo de `src/app/` es una pantalla |

## Datos

| Palabra | Qué es |
|---|---|
| Llave primaria / foránea | Identifica una fila / apunta a la fila de otra tabla |
| Restricción | Regla que la base hace cumplir (`check`, `unique`, `not null`) |
| Índice | Estructura que acelera una búsqueda |
| RLS | Políticas que filtran qué filas ve y cambia cada usuario |
| Transacción | Varias operaciones que pasan todas o ninguna |
| Migración | Archivo con fecha que cambia el esquema de la base |
| `upsert` | Insertar o, si ya existe, actualizar |
| Idempotente | Hacerlo dos veces da lo mismo que una |
| Buzón (*outbox*) | Cola en el teléfono de lo que espera subir |
| Interfaz optimista | Mostrar el cambio antes de que la nube confirme |
| Last-write-wins | En un conflicto, gana el cambio más reciente |
| JSON / `jsonb` | Texto con estructura; `jsonb` es su versión binaria en Postgres |

## Entrenamiento (lo que modela la app)

| Palabra | Qué es |
|---|---|
| RPE | Qué tan duro fue, del 1 al 10 |
| RIR | Repeticiones que te quedaban en reserva |
| Doble progresión | Subir reps hasta el tope del rango y luego subir el peso |
| Descarga (*deload*) | Una semana más ligera para recuperarte |
| Puesta a punto (*taper*) | Bajar el volumen antes de competir, manteniendo el peso |
| Volumen | Cuánto trabajo: series × reps × peso |
