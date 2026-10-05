# Sistema de diseño de FieldEquity

La guía visual e interactiva está en `/design-system`. Usa datos de muestra.
Los tokens se definen en `app/tokens.css`; `app/globals.css` los conecta con
Tailwind y con los componentes shadcn/Base UI.

## Superficies

| Rol | Token / utilidad | Uso |
| --- | --- | --- |
| Marco | `--canvas` / `bg-canvas` | Fondo del contenido de la aplicación |
| Contenido | `--card` / `bg-card` | Paneles, tablas y tarjetas blancas |
| Compatibilidad | `--background` / `bg-background` | Blanco para componentes existentes |
| Agrupación | `--surface` / `bg-surface` | Controles secundarios y encabezados de tabla |
| Hover | `--surface-hover` | Filas interactivas |
| Selección | `--surface-selected` | Selección persistente |
| Borde | `--border` | Contorno externo de panel |
| División | `--border-subtle` | Filas y separadores internos |
| Control | `--control-border` | Campo de entrada identificable |

Los paneles se apoyan en blanco sobre gris. Un encabezado usa 14 px, peso 600
y frase normal. Las sombras son discretas: `shadow-elev-1` para contenido,
`shadow-elev-2` para elementos flotantes. Evitar sombras distintas por módulo.

## Marca, estados y gráficos

Usar `--accent-soft` con `--accent-deep` para acciones primarias y énfasis.
Los enlaces usan `--accent-text`. El lima tiene poca diferencia con blanco;
reservarlo para rellenos o series sobre oscuro.

Cada estado combina fondo y texto: `info`, `success`, `warning`, `danger` y
`debt`. Acompañar el color con un rótulo. La deuda y el error tienen roles
diferentes: una cuota demorada usa `debt`.

Los colores del patrimonio mantienen su significado: `--serie-campos`,
`--serie-hacienda`, `--serie-liquidez`, `--serie-cobros` y `--serie-total`.
Usar una leyenda y evitar cambiar de color la misma categoría entre gráficos.
Campos usa verde oscuro y hacienda cobre, con contraste de 3,31:1 entre ambas
series. Las barras conservan su color completo al cambiar la selección.

## Tipografía y forma

Switzer se sirve localmente. Las cifras usan `data-numeric` o `tabular-nums`.
Las métricas principales usan `text-metric-xl` (36 px); las secundarias,
`text-metric` (28 px). El cuerpo es 15 px, las tablas y controles 14 px,
los metadatos 13 px y los rótulos 12 px.

| Elemento | Radio | Altura |
| --- | --- | --- |
| Badge | `--radius-sm` (6 px) | Según contenido |
| Control | `--radius-md` (10 px) | 40 px escritorio, 48 px móvil |
| Acción compacta | `--radius-md` | 32 px |
| Tarjeta | `--radius-lg` (14 px) | Según contenido |
| Diálogo | `--radius-xl` (20 px) | Según contenido |

Espaciado en múltiplos de 4 px. `--panel-padding` y `--section-gap` son 20 px.
`--page-gutter` adapta el margen al ancho de pantalla.

## Componentes y accesibilidad

Usar `Panel`, `StatStrip`, `DataTable`, `Button`, `Input` y `Field` para patrones
compartidos. Los wrappers de `components/primitives` definen los tamaños del
producto; `components/ui` conserva la interacción de Base UI.

Los campos con error deben llevar `aria-invalid="true"` y vincular el mensaje
con `aria-describedby="<id>-error"`. Para ayudas, usar `<id>-hint`.
El foco de teclado tiene anillo visible. Los controles y las líneas importantes
requieren contraste 3:1; el texto normal, 4,5:1. `/design-system` calcula los
ratios con los valores del CSS cargado, sin otra copia de los colores.

Las transiciones usan `--duration-fast`, `--duration-normal` o
`--duration-slow`. La preferencia de movimiento reducido elimina la escala
de los botones y la animación de los overlays.
