# Cosas para revisar con el encargado

Salió de cruzar las planillas de Excel contra los comprobantes de venta (PDF y fotos) al cargar todo al sistema.

**Actualizado el 24/09/2026** con las respuestas del campo. Lo resuelto quedó marcado; lo que sigue abierto está en **Preguntas pendientes** al final. La misma lista, siempre al día, está en el sistema en **Operaciones › Planilla vs. papel** (se puede imprimir) y en **Calendario** (datos que faltan).

Quiénes son quiénes:

- **La Medialuna de Tostado S.A.** (LML): la sociedad. Campos La Medialuna y Don Pancho. La cuenta particular es de **E.W** (Ezequiel Weppler).
- **J.W** (Jorge Weppler): otra persona. Su campo es **El Manantial**, con otro RENSPA (20-011-0-02250/00).
- **Nicolás (NW)**: el encargado.

---

## Respuestas del campo y qué se hizo

| # | Tema | Respuesta | Qué se hizo |
|---|---|---|---|
| 1 | Venta Rosgan 16/09/2024 no estaba en la planilla | No se cargó | Queda en el sistema tomada del comprobante 0005-00046688. |
| 2 | Feria marzo 2026 cruzada | Están al revés | El sistema ya sigue a los dos papeles (invernada 0005-00059837: 1 toro + 3 vacas; faena 0005-00059842: 2 toros). La vaca de Ganadera MIF quedó separada de las dos de Don Leandro. |
| 3 | Bruto mezclado con total en la planilla | Hay que acomodar el Excel | El sistema guarda bruto, gastos e IVA por separado, siempre del papel. En Planilla vs. papel se ve cada fila donde la planilla anotó el total como bruto. |
| 4 | Comisión incompleta | Lo que está en el papel manda | Cada liquidación tiene su desglose completo (comisión, compensación, recepción, derecho municipal, SENASA, retenciones). Los gastos de cada venta salen de ahí. |
| 5 | ¿Tabla propia para comparar? | Sí | Nueva pantalla **Planilla vs. papel**: planilla, comprobante y sistema lado a lado, con lo que no coincide en rojo. |
| 6 | Fila con datos imposibles (2020) | Es lo mejor que hay | Sin cambios. |
| 7 | Compras vacías desde 2020 | Ok | Sin cambios. |
| 8 | Ventas a nombre de otro | Son dos campos, dos titulares | Cada liquidación guarda a nombre de quién salió. Ver **Punto 8** abajo. |
| 8 bis | Tabla + click al comprobante | Sí | Cada venta abre su liquidación: datos, qué se vendió, desglose, cuotas, cruce con la planilla y el papel adjunto. Se puede imprimir. |
| 9 | Fechas | Decisión del sistema | En las tablas va la **fecha de operación** (la del remate). La de liquidación está en el detalle. |
| 10 | Cuenta particular desprolija | Ordenarla | Nueva pantalla **Operaciones › Cuenta particular**, con saldo renglón por renglón. El saldo ahora cierra (ver **Punto 10**). |
| 11 | "No hay gasto real" | Sí hay: está en la cuenta particular | La cuota mensual de E.W permite estimar el gasto real. Ver **Punto 11**. |
| 12 | Datos que no existen | Armar un calendario | Nueva pantalla **Calendario**, con destetes y tactos faltantes cargados como "pedir el dato", cada uno con su pregunta. |
| — | Mortandad | Dejar 5% | Sin cambios. |
| 13 | Dashboard solo con cabezas | Medir kilos y alquiler | Panel **Crecimiento del negocio**: kilos, ingresos (ventas + alquiler) o cabezas por ejercicio. |
| 14 | Microcopy | Agregar "?" con explicación | Ícono ? en los números y columnas principales del dashboard, ventas, cobranzas y pantallas nuevas. |

---

## Punto 8. Ventas a nombre de otro, compartidas y cruzadas

**Toros julio 2025: no había cruce, había dos liquidaciones.** El PDF "venta 9 toros" trae **dos** comprobantes de Riboldi:

- **0013-00003772**, a nombre de **Weppler, Jorge Roberto** (El Manantial): 18 toros, $19.119.750. **No es del campo.** Quedó registrada solo para que no se mezcle.
- **0013-00003773**, a nombre de **La Medialuna de Tostado S.A.**: 5 toros + 4 toritos = **9 cabezas**, bruto $9.558.900, total $10.034.455,28.

La planilla anotaba 9 toros y $10.034.455: eran los de la sociedad, pero con el total con IVA en la columna de bruto. Antes el sistema los tenía atados por error al comprobante de Jorge. Corregido.

**Vacas 13/11/2024 (0005-00047632): compartida.** El papel está a nombre de la sociedad y dice 39 vacas por $19.550.240. La planilla y el nombre del archivo ("Vacas 28") dicen 28, y el importe anotado es justo 28/39 del bruto. El sistema toma 28 cabezas propias y prorratea el resto. **Falta confirmar** de quién eran las otras 11.

**Vacas 24/07/2026 (0005-00063362): cabezas distintas.** El papel dice 65 (50 vacas + 15 vaquillonas); la planilla, 61. El sistema toma 65 (está a nombre de la sociedad). **Falta confirmar.**

**Hacienda que pasa por la cuenta particular y no por la planilla de ventas.** Algunos ejemplos (la lista completa está en Planilla vs. papel):

- 26/07/2022 · "1 toro de JW fact para LML debe a JW" ($101.480)
- 24/01/2023 · "vta 2 vacas feria de LML a nombre JW" ($141.299)
- 11/06/2025 · "3 vacas * 554.040 c/u vta JW" ($1.662.120)
- 04/03/2026 · "1 nov 400x4000 ….79 %" ($1.264.000)
- 24/07/2026 · "1 novillo consumo estancia 550 * 4000" ($2.200.000)
- 15/09/2026 · "3 vacas 362 k * 2750" ($2.986.500)

Son ventas o consumos que no figuran en la planilla de compras y ventas. Hay que decidir si se cargan como ventas del campo.

---

## Punto 8 bis. Consignatarias

Son tres, más dos papeles donde no figura quién liquidó:

- **Ganaderos de Ceres Coop. Ltda.** (CUIT 33-52310647-9): comprobantes `0005-…`
- **Cooperativa Agrícola Ganadera Guillermo Lehmann** (CUIT 30-50827318-1): `2106-…`
- **RIBOLDI S.A.** (CUIT 30-55790268-2): `0013-…`
- Los dos `2005-…` (noviembre 2025) no dicen la consignataria; solo el agente de retención 30-60853497-7.

La consignataria ya se registra aparte del comprador, y en Planilla vs. papel hay una tabla que compara cuánto se llevó cada una sobre el bruto.

---

## Punto 10. Por qué no cerraba el saldo de la cuenta particular

El saldo real de la planilla es **−$1.792.746**, no −$5.792.746. La planilla cierra perfecto renglón por renglón; lo que fallaba era la carga:

1. **Fila 190:** transferencia de $700.000 con la fecha mal tipeada (17/02/1904). No había entrado. Va entre el 10/08 y el 24/08/2023; se puso 17/08/2023, a confirmar.
2. **Fila 435:** ingreso de **$4.000.000 sin fecha ni concepto**, debajo del último movimiento. Tampoco había entrado. Es lo que lleva el saldo de −$5.792.746 a −$1.792.746.
3. **Saldo inicial:** la planilla arranca debiendo $44.635. Se agregó como renglón.

Con eso la suma da exactamente el saldo de la planilla. Quedan **4 renglones con texto y sin importe**, que no mueven el saldo. Uno importa: fila 338, "29 % LML marzo 25 — 2.899.871 ya saldado en marzo pero faltó anotar". Si es así, el saldo real está $2.899.871 más abajo.

---

## Punto 11. Gasto real

La cuenta particular trae todos los meses la parte de E.W del gasto de la sociedad ("32 % LML dic.23", "29 % LML junio 25"). Si ese porcentaje es sobre **todo** el gasto del mes, dividiendo sale el gasto real. Por ejemplo, diciembre 2023: $1.780.089 / 32% = **$5,56 millones**.

Comparado con el presupuesto cargado (PLAN LML FINANCIERO), el gasto real estimado sale **entre 2 y 3 veces más alto** casi todos los meses. La tabla mes por mes está en Operaciones › Cuenta particular. Hay que confirmar que el porcentaje es sobre el total, porque si lo es, el resultado del campo está sobreestimado.

---

## Preguntas pendientes para Nicolás

1. **Vacas 13/11/2024:** ¿de quién eran las 11 vacas que no son de la sociedad? ¿Se le pasó a Jorge su parte?
2. **Vacas 24/07/2026:** el papel dice 65 cabezas y la planilla 61. ¿Cuatro eran de otro dueño o es un error?
3. **Feria 23/07/2024:** la planilla anota un tercer animal (1 toro de 250 kg, $150.000) que no está en la liquidación 0005-00044730. ¿Hay otro papel?
4. **55 vacas, capitalización (nov 2025):** la planilla anota $9.383.374 de gastos; el papel, $2.337.060 de comisión. ¿Qué más se descontó? ¿Los 21.725 kg son de balanza? ¿Qué consignataria liquidó?
5. **10 novillos (nov 2025):** la planilla anota $11.409.752 de bruto; el papel, $12.950.910. ¿De dónde sale el número de la planilla?
6. **Cuenta particular:** ¿qué es el ingreso de $4.000.000 sin fecha (fila 435)? ¿Se pagó la cuota de marzo 2025 ($2.899.871) que "faltó anotar"?
7. **Gasto real:** ¿el 29 % / 32 % de la cuota de E.W es sobre todo el gasto del mes?
8. **Hacienda en la cuenta particular:** ¿las ventas y consumos que pasan por esa cuenta (lista arriba) se cargan como ventas del campo?
9. **Destetes 2021 a 2026:** fecha, cantidad de terneros y peso promedio. Del de 2023 solo hay un flete de destete pagado el 05/06/2023.
10. **Tactos 2021 a 2025:** fecha, vacas revisadas y preñadas.
11. **Aftosa:** cuántas cabezas se vacunaron en noviembre 2024 y noviembre 2025.
12. **Cuotas demoradas:** desde el 24/09/2026 una cuota se da por cobrada sola 7 días después de vencer. Si alguna de las liquidaciones cargadas no entró, hay que avisarlo desde el detalle de esa venta (queda "demorada" hasta que se cobre).

---

## Pendiente del lado del sistema

- **Subir los papeles.** Los números de las 23 liquidaciones ya están cargados, pero los archivos (fotos y PDF) todavía no están en el sistema. Desde el detalle de cada venta, el botón "Adjuntar el comprobante" los sube. Los archivos están en `data/`.
- **Ventas sin papel:** 95 de las 129 ventas del sistema salen solo de la planilla. Si aparecen más comprobantes, se cargan y quedan atados a su venta.
- **Excel:** la planilla sigue con bruto y total mezclados. Para las ventas nuevas conviene anotar siempre el número de liquidación: con eso el sistema hace el cruce solo.
