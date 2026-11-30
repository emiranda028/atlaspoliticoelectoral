# Video: España 2026, así quedó el Congreso

**Archivo:** `espana-congreso-vertical.mp4` (1080×1920, 29 s, sin audio). Sirve para Reels, TikTok, Shorts, historias y LinkedIn.

**Tipo:** orgánico. No es apto para anuncio en LinkedIn, porque muestra partidos y resultados.

**Qué muestra:**
1. Portada.
2. El hemiciclo de 350 escaños, que se llena escaño por escaño.
3. Votos y escaños de los seis primeros partidos, con los escaños de 2023 entre paréntesis.
4. ¿Quién llega a 176? Compara PP + Vox con el bloque de la investidura de 2023.
5. El mapa: el partido más votado en cada provincia.
6. Cierre con el logo y la dirección del sitio.

En pantalla figura siempre la fuente: escrutinio provisional del Ministerio del Interior, falta el voto CERA.

## Texto para acompañar

**LinkedIn / X:**
> España votó y así quedó el Congreso, con el 99,97% escrutado: PP 132, PSOE 116, Vox 52. PP y Vox suman 184 escaños, por encima de los 176 de la mayoría absoluta. Todavía falta el voto de los españoles en el exterior, que se cuenta desde el miércoles.
>
> El mapa provincia por provincia, la calculadora de mayorías y los votos de cada partido están en el Atlas. 👇
>
> (link en el primer comentario: https://atlaspoliticoelectoral.com/#espana)

**Instagram / TikTok:**
> 350 escaños, uno por uno. Así quedó el Congreso de España tras las elecciones del 29 de noviembre (escrutinio provisional, 99,97%). Datos: Ministerio del Interior. Todo el detalle, en atlaspoliticoelectoral.com

## Cómo se regenera (plantilla reutilizable)

1. Serví el sitio: `python3 -m http.server 8799`.
2. Corré `node tools/video/render.js <salida.mp4>`. Toma los datos de `data/especiales/espana-2026-resultados.json`.

Para otra elección, se adapta `tools/video/congreso.html`: el título, la fuente y el mapa.
