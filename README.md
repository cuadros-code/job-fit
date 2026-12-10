# Buscador de empleo local

Reúne ofertas, las puntúa contra tu perfil y lleva el seguimiento. No postula por ti ni usa tus cuentas.

## Usar

Necesitas Node 18 o superior. No hay que instalar nada más.

    npm start

O haz doble clic en `start.command`. Se abre en http://localhost:4747.

1. Completa "Mi perfil" y guarda.
2. Pulsa "Buscar ofertas".
3. Abre las que te interesen, postula en la web original y cambia su estado.

## Fuentes

[Get on Board](https://www.getonbrd.com), [Remotive](https://remotive.com), [Remote OK](https://remoteok.com) y [Jobicy](https://jobicy.com).
Las respuestas se reutilizan durante 6 horas para respetar sus límites.

## Tus datos

Se guardan en `data/data.json` (cópialo para hacer un respaldo). Al buscar, tus cargos se envían a Get on Board
como términos de búsqueda; las demás fuentes se descargan completas y se filtran en tu equipo.

## Puntuación

Cargo en el título: 45. Habilidades: hasta 35. Ubicación: 20.

## Pruebas

    npm test
