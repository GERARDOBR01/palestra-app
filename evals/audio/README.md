# Audios de prueba

Grabaciones reales para comparar proveedores de voz a texto con la misma voz y el mismo ruido.

**Los audios no están en este repo, que es público:** son la voz de una persona. Se guardan aparte y `.gitignore`
impide subirlos. Aquí solo quedan las transcripciones (`.txt`) y los registros correctos (`.json`).

- `gym/gym-XXX.m4a`: lees en voz alta el caso `gym-XXX` de `../gym/cases.json`. Su resultado esperado ya existe.
- `gym/libre-XXX.m4a`: hablas libre. Va acompañado de `libre-XXX.txt` con lo que dijiste, palabra por palabra.
  Si además tiene `libre-XXX.json` (el registro correcto, que se arma en el laboratorio), cuenta también para medir el camino completo.

Graba en el gym, con el ruido normal y el celular en la mano o en el bolsillo del short, como lo usarías de verdad.
