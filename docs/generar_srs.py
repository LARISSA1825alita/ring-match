# -*- coding: utf-8 -*-
"""Genera el SRS (IEEE 830) de RingMatch en formato .docx."""
import sys
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUT = sys.argv[1]
NAVY = RGBColor(0x0B, 0x1F, 0x3A)
RED = RGBColor(0xC8, 0x10, 0x2E)
BLACK = RGBColor(0x11, 0x11, 0x11)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
NAVY_HEX, RED_HEX, LIGHT_HEX = "0B1F3A", "C8102E", "EEF1F6"

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21.59), Cm(27.94)
for side in ("left_margin", "right_margin"):
    setattr(sec, side, Cm(2.3))
sec.top_margin, sec.bottom_margin = Cm(2.2), Cm(2.2)

# ---------- estilos ----------
st = doc.styles
normal = st["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(11)
normal.font.color.rgb = BLACK
normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.15

for name, size, color, before, after in (
    ("Heading 1", 18, NAVY, 18, 8),
    ("Heading 2", 14, RED, 14, 6),
    ("Heading 3", 12, NAVY, 10, 4),
):
    s = st[name]
    s.font.name = "Calibri"
    s.font.size = Pt(size)
    s.font.bold = True
    s.font.color.rgb = color
    rfonts = s.element.rPr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        s.element.rPr.append(rfonts)
    for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(a), "Calibri")
    for a in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if rfonts.get(qn(a)) is not None:
            del rfonts.attrib[qn(a)]
    s.paragraph_format.space_before = Pt(before)
    s.paragraph_format.space_after = Pt(after)
    s.paragraph_format.keep_with_next = True


def bottom_border(paragraph, color=RED_HEX, size=12):
    pPr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single")
    b.set(qn("w:sz"), str(size))
    b.set(qn("w:space"), "4")
    b.set(qn("w:color"), color)
    pbdr.append(b)
    pPr.append(pbdr)


def shade(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def set_cell_margins(table, top=60, bottom=60, left=100, right=100):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for k, v in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        e = OxmlElement(f"w:{k}")
        e.set(qn("w:w"), str(v))
        e.set(qn("w:type"), "dxa")
        mar.append(e)
    tblPr.append(mar)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    h = OxmlElement("w:tblHeader")
    h.set(qn("w:val"), "true")
    trPr.append(h)


def add_field(paragraph, instr):
    run = paragraph.add_run()
    f1 = OxmlElement("w:fldChar"); f1.set(qn("w:fldCharType"), "begin")
    it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = instr
    f2 = OxmlElement("w:fldChar"); f2.set(qn("w:fldCharType"), "separate")
    t = OxmlElement("w:t"); t.text = "Actualice el campo (F9) para ver el índice."
    f3 = OxmlElement("w:fldChar"); f3.set(qn("w:fldCharType"), "end")
    run._r.append(f1); run._r.append(it); run._r.append(f2); run._r.append(t); run._r.append(f3)
    return run


def fix_widths(t, widths_cm):
    tblPr = t._tbl.tblPr
    lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed"); tblPr.append(lay)
    tw = tblPr.find(qn("w:tblW"))
    if tw is None:
        tw = OxmlElement("w:tblW"); tblPr.append(tw)
    tw.set(qn("w:w"), str(int(sum(widths_cm) * 567))); tw.set(qn("w:type"), "dxa")
    for i, col in enumerate(t.columns):
        col.width = Cm(widths_cm[i])


def H1(text):
    p = doc.add_heading(text, level=1)
    bottom_border(p)
    return p


def H2(text):
    return doc.add_heading(text, level=2)


def H3(text):
    return doc.add_heading(text, level=3)


def P(text, bold_prefix=None, italic=False, align=None):
    p = doc.add_paragraph()
    if bold_prefix:
        r = p.add_run(bold_prefix)
        r.bold = True
        r.font.color.rgb = NAVY
    r = p.add_run(text)
    r.italic = italic
    if align:
        p.alignment = align
    return p


def BUL(text, bold_prefix=None, level=0):
    p = doc.add_paragraph(style="List Bullet" if level == 0 else "List Bullet 2")
    if bold_prefix:
        r = p.add_run(bold_prefix)
        r.bold = True
    p.add_run(text)
    p.paragraph_format.space_after = Pt(2)
    return p


def TABLE(headers, rows, widths_cm, font_size=9.5, first_col_bold=False):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.style = "Table Grid"
    t.autofit = False
    set_cell_margins(t)
    hdr = t.rows[0]
    repeat_header(hdr)
    for i, h in enumerate(headers):
        c = hdr.cells[i]
        c.width = Cm(widths_cm[i])
        shade(c, NAVY_HEX)
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        par = c.paragraphs[0]
        par.paragraph_format.space_after = Pt(0)
        r = par.add_run(h)
        r.bold = True
        r.font.size = Pt(font_size)
        r.font.color.rgb = WHITE
    for ri, row in enumerate(rows):
        cells = t.add_row().cells
        for i, val in enumerate(row):
            c = cells[i]
            c.width = Cm(widths_cm[i])
            if ri % 2 == 1:
                shade(c, LIGHT_HEX)
            lines = val if isinstance(val, list) else [val]
            for li, line in enumerate(lines):
                par = c.paragraphs[0] if li == 0 else c.add_paragraph()
                par.paragraph_format.space_after = Pt(1)
                par.paragraph_format.line_spacing = 1.0
                r = par.add_run(str(line))
                r.font.size = Pt(font_size)
                if first_col_bold and i == 0:
                    r.bold = True
                    r.font.color.rgb = NAVY
    fix_widths(t, widths_cm)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


# =====================================================================
# PORTADA
# =====================================================================
band = doc.add_table(rows=1, cols=1)
band.alignment = WD_TABLE_ALIGNMENT.CENTER
band.autofit = False
c = band.rows[0].cells[0]
c.width = Cm(17)
shade(c, NAVY_HEX)
set_cell_margins(band, 500, 500, 400, 400)
fix_widths(band, [17])
p = c.paragraphs[0]
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("RING")
r.bold = True; r.font.size = Pt(44); r.font.color.rgb = WHITE
r = p.add_run("MATCH")
r.bold = True; r.font.size = Pt(44); r.font.color.rgb = RED
p2 = c.add_paragraph()
p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p2.add_run("Plataforma de gestión de boxeo amateur, torneos y matchmaking")
r.font.size = Pt(13); r.font.color.rgb = WHITE

for _ in range(3):
    doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Especificación de Requerimientos de Software (SRS)")
r.bold = True; r.font.size = Pt(22); r.font.color.rgb = NAVY
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Conforme al estándar IEEE 830-1998")
r.font.size = Pt(13); r.font.color.rgb = RED
bottom_border(p, RED_HEX, 8)
for _ in range(3):
    doc.add_paragraph()

TABLE(
    ["Campo", "Valor"],
    [
        ["Proyecto", "RingMatch"],
        ["Documento", "SRS-RM-001"],
        ["Versión", "1.0"],
        ["Fecha", "1 de diciembre de 2026"],
        ["Estado", "Versión para revisión"],
        ["Stack", "Spring Boot · React · MySQL · Docker · Jenkins · Nginx · AWS EC2"],
    ],
    [5, 12],
    font_size=10.5,
    first_col_bold=True,
)
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

# ---------- control de versiones e índice ----------
H1("Control de versiones")
TABLE(
    ["Versión", "Fecha", "Descripción del cambio", "Autor"],
    [["1.0", "01/12/2026", "Versión inicial del documento.", "Equipo RingMatch"]],
    [2.2, 2.8, 8.5, 3.5],
)
H1("Índice")
add_field(doc.add_paragraph(), 'TOC \\o "1-2" \\h \\z \\u')
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

# =====================================================================
# 1. INTRODUCCIÓN
# =====================================================================
H1("1. Introducción")
H2("1.1 Propósito")
P("Este documento especifica de forma completa los requerimientos funcionales y no funcionales de "
  "RingMatch, una aplicación web para la gestión de boxeo amateur: perfiles deportivos, validación "
  "documental, gestión de gimnasios y peleadores, publicación de torneos y emparejamiento de peleas "
  "(matchmaking). Está dirigido al equipo de desarrollo, a los responsables de calidad y despliegue, "
  "y al personal docente que evalúa el proyecto. Sirve como acuerdo base sobre qué debe hacer el sistema "
  "y como referencia para el diseño, la construcción y las pruebas.")
H2("1.2 Alcance")
P("RingMatch conecta a boxeadores amateurs con entrenadores y organizadores de eventos. El sistema:")
for t in [
    "Permite el registro independiente de boxeadores mayores de edad y de entrenadores.",
    "Administra catálogos oficiales (categorías de peso, comisiones, estados, municipios y tipos de documento) mediante un SuperAdmin.",
    "Valida la elegibilidad de los peleadores mediante el acta de nacimiento y la de los entrenadores mediante su licencia.",
    "Permite a los entrenadores administrar su gimnasio y su roster de peleadores (mayores y menores de edad), de forma individual o por carga masiva CSV.",
    "Permite publicar torneos, recibir postulaciones y armar la cartelera de peleas con reglas de emparejamiento justo por peso, categoría, edad y experiencia.",
    "Se despliega en contenedores Docker sobre AWS EC2, con integración y entrega continua en Jenkins para los ambientes test y prod, detrás de un proxy inverso Nginx con HTTPS.",
]:
    BUL(t)
P("Queda fuera del alcance de esta versión: pagos y venta de boletos, transmisión en vivo, "
  "ranking oficial federativo, notificaciones por correo/SMS y aplicaciones móviles nativas. "
  "La capacidad PWA (instalación y modo offline) se documenta como requerimiento opcional para una "
  "fase posterior.")
H2("1.3 Definiciones, acrónimos y abreviaturas")
TABLE(
    ["Término", "Definición"],
    [
        ["Boxeador amateur", "Peleador no profesional registrado en la plataforma."],
        ["Roster", "Lista de peleadores bajo la tutela de un entrenador."],
        ["Evento / Torneo", "Función de boxeo organizada por un entrenador, con fecha, sede y convocatoria."],
        ["Postulación", "Solicitud de un peleador para ser considerado en un evento."],
        ["Pelea (bout)", "Enfrentamiento programado entre dos peleadores: esquina roja y esquina azul."],
        ["Cartelera", "Conjunto ordenado de peleas de un evento."],
        ["Matchmaking", "Proceso de emparejar peleadores compatibles."],
        ["Categoría de peso", "Rango oficial de peso (kg) en el que compite un peleador."],
        ["SuperAdmin", "Administrador global del sistema."],
        ["RBAC", "Role-Based Access Control: control de acceso basado en roles."],
        ["JWT", "JSON Web Token: token firmado que acredita la identidad y el rol del usuario."],
        ["API REST", "Interfaz de programación sobre HTTP que intercambia JSON."],
        ["CRUD", "Create, Read, Update, Delete."],
        ["CI/CD", "Integración y entrega continuas."],
        ["PR", "Pull Request: solicitud de integración de cambios entre ramas Git."],
        ["EC2", "Servicio de máquinas virtuales de Amazon Web Services."],
        ["DuckDNS", "Servicio gratuito de DNS dinámico."],
        ["Certbot", "Cliente de Let's Encrypt para emitir certificados SSL/TLS."],
        ["PWA", "Progressive Web App: aplicación web instalable con soporte offline."],
        ["RF / RNF / RN", "Requerimiento funcional / no funcional / regla de negocio."],
    ],
    [4.2, 12.8],
    first_col_bold=True,
)
H2("1.4 Referencias")
for t in [
    "IEEE Std 830-1998, IEEE Recommended Practice for Software Requirements Specifications.",
    "Documentación oficial de Spring Boot 4 y Spring Security 7 (spring.io).",
    "Documentación oficial de React 19 y React Router (react.dev, reactrouter.com).",
    "Documentación de MySQL 8.0 (dev.mysql.com).",
    "Documentación de Docker y Docker Compose (docs.docker.com).",
    "Documentación de Jenkins Pipeline y Jenkins Credentials (jenkins.io).",
    "OWASP Top 10 y OWASP ASVS 4.0 para requerimientos de seguridad.",
    "Guía de arquitectura, seguridad y cumplimiento de rúbrica del proyecto.",
]:
    BUL(t)
H2("1.5 Visión general del documento")
P("La sección 2 describe el producto en su contexto, sus funciones por rol, los usuarios y las "
  "restricciones. La sección 3 detalla los requerimientos funcionales con criterios de aceptación, las "
  "interfaces externas y los requerimientos no funcionales. La sección 4 formaliza las reglas de negocio "
  "y la sección 5 presenta la matriz de trazabilidad.")

# =====================================================================
# 2. DESCRIPCIÓN GENERAL
# =====================================================================
H1("2. Descripción general")
H2("2.1 Perspectiva del producto")
P("RingMatch es un sistema nuevo e independiente con arquitectura cliente-servidor de tres capas:")
TABLE(
    ["Capa", "Tecnología", "Responsabilidad"],
    [
        ["Presentación", "React (Vite), React Router, React Hook Form + Zod", "Interfaz web responsiva por rol; validación de formularios en el cliente."],
        ["Lógica de negocio", "Java 21, Spring Boot 4, Spring Security, JJWT, Jakarta Validation", "API REST, autenticación JWT, autorización RBAC, reglas de negocio y matchmaking."],
        ["Datos", "MySQL 8.0 (puerto 3306), Spring Data JPA", "Persistencia de usuarios, catálogos, perfiles, eventos y peleas."],
        ["Archivos", "Volumen Docker mapeado a disco del EC2", "Almacenamiento persistente de actas y licencias fuera del contenedor."],
        ["Infraestructura", "AWS EC2, Docker Compose, Nginx, DuckDNS, Certbot, Jenkins", "Despliegue aislado por ambiente, HTTPS y CI/CD."],
    ],
    [3.0, 6.2, 7.8],
    first_col_bold=True,
)
P("Flujo de una petición: el navegador accede por HTTPS al dominio DuckDNS; el Nginx de borde termina "
  "TLS y envía la petición al contenedor web del ambiente correspondiente (test o prod) por la red interna "
  "de Docker; ese contenedor sirve la aplicación React y reenvía las rutas /api al contenedor de Spring "
  "Boot, que a su vez consulta MySQL. Ningún contenedor de aplicación publica puertos en el host.")

H2("2.2 Funciones del producto por rol")
H3("SuperAdmin")
for t in [
    "CRUD de categorías de peso, comisiones de boxeo, estados, municipios y tipos de documento.",
    "Revisión y dictamen (aprobar/rechazar) de actas de nacimiento y licencias de entrenador.",
    "Activación y desactivación de cuentas de usuario.",
    "Consulta de indicadores generales del sistema.",
]:
    BUL(t)
H3("Boxeador amateur (mayor de edad)")
for t in [
    "Registro e inicio de sesión independientes.",
    "Gestión de su perfil deportivo: peso, categoría, gimnasio, experiencia y récord.",
    "Carga de su acta de nacimiento para verificación.",
    "Exploración de eventos publicados y postulación a ellos; seguimiento de sus postulaciones.",
]:
    BUL(t)
H3("Entrenador / Manager")
for t in [
    "Registro de credenciales: licencia, número de afiliación y comisión; carga del documento de licencia.",
    "Alta y edición de su gimnasio.",
    "Gestión del roster: registro individual o masivo (CSV) de peleadores mayores y menores de edad.",
    "Creación y publicación de eventos; revisión de postulaciones propias y externas.",
    "Armado de la cartelera con sugerencias automáticas de emparejamiento y registro de resultados.",
]:
    BUL(t)
H3("Visitante (no autenticado)")
BUL("Consulta de la página de inicio y de la cartelera de eventos publicados.")

H2("2.3 Características de los usuarios")
TABLE(
    ["Rol", "Perfil", "Frecuencia de uso", "Habilidad técnica"],
    [
        ["SuperAdmin", "Personal administrativo de la plataforma o de la liga.", "Diaria", "Media-alta"],
        ["Boxeador", "Atleta de 18 años o más; usa principalmente el teléfono.", "Semanal", "Básica"],
        ["Entrenador", "Responsable de gimnasio; organiza eventos y gestiona varios peleadores.", "Diaria en temporada de eventos", "Básica-media"],
        ["Visitante", "Aficionado o familiar que consulta carteleras.", "Ocasional", "Básica"],
    ],
    [3.0, 7.0, 3.5, 3.5],
    first_col_bold=True,
)

H2("2.4 Restricciones")
H3("Restricciones tecnológicas")
for t in [
    "Backend obligatorio en Java con Spring Boot; frontend obligatorio en React.",
    "Base de datos MySQL escuchando en el puerto 3306.",
    "Toda la solución se empaqueta con Dockerfile por servicio, docker-compose.yml y archivo .env.",
    "Los archivos subidos no se guardan dentro de la imagen del contenedor; se persisten en un volumen.",
]:
    BUL(t)
H3("Restricciones de infraestructura")
for t in [
    "Despliegue en una instancia AWS EC2 con Ubuntu.",
    "Security Group con únicamente los puertos 80 (HTTP), 443 (HTTPS), 8080 (Jenkins) y 3306 (MySQL) abiertos.",
    "Los contenedores de aplicación no publican puertos en el host; solo se comunican por redes internas de Docker.",
    "Todo el tráfico web pasa por un proxy inverso Nginx con dominio DuckDNS y certificado SSL emitido con Certbot.",
    "Flujo de ramas: main (base) → develop → PR a test → PR a prod.",
    "Pipelines de Jenkins separados para test y prod, disparados por webhook y con secretos en Jenkins Credentials.",
]:
    BUL(t)
H3("Restricciones regulatorias y de dominio")
for t in [
    "El registro independiente está restringido a personas de 18 años o más.",
    "Los menores de edad solo pueden ser registrados por un entrenador, quien asume su tutela deportiva.",
    "Los datos personales y documentos se tratan como información confidencial.",
]:
    BUL(t)

H2("2.5 Suposiciones y dependencias")
for t in [
    "Los usuarios cuentan con un navegador moderno (Chrome, Edge, Firefox o Safari en sus dos últimas versiones).",
    "El catálogo de categorías de peso es mantenido por el SuperAdmin y refleja las divisiones oficiales vigentes.",
    "La instancia EC2 tiene IP pública asociada al dominio DuckDNS y Docker instalado.",
    "El repositorio Git está alojado en un servicio con soporte de webhooks (por ejemplo, GitHub).",
]:
    BUL(t)

# =====================================================================
# 3. REQUERIMIENTOS ESPECÍFICOS
# =====================================================================
H1("3. Requerimientos específicos")
H2("3.1 Requerimientos funcionales")
P("Prioridad: Alta (indispensable para la entrega), Media (importante), Baja (deseable). "
  "Roles: SA = SuperAdmin, BX = Boxeador, EN = Entrenador, PU = Público.")

RF = []  # (id, modulo, nombre, roles, prioridad, descripcion, [criterios], [RN])


def rf(id_, mod, name, roles, prio, desc, crit, rn=()):
    RF.append((id_, mod, name, roles, prio, desc, crit, list(rn)))


M_AUTH, M_ADM, M_BX, M_EN, M_EV, M_PUB = (
    "Autenticación", "Administración", "Boxeador", "Entrenador", "Eventos y matchmaking", "Público")

rf("RF-01", M_AUTH, "Registro independiente de boxeador", "PU", "Alta",
   "El sistema debe permitir que una persona se registre como boxeador capturando nombre, apellidos, correo, contraseña, fecha de nacimiento y sexo.",
   ["Si la edad calculada es menor a 18 años, el registro se rechaza con el mensaje correspondiente.",
    "El correo debe ser único; un correo repetido devuelve error 409.",
    "La contraseña cumple la política de RN-16 y se almacena cifrada con BCrypt.",
    "Al registrarse se crea el usuario con rol BOXER y un perfil deportivo vacío con estado de verificación PENDIENTE."],
   ["RN-01", "RN-16"])
rf("RF-02", M_AUTH, "Registro de entrenador", "PU", "Alta",
   "El sistema debe permitir el registro de entrenadores con nombre, apellidos, correo, teléfono y contraseña.",
   ["El correo debe ser único.", "Se crea el usuario con rol COACH y su perfil con licencia en estado PENDIENTE.",
    "El entrenador puede iniciar sesión de inmediato, pero no publicar eventos hasta que su licencia sea aprobada."],
   ["RN-05", "RN-16"])
rf("RF-03", M_AUTH, "Inicio de sesión", "PU", "Alta",
   "El sistema debe autenticar al usuario con correo y contraseña y devolver un token JWT firmado que incluya identificador y rol.",
   ["Credenciales inválidas devuelven 401 sin indicar cuál dato es incorrecto.",
    "Una cuenta desactivada no puede iniciar sesión.",
    "El token expira según la configuración (por defecto 8 horas).",
    "Tras el inicio de sesión, el usuario es dirigido al panel de su rol."])
rf("RF-04", M_AUTH, "Cierre de sesión", "SA, BX, EN", "Alta",
   "El sistema debe permitir cerrar sesión eliminando el token del cliente.",
   ["Tras cerrar sesión, las rutas protegidas redirigen a la pantalla de inicio de sesión."])
rf("RF-05", M_AUTH, "Control de acceso por rol", "SA, BX, EN", "Alta",
   "El sistema debe restringir vistas del frontend y endpoints del backend según el rol del usuario.",
   ["Un endpoint invocado sin token devuelve 401; con un rol no autorizado devuelve 403.",
    "Las rutas del frontend no autorizadas para el rol no se muestran en el menú y redirigen al panel propio."])
rf("RF-06", M_AUTH, "Consulta de sesión actual", "SA, BX, EN", "Media",
   "El sistema debe exponer los datos del usuario autenticado para reconstruir la sesión al recargar la página.",
   ["GET /api/auth/me devuelve id, nombre, correo y rol del token vigente."])

rf("RF-07", M_ADM, "CRUD de categorías de peso", "SA", "Alta",
   "El SuperAdmin debe crear, consultar, editar y eliminar categorías de peso con nombre, sexo, peso mínimo y máximo (kg).",
   ["El peso mínimo debe ser menor que el máximo.",
    "No se permiten rangos traslapados para el mismo sexo.",
    "No se puede eliminar una categoría en uso; se informa al usuario."],
   ["RN-03"])
rf("RF-08", M_ADM, "CRUD de comisiones de boxeo", "SA", "Alta",
   "El SuperAdmin debe administrar las comisiones de boxeo (nombre, siglas y estado).",
   ["Las siglas son únicas.", "No se puede eliminar una comisión asociada a entrenadores o eventos."])
rf("RF-09", M_ADM, "CRUD de estados", "SA", "Alta",
   "El SuperAdmin debe administrar el catálogo de estados de la república.",
   ["El nombre es único.", "No se puede eliminar un estado con municipios."])
rf("RF-10", M_ADM, "CRUD de municipios", "SA", "Alta",
   "El SuperAdmin debe administrar municipios asociados a un estado.",
   ["Un municipio pertenece a exactamente un estado.", "Se puede filtrar por estado."])
rf("RF-11", M_ADM, "CRUD de tipos de documento", "SA", "Alta",
   "El SuperAdmin debe administrar los tipos de documento aceptados (acta de nacimiento, licencia de entrenador, etc.).",
   ["Cada tipo tiene un código único usado por las reglas del sistema (BIRTH_CERTIFICATE, COACH_LICENSE)."])
rf("RF-12", M_ADM, "Revisión de documentos", "SA", "Alta",
   "El SuperAdmin debe consultar los documentos pendientes, visualizarlos y aprobarlos o rechazarlos con observaciones.",
   ["Al aprobar un acta, el peleador queda VERIFICADO; al rechazarla queda RECHAZADO y se muestra la observación.",
    "Al aprobar una licencia, el entrenador queda VERIFICADO.",
    "El rechazo exige una observación."],
   ["RN-04", "RN-05"])
rf("RF-13", M_ADM, "Gestión de usuarios", "SA", "Media",
   "El SuperAdmin debe listar usuarios con filtros por rol y activarlos o desactivarlos.",
   ["Un usuario desactivado no puede iniciar sesión.", "El SuperAdmin no puede desactivarse a sí mismo."])
rf("RF-14", M_ADM, "Panel de indicadores", "SA", "Baja",
   "El sistema debe mostrar al SuperAdmin totales de usuarios por rol, documentos pendientes y eventos por estado.",
   ["Los indicadores se calculan en tiempo real al abrir el panel."])

rf("RF-15", M_BX, "Perfil deportivo del boxeador", "BX", "Alta",
   "El boxeador debe completar y editar su perfil: peso actual, gimnasio, años de experiencia y récord (ganadas, perdidas, empates).",
   ["El peso debe estar entre 30 y 150 kg.", "Los valores del récord son enteros no negativos.",
    "La edad se muestra calculada a partir de la fecha de nacimiento."],
   ["RN-03"])
rf("RF-16", M_BX, "Asignación automática de categoría", "BX, EN", "Alta",
   "El sistema debe asignar la categoría de peso según el peso actual, el sexo y los rangos del catálogo.",
   ["Si el peso no cae en ningún rango, el perfil se guarda sin categoría y se notifica al usuario."],
   ["RN-03"])
rf("RF-17", M_BX, "Carga de acta de nacimiento", "BX, EN", "Alta",
   "El boxeador (o su entrenador) debe adjuntar el acta de nacimiento en PDF, JPG o PNG.",
   ["Archivos de otro tipo o mayores a 5 MB se rechazan.",
    "Al subir un acta nueva, el estado de verificación vuelve a PENDIENTE.",
    "El archivo se almacena fuera del contenedor y solo es accesible por su dueño, su entrenador y el SuperAdmin."],
   ["RN-04", "RN-15"])
rf("RF-18", M_BX, "Exploración de eventos", "BX, EN", "Alta",
   "El sistema debe listar los eventos publicados con filtros por estado, fecha y texto.",
   ["Solo se muestran eventos en estado PUBLICADO o con cartelera cerrada.",
    "Cada tarjeta muestra nombre, fecha, sede, fecha límite y número de peleas."])
rf("RF-19", M_BX, "Postulación a un evento", "BX", "Alta",
   "El boxeador debe postularse a un evento publicado con un solo clic desde la ficha del evento.",
   ["Solo se permite una postulación por boxeador y evento.",
    "No se permite postular después de la fecha límite ni a eventos no publicados.",
    "La postulación queda en estado PENDIENTE."],
   ["RN-06"])
rf("RF-20", M_BX, "Seguimiento de postulaciones", "BX", "Media",
   "El boxeador debe consultar sus postulaciones con su estado y retirar las que estén PENDIENTES.",
   ["Una postulación ACEPTADA con pelea asignada no puede retirarse."])

rf("RF-21", M_EN, "Credenciales del entrenador", "EN", "Alta",
   "El entrenador debe registrar su número de licencia, número de afiliación y comisión, y adjuntar el documento de licencia.",
   ["El número de licencia es único en el sistema.",
    "Al subir una licencia nueva, la verificación vuelve a PENDIENTE."],
   ["RN-05", "RN-15"])
rf("RF-22", M_EN, "Alta de gimnasio", "EN", "Alta",
   "El entrenador debe registrar y editar su gimnasio: nombre, dirección, municipio y teléfono.",
   ["Un entrenador administra un gimnasio.", "Los peleadores de su roster quedan asociados a ese gimnasio."])
rf("RF-23", M_EN, "Registro individual de peleador", "EN", "Alta",
   "El entrenador debe registrar peleadores de su roster, mayores o menores de edad.",
   ["Si el peleador es menor de 18 años, el nombre del tutor es obligatorio.",
    "La edad mínima es de 10 años.", "La categoría se asigna automáticamente (RF-16)."],
   ["RN-02", "RN-03"])
rf("RF-24", M_EN, "Carga masiva de peleadores", "EN", "Alta",
   "El entrenador debe registrar varios peleadores a la vez mediante un archivo CSV con formato definido.",
   ["El sistema ofrece una plantilla CSV descargable.",
    "Se procesan las filas válidas y se devuelve un reporte de filas con error indicando número de fila y motivo.",
    "Archivos mayores a 1 MB o con más de 200 filas se rechazan."],
   ["RN-02", "RN-03"])
rf("RF-25", M_EN, "Edición y baja de peleadores", "EN", "Alta",
   "El entrenador debe editar los datos de sus peleadores y darlos de baja de su roster.",
   ["No se puede dar de baja a un peleador con peleas programadas.",
    "Un entrenador no puede modificar peleadores de otro roster."])
rf("RF-26", M_EN, "Acta de nacimiento de peleador del roster", "EN", "Alta",
   "El entrenador debe adjuntar el acta de nacimiento de cada peleador de su roster.",
   ["Aplican las mismas validaciones que RF-17."], ["RN-04", "RN-15"])

rf("RF-27", M_EV, "Creación de evento", "EN", "Alta",
   "El entrenador debe crear eventos con nombre, descripción, fecha, sede, municipio, comisión sancionadora y fecha límite de postulación.",
   ["La fecha del evento es futura y posterior a la fecha límite.", "El evento se crea en estado BORRADOR."])
rf("RF-28", M_EV, "Publicación y cierre de evento", "EN", "Alta",
   "El organizador debe publicar el evento para abrir la convocatoria y cerrarlo cuando la cartelera esté completa.",
   ["Solo un entrenador VERIFICADO puede publicar.",
    "Estados: BORRADOR → PUBLICADO → CERRADO → FINALIZADO; también CANCELADO desde BORRADOR o PUBLICADO."],
   ["RN-05"])
rf("RF-29", M_EV, "Postulación de peleadores del roster", "EN", "Alta",
   "El entrenador debe postular a peleadores de su roster a cualquier evento publicado, propio o de otro organizador.",
   ["Aplican las mismas reglas de unicidad y fecha límite que RF-19."], ["RN-06"])
rf("RF-30", M_EV, "Revisión de postulaciones", "EN", "Alta",
   "El organizador debe ver las postulaciones de su evento con los datos deportivos del peleador y aceptarlas o rechazarlas.",
   ["Solo se puede aceptar a peleadores VERIFICADOS.",
    "Las postulaciones se pueden filtrar por estado y categoría."],
   ["RN-04"])
rf("RF-31", M_EV, "Sugerencias de emparejamiento", "EN", "Alta",
   "El sistema debe proponer parejas compatibles entre los peleadores aceptados aún sin pelea, ordenadas por puntaje de compatibilidad.",
   ["Solo se sugieren parejas que cumplen las reglas obligatorias RN-07 a RN-11.",
    "Cada sugerencia muestra puntaje (0-100) y diferencias de peso, edad y experiencia."],
   ["RN-07", "RN-08", "RN-09", "RN-10", "RN-11", "RN-12"])
rf("RF-32", M_EV, "Armado de pelea", "EN", "Alta",
   "El organizador debe crear una pelea eligiendo esquina roja, esquina azul y número de rounds, desde una sugerencia o manualmente.",
   ["El backend valida todas las reglas obligatorias y rechaza la pelea indicando la regla incumplida.",
    "Crear una pelea desde una sugerencia requiere un solo clic."],
   ["RN-07", "RN-08", "RN-09", "RN-10", "RN-11", "RN-13"])
rf("RF-33", M_EV, "Gestión de cartelera y resultados", "EN", "Media",
   "El organizador debe reordenar y eliminar peleas y registrar el resultado de cada una (esquina ganadora o empate).",
   ["Al registrar un resultado se actualiza el récord de ambos peleadores.",
    "Solo se registran resultados de eventos CERRADOS o FINALIZADOS."],
   ["RN-14"])
rf("RF-34", M_PUB, "Cartelera pública", "PU, BX, EN, SA", "Media",
   "Cualquier visitante debe poder consultar la cartelera de un evento publicado.",
   ["Se muestran nombre, categoría y récord de cada peleador; nunca sus documentos ni datos de contacto."])

for (id_, mod, name, roles, prio, desc, crit, rn) in RF:
    H3(f"{id_} {name}")
    rows = [
        ["Módulo", mod], ["Roles", roles], ["Prioridad", prio], ["Descripción", desc],
        ["Criterios de aceptación", [f"{i+1}. {c}" for i, c in enumerate(crit)]],
    ]
    if rn:
        rows.append(["Reglas de negocio", ", ".join(rn)])
    t = doc.add_table(rows=0, cols=2)
    t.style = "Table Grid"
    t.autofit = False
    set_cell_margins(t)
    for k, v in rows:
        cells = t.add_row().cells
        cells[0].width, cells[1].width = Cm(4), Cm(13)
        shade(cells[0], LIGHT_HEX)
        r = cells[0].paragraphs[0].add_run(k)
        r.bold = True; r.font.size = Pt(9.5); r.font.color.rgb = NAVY
        cells[0].paragraphs[0].paragraph_format.space_after = Pt(0)
        lines = v if isinstance(v, list) else [v]
        for i, line in enumerate(lines):
            par = cells[1].paragraphs[0] if i == 0 else cells[1].add_paragraph()
            par.paragraph_format.space_after = Pt(1)
            par.paragraph_format.line_spacing = 1.0
            rr = par.add_run(line)
            rr.font.size = Pt(9.5)
            if k == "Prioridad" and line == "Alta":
                rr.bold = True; rr.font.color.rgb = RED
    fix_widths(t, [4, 13])
    doc.add_paragraph().paragraph_format.space_after = Pt(0)

# ---------- 3.2 interfaces externas ----------
H2("3.2 Requerimientos de interfaces externas")
H3("3.2.1 Interfaces de usuario")
P("La interfaz usa una identidad visual consistente basada en cuatro colores:")
TABLE(
    ["Color", "Hex", "Uso"],
    [
        ["Azul marino", "#0B1F3A", "Barra de navegación, encabezados, fondos de secciones principales."],
        ["Rojo", "#C8102E", "Acciones primarias (postularse, armar pelea), esquina roja, alertas."],
        ["Negro", "#111111", "Texto principal y fondos de alto contraste."],
        ["Blanco", "#FFFFFF", "Fondos de contenido, texto sobre fondos oscuros."],
    ],
    [3.5, 2.5, 11],
    first_col_bold=True,
)
TABLE(
    ["Pantalla", "Rol", "Descripción"],
    [
        ["Inicio", "PU", "Presentación de la plataforma y próximos eventos."],
        ["Iniciar sesión / Registro", "PU", "Formularios con validación en línea; registro con selector Boxeador/Entrenador."],
        ["Panel SuperAdmin", "SA", "Indicadores y accesos a catálogos, documentos y usuarios."],
        ["Catálogos", "SA", "Pestañas por catálogo con tabla, búsqueda y formulario modal."],
        ["Revisión de documentos", "SA", "Lista de pendientes con visor del archivo y botones Aprobar/Rechazar."],
        ["Mi perfil (boxeador)", "BX", "Datos deportivos, categoría calculada, estado de verificación y carga de acta."],
        ["Eventos", "BX, EN", "Listado con filtros y ficha de evento con botón Postularme."],
        ["Mis postulaciones", "BX", "Tabla de postulaciones con estado y opción de retirar."],
        ["Mi perfil / gimnasio (entrenador)", "EN", "Credenciales, licencia y datos del gimnasio."],
        ["Mi roster", "EN", "Tabla de peleadores, alta individual, carga CSV y carga de actas."],
        ["Mis eventos", "EN", "Creación, edición, publicación y cierre de eventos."],
        ["Gestión de evento", "EN", "Pestañas: Postulaciones, Matchmaking (sugerencias + armado manual) y Cartelera."],
        ["Cartelera pública", "PU", "Peleas del evento con esquinas roja y azul."],
    ],
    [4.8, 1.8, 10.4],
    first_col_bold=True,
)
H3("3.2.2 Interfaz de programación (API REST)")
P("La API expone recursos JSON bajo el prefijo /api, usa códigos HTTP estándar y requiere el encabezado "
  "Authorization: Bearer <token> salvo en los endpoints públicos. Los errores siguen un formato único: "
  "{ status, error, message, fieldErrors, timestamp }.")
TABLE(
    ["Método y ruta", "Rol", "Descripción"],
    [
        ["POST /api/auth/register/boxer", "Público", "Registro de boxeador (RF-01)"],
        ["POST /api/auth/register/coach", "Público", "Registro de entrenador (RF-02)"],
        ["POST /api/auth/login", "Público", "Inicio de sesión, devuelve JWT (RF-03)"],
        ["GET /api/auth/me", "Autenticado", "Usuario actual (RF-06)"],
        ["GET /api/catalogs/{catalogo}", "Público", "Consulta de catálogos"],
        ["POST/PUT/DELETE /api/catalogs/{catalogo}[/{id}]", "SA", "CRUD de catálogos (RF-07 a RF-11)"],
        ["GET /api/admin/documents?status=", "SA", "Documentos por estado (RF-12)"],
        ["PATCH /api/admin/documents/{id}/review", "SA", "Aprobar o rechazar documento (RF-12)"],
        ["GET /api/admin/users · PATCH /api/admin/users/{id}/active", "SA", "Gestión de usuarios (RF-13)"],
        ["GET /api/admin/stats", "SA", "Indicadores (RF-14)"],
        ["GET/PUT /api/boxers/me", "BX", "Perfil deportivo (RF-15, RF-16)"],
        ["POST /api/documents (multipart)", "BX, EN", "Carga de acta o licencia (RF-17, RF-21, RF-26)"],
        ["GET /api/documents/{id}/file", "Dueño, EN, SA", "Descarga protegida del archivo"],
        ["GET/PUT /api/coaches/me", "EN", "Credenciales del entrenador (RF-21)"],
        ["GET/PUT /api/coaches/me/gym", "EN", "Gimnasio (RF-22)"],
        ["GET/POST /api/coaches/me/boxers", "EN", "Roster (RF-23)"],
        ["POST /api/coaches/me/boxers/bulk", "EN", "Carga masiva CSV (RF-24)"],
        ["PUT/DELETE /api/coaches/me/boxers/{id}", "EN", "Edición y baja (RF-25)"],
        ["GET /api/events · GET /api/events/{id}", "Público", "Eventos publicados (RF-18, RF-34)"],
        ["GET /api/events/mine · POST/PUT /api/events[/{id}]", "EN", "Eventos propios (RF-27)"],
        ["PATCH /api/events/{id}/status", "EN", "Publicar, cerrar, finalizar o cancelar (RF-28)"],
        ["POST /api/events/{id}/applications", "BX, EN", "Postulación (RF-19, RF-29)"],
        ["GET /api/applications/mine · DELETE /api/applications/{id}", "BX, EN", "Seguimiento y retiro (RF-20)"],
        ["GET /api/events/{id}/applications · PATCH /api/applications/{id}", "EN", "Revisión (RF-30)"],
        ["GET /api/events/{id}/match-suggestions", "EN", "Sugerencias (RF-31)"],
        ["GET/POST /api/events/{id}/bouts", "Público / EN", "Cartelera y armado de peleas (RF-32, RF-34)"],
        ["PATCH /api/bouts/{id}/order · PATCH /api/bouts/{id}/result · DELETE /api/bouts/{id}", "EN", "Orden, resultados y baja (RF-33)"],
    ],
    [7.4, 2.6, 7.0],
    font_size=9,
)
H3("3.2.3 Interfaz de almacenamiento de archivos")
for t in [
    "Formatos admitidos: application/pdf, image/jpeg e image/png; tamaño máximo 5 MB.",
    "El backend valida tipo y tamaño, genera un nombre interno aleatorio (UUID) y guarda el archivo en /app/uploads, directorio montado como volumen desde el disco del EC2.",
    "MySQL guarda solo los metadatos: tipo de documento, nombre original, nombre interno, tipo MIME, tamaño, estado, observaciones y fechas.",
    "Los archivos nunca se sirven de forma estática; se descargan por un endpoint que verifica permisos.",
]:
    BUL(t)
H3("3.2.4 Interfaces de hardware y comunicaciones")
for t in [
    "Comunicación cliente-servidor exclusivamente por HTTPS (TLS 1.2 o superior) en el puerto 443; el puerto 80 solo redirige a HTTPS y atiende la validación de Certbot.",
    "Comunicación entre contenedores por redes bridge internas de Docker, resolviendo servicios por nombre.",
    "No se requiere hardware especial; el sistema es usable desde teléfono, tableta o computadora.",
]:
    BUL(t)

# ---------- 3.3 RNF ----------
H2("3.3 Requerimientos no funcionales")
RNF = [
    ("Seguridad", [
        ("RNF-SEG-01", "Autenticación sin estado con JWT firmado con HMAC-SHA (HS256 o superior; HS512 con la clave configurada) y clave secreta de al menos 256 bits, leída de variables de entorno."),
        ("RNF-SEG-02", "Autorización RBAC en el backend con @PreAuthorize por rol (SUPERADMIN, BOXER, COACH) y en el frontend con rutas protegidas por rol."),
        ("RNF-SEG-03", "Contraseñas cifradas con BCrypt (factor 10 o superior); nunca se devuelven en respuestas ni se registran en bitácoras."),
        ("RNF-SEG-04", "Validación de datos de entrada en el frontend (React Hook Form + Zod) y en el backend (Jakarta Validation en todos los DTO). El backend es la autoridad final."),
        ("RNF-SEG-05", "Verificación de propiedad de recursos: un entrenador solo opera sobre su roster y sus eventos; un boxeador solo sobre su perfil y postulaciones."),
        ("RNF-SEG-06", "Protección contra inyección SQL mediante consultas parametrizadas de JPA; protección XSS por el escape por defecto de React."),
        ("RNF-SEG-07", "Secretos (credenciales de BD, clave JWT) fuera del repositorio: archivo .env local y Jenkins Credentials en el servidor."),
        ("RNF-SEG-08", "Encabezados de seguridad en Nginx: HSTS, X-Content-Type-Options, X-Frame-Options y Referrer-Policy."),
    ]),
    ("Usabilidad (UI/UX)", [
        ("RNF-USA-01", "Diseño responsivo usable desde 360 px de ancho."),
        ("RNF-USA-02", "Postularse a un evento requiere como máximo 2 clics desde la ficha del evento; armar una pelea desde una sugerencia, 1 clic."),
        ("RNF-USA-03", "Mensajes de error claros en español junto al campo que los origina."),
        ("RNF-USA-04", "Contraste de color conforme a WCAG 2.1 AA, navegación con teclado y etiquetas en todos los campos."),
        ("RNF-USA-05", "Identidad visual consistente con la paleta rojo, azul marino, negro y blanco."),
    ]),
    ("Rendimiento", [
        ("RNF-REN-01", "El 95 % de las peticiones a la API responde en menos de 500 ms con 50 usuarios concurrentes."),
        ("RNF-REN-02", "La carga inicial de la aplicación web es menor a 3 s en una conexión 4G."),
        ("RNF-REN-03", "Los listados se paginan cuando superan 20 elementos."),
    ]),
    ("Disponibilidad y confiabilidad", [
        ("RNF-DIS-01", "Disponibilidad objetivo de 99 % mensual en el ambiente prod."),
        ("RNF-DIS-02", "Los contenedores se configuran con restart: unless-stopped y health checks."),
        ("RNF-DIS-03", "Los datos de MySQL y los archivos subidos persisten en volúmenes y sobreviven a reconstrucciones de contenedores."),
        ("RNF-DIS-04", "Respaldo diario de la base de datos de prod con mysqldump."),
    ]),
    ("Mantenibilidad", [
        ("RNF-MAN-01", "Arquitectura en capas en el backend: controlador, servicio, repositorio, entidad y DTO."),
        ("RNF-MAN-02", "Pruebas automatizadas de las reglas de negocio críticas (edad, matchmaking) ejecutadas en cada pipeline."),
    ]),
    ("Despliegue y DevOps (IaC)", [
        ("RNF-DEV-01", "Contenerización completa: Dockerfile para backend y frontend, docker-compose.yml y .env.example versionados."),
        ("RNF-DEV-02", "Flujo de ramas: main (base, no se modifica tras el commit inicial) → develop → PR a test → PR a prod."),
        ("RNF-DEV-03", "Jenkinsfile en el repositorio con etapas de checkout, pruebas, build de imágenes, despliegue y verificación de salud."),
        ("RNF-DEV-04", "Webhooks del repositorio que disparan el pipeline al integrar en test o prod; cada rama despliega solo su ambiente."),
        ("RNF-DEV-05", "Secretos de cada ambiente gestionados con Jenkins Credentials (archivo secreto por ambiente)."),
        ("RNF-DEV-06", "Security Group del EC2 con solo 80, 443, 8080 y 3306 abiertos."),
        ("RNF-DEV-07", "Contenedores de aplicación sin puertos publicados en el host (solo expose); el único punto de entrada web es el Nginx de borde."),
        ("RNF-DEV-08", "Proxy inverso Nginx con dominios DuckDNS por ambiente y certificados SSL de Certbot con renovación automática; redirección HTTP → HTTPS."),
    ]),
    ("PWA (opcional, fase posterior)", [
        ("RNF-PWA-01", "La aplicación podrá instalarse en móviles y escritorio mediante manifest y service worker (vite-plugin-pwa)."),
        ("RNF-PWA-02", "La aplicación detectará la pérdida de conexión y mostrará un indicador visual fijo de modo offline."),
    ]),
]
for cat, items in RNF:
    H3(cat)
    TABLE(["ID", "Requerimiento"], [[i, d] for i, d in items], [3.2, 13.8], first_col_bold=True)

# =====================================================================
# 4. REGLAS DE NEGOCIO
# =====================================================================
H1("4. Reglas de negocio")
P("Las reglas marcadas como obligatorias bloquean la operación; las demás solo ajustan el puntaje o generan avisos.")
RN = [
    ("RN-01", "Mayoría de edad para registro independiente", "La edad se calcula con la fecha de nacimiento contra la fecha del servidor. Solo se permite el registro independiente con 18 años cumplidos.", "Obligatoria"),
    ("RN-02", "Menores bajo tutela", "Los peleadores de 10 a 17 años solo pueden ser registrados por un entrenador y requieren nombre del tutor.", "Obligatoria"),
    ("RN-03", "Categoría de peso", "La categoría es aquella del mismo sexo cuyo rango cumple peso mínimo < peso actual ≤ peso máximo.", "Obligatoria"),
    ("RN-04", "Elegibilidad documental", "Un peleador solo puede ser aceptado en un evento si su acta de nacimiento está APROBADA (estado VERIFICADO).", "Obligatoria"),
    ("RN-05", "Entrenador verificado", "Un entrenador solo puede publicar eventos si su licencia está APROBADA.", "Obligatoria"),
    ("RN-06", "Postulación válida", "Una postulación por peleador y evento; solo en eventos PUBLICADOS y antes de la fecha límite.", "Obligatoria"),
    ("RN-07", "Misma categoría y sexo", "Ambos peleadores deben ser del mismo sexo y de la misma categoría de peso.", "Obligatoria"),
    ("RN-08", "Diferencia de peso", "La diferencia de peso actual no puede superar 3.0 kg.", "Obligatoria"),
    ("RN-09", "Edad compatible", "No se empareja un menor con un adulto. Entre menores, la diferencia de edad máxima es de 2 años. Entre adultos, una diferencia mayor a 10 años genera aviso.", "Obligatoria / aviso"),
    ("RN-10", "Experiencia compatible", "La diferencia en peleas disputadas no puede superar 10. Una diferencia mayor a 3 años de experiencia genera aviso.", "Obligatoria / aviso"),
    ("RN-11", "Una pelea por evento", "Un peleador solo puede aparecer en una pelea por evento; ambos deben estar ACEPTADOS y ser distintos.", "Obligatoria"),
    ("RN-12", "Puntaje de compatibilidad", "Puntaje 0-100 = 40 × (1 − Δpeso/3) + 35 × (1 − Δpeleas/10) + 25 × (1 − Δedad/10, mínimo 0). Las sugerencias se ordenan de mayor a menor.", "Cálculo"),
    ("RN-13", "Rounds", "Una pelea tiene entre 1 y 5 rounds; por defecto 3.", "Obligatoria"),
    ("RN-14", "Actualización de récord", "Al registrar un resultado se suma una victoria al ganador y una derrota al perdedor, o un empate a ambos. Corregir un resultado revierte el anterior.", "Obligatoria"),
    ("RN-15", "Archivos válidos", "Solo PDF, JPG o PNG de hasta 5 MB.", "Obligatoria"),
    ("RN-16", "Política de contraseñas", "Mínimo 8 caracteres, con al menos una mayúscula, una minúscula y un número.", "Obligatoria"),
]
TABLE(["ID", "Regla", "Descripción", "Tipo"], [list(r) for r in RN], [1.6, 3.6, 9.2, 2.6], font_size=9, first_col_bold=True)

# =====================================================================
# 5. MATRIZ DE TRAZABILIDAD
# =====================================================================
H1("5. Matriz de trazabilidad")
P("Relación de cada requerimiento funcional con los roles que lo ejecutan (●), el módulo y las reglas de negocio aplicables.")
rows = []
for (id_, mod, name, roles, prio, desc, crit, rn) in RF:
    rs = [x.strip() for x in roles.split(",")]
    rows.append([id_, name, mod,
                 "●" if "SA" in rs else "", "●" if "BX" in rs else "",
                 "●" if "EN" in rs else "", "●" if "PU" in rs else "",
                 ", ".join(rn) if rn else "—"])
t = TABLE(["ID", "Requerimiento", "Módulo", "SA", "BX", "EN", "PU", "Reglas"], rows,
          [1.5, 5.0, 3.0, 0.9, 0.9, 0.9, 0.9, 3.9], font_size=8.5, first_col_bold=True)
for row in t.rows[1:]:
    for i in (3, 4, 5, 6):
        row.cells[i].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for r in row.cells[i].paragraphs[0].runs:
            r.font.color.rgb = RED
P("Requerimientos no funcionales por rol", bold_prefix=None).runs[0].bold = True
TABLE(
    ["Grupo de RNF", "Roles afectados"],
    [
        ["Seguridad (RNF-SEG)", "Todos"],
        ["Usabilidad (RNF-USA)", "Todos"],
        ["Rendimiento y disponibilidad (RNF-REN, RNF-DIS)", "Todos"],
        ["DevOps (RNF-DEV)", "Equipo de desarrollo y operación"],
        ["PWA (RNF-PWA, opcional)", "Boxeador, Entrenador, Visitante"],
    ],
    [9, 8],
)

# ---------- encabezado y pie ----------
for s in doc.sections:
    s.different_first_page_header_footer = True
    hp = s.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = hp.add_run("RingMatch · SRS-RM-001 v1.0")
    r.font.size = Pt(8.5); r.font.color.rgb = NAVY
    bottom_border(hp, NAVY_HEX, 4)
    fp = s.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run("Página ")
    r.font.size = Pt(8.5)
    run = fp.add_run()
    run.font.size = Pt(8.5)
    for tag, val in (("begin", None), ("instr", "PAGE"), ("end", None)):
        if tag == "instr":
            e = OxmlElement("w:instrText"); e.set(qn("xml:space"), "preserve"); e.text = val
        else:
            e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), tag)
        run._r.append(e)

# Que Word actualice el índice al abrir
settings = doc.settings.element
upd = OxmlElement("w:updateFields"); upd.set(qn("w:val"), "true")
settings.append(upd)

doc.save(OUT)
print("OK", OUT, len(RF), "RF")
