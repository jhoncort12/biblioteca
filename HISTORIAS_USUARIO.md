
# Historias de usuario
## Sistema de gestión bibliotecaria

**Proyecto:** Sistema de gestión bibliotecaria  
**Tipo:** Prototipo académico con funcionalidades implementadas en JavaScript y persistencia mediante LocalStorage.

---

## HU-01. Búsqueda avanzada de libros

**Como** usuario del sistema bibliotecario,  
**quiero** buscar libros por título, autor o ISBN y filtrar los resultados por categoría,  
**para** encontrar los libros que necesito de manera más rápida.

**Criterios de aceptación:**
- El sistema permite buscar por título, autor o ISBN.
- El sistema muestra las categorías disponibles.
- El usuario puede seleccionar una categoría para filtrar los libros.
- Es posible combinar la búsqueda de texto con el filtro de categoría.
- Si no existen coincidencias, se muestra un mensaje indicando que no hay resultados.

**Responsable:** Jhon Cortes.  
**Estado:** Implementada.

---

## HU-02. Filtros y búsqueda de lectores

**Como** personal de biblioteca,  
**quiero** buscar lectores por nombre, documento, teléfono o correo electrónico y filtrar por su estado,  
**para** consultar y administrar los registros con mayor facilidad.

**Criterios de aceptación:**
- El sistema permite buscar por nombre, documento, teléfono y correo.
- El sistema permite mostrar todos los lectores.
- El sistema permite filtrar únicamente lectores activos.
- El sistema permite filtrar únicamente lectores inactivos.
- Es posible combinar la búsqueda de texto con el filtro de estado.
- Si no existen coincidencias, se muestra un mensaje indicando que no hay resultados.

**Responsable:** Jhon Cortes.  
**Estado:** Implementada.

---

## HU-03. Renovación de préstamos

**Como** personal de biblioteca,  
**quiero** renovar un préstamo activo que todavía no esté vencido,  
**para** ampliar el tiempo que tiene un lector para devolver un ejemplar.

**Criterios de aceptación:**
- El sistema permite renovar préstamos activos y no vencidos.
- Un préstamo devuelto no puede renovarse.
- Un préstamo vencido no puede renovarse.
- Cada préstamo puede renovarse una sola vez.
- La nueva fecha límite se calcula utilizando la duración configurada para los préstamos.
- La renovación queda registrada en el historial de actividad.

**Responsable:** Tatiana Mora.  
**Estado:** implementada.

---

## HU-04. Exportación de reportes

**Como** administrador o personal autorizado,  
**quiero** exportar los reportes del sistema en formato CSV,  
**para** consultar y conservar la información fuera de la aplicación.

**Criterios de aceptación:**
- El sistema permite exportar el reporte seleccionado.
- El archivo generado contiene los encabezados y los registros correspondientes.
- Los datos exportados coinciden con la información mostrada en pantalla.
- El archivo se descarga en formato CSV.
- La exportación funciona con los diferentes reportes disponibles.

**Responsable:** Tatiana Mora.  
**Estado:** implementada.

---

## HU-05. Consulta del historial de actividad

**Como** administrador,  
**quiero** consultar el historial de operaciones realizadas en el sistema,  
**para** hacer seguimiento a las actividades y conocer quién realizó cada operación.

**Criterios de aceptación:**
- Existe una sección para consultar el historial de actividad.
- La sección muestra la fecha, el usuario y la descripción de cada operación.
- El administrador puede buscar registros por usuario o descripción.
- El historial se actualiza cuando se realizan nuevas operaciones.
- La sección solamente está disponible para el rol administrador.

**Responsable:** Ximena Diaz.  
**Estado:** Implementada.

---

## HU-06. Consulta de disponibilidad de ejemplares

**Como** personal de biblioteca,  
**quiero** consultar la cantidad de ejemplares disponibles, prestados y extraviados de cada libro,  
**para** conocer el estado del inventario sin tener que revisar cada ejemplar individualmente.

**Criterios de aceptación:**
- La lista de libros muestra el total de ejemplares asociados a cada libro.
- Se muestra cuántos ejemplares están disponibles.
- Se muestra cuántos ejemplares están prestados.
- Se muestra cuántos ejemplares están extraviados.
- Las cantidades se actualizan cuando cambia el estado de un ejemplar.
- Los conteos coinciden con los registros del inventario.

**Responsable:** Ximena Diaz.  
**Estado:** Implementada.

---

## Distribución del trabajo

| Integrante | Historias asignadas |
|---|---|
| Jhon Cortes | HU-01 y HU-02 |
| Tatiana Mora | HU-03 y HU-04 |
| Ximena Diaz | HU-05 y HU-06 |

