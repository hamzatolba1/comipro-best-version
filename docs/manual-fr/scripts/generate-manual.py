from __future__ import annotations

import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content" / "manuel-comipro-fr.md"
OUTPUT = ROOT / "output" / "MANUEL_COMPLET_COMIPRO_FR.pdf"
GREEN = colors.HexColor("#168448")
INK = colors.HexColor("#171A20")
MUTED = colors.HexColor("#596575")
PALE = colors.HexColor("#F1F5F3")
LINE = colors.HexColor("#D8E0DC")
FONT_DIR = Path("C:/Windows/Fonts")

pdfmetrics.registerFont(TTFont("Arial", str(FONT_DIR / "arial.ttf")))
pdfmetrics.registerFont(TTFont("Arial-Bold", str(FONT_DIR / "arialbd.ttf")))
pdfmetrics.registerFont(TTFont("Arial-Italic", str(FONT_DIR / "ariali.ttf")))
pdfmetrics.registerFontFamily("Arial", normal="Arial", bold="Arial-Bold", italic="Arial-Italic", boldItalic="Arial-Bold")

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="BodyFR", fontName="Arial", fontSize=9.1, leading=13.3, textColor=INK, spaceAfter=5.5, allowWidows=0, allowOrphans=0))
styles.add(ParagraphStyle(name="SmallFR", fontName="Arial", fontSize=7.5, leading=10, textColor=MUTED, spaceAfter=4))
styles.add(ParagraphStyle(name="TitleFR", fontName="Arial-Bold", fontSize=26, leading=32, textColor=INK, alignment=TA_CENTER, spaceAfter=14))
styles.add(ParagraphStyle(name="SubtitleFR", fontName="Arial", fontSize=12, leading=17, textColor=MUTED, alignment=TA_CENTER))
styles.add(ParagraphStyle(name="H1FR", fontName="Arial-Bold", fontSize=17, leading=21, textColor=GREEN, spaceBefore=4, spaceAfter=12, keepWithNext=True))
styles.add(ParagraphStyle(name="H2FR", fontName="Arial-Bold", fontSize=12.6, leading=16, textColor=INK, spaceBefore=10, spaceAfter=5, keepWithNext=True))
styles.add(ParagraphStyle(name="H3FR", fontName="Arial-Bold", fontSize=10.3, leading=13, textColor=GREEN, spaceBefore=7, spaceAfter=3, keepWithNext=True))
styles.add(ParagraphStyle(name="QuoteFR", fontName="Arial", fontSize=9, leading=13.5, textColor=INK, backColor=PALE, borderColor=GREEN, borderWidth=0.7, borderPadding=8, leftIndent=5, rightIndent=5, spaceBefore=4, spaceAfter=9))
styles.add(ParagraphStyle(name="CaptionFR", fontName="Arial-Italic", fontSize=8, leading=11, textColor=MUTED, alignment=TA_CENTER, spaceBefore=3, spaceAfter=8))
styles.add(ParagraphStyle(name="ListBodyFR", fontName="Arial", fontSize=9.1, leading=13.3, textColor=INK, leftIndent=14, firstLineIndent=-12, spaceAfter=3.5, allowWidows=0, allowOrphans=0))
styles.add(ParagraphStyle(name="TOCHeadingFR", fontName="Arial-Bold", fontSize=20, leading=25, textColor=INK, spaceAfter=14))
styles.add(ParagraphStyle(name="TOC0FR", fontName="Arial-Bold", fontSize=9.5, leading=14, textColor=INK, leftIndent=0, firstLineIndent=0, spaceBefore=3))
styles.add(ParagraphStyle(name="TOC1FR", fontName="Arial", fontSize=8.5, leading=12, textColor=MUTED, leftIndent=12, firstLineIndent=0))
styles.add(ParagraphStyle(name="TableHeadFR", fontName="Arial-Bold", fontSize=7.2, leading=9, textColor=colors.white))
styles.add(ParagraphStyle(name="TableCellFR", fontName="Arial", fontSize=7.1, leading=9.3, textColor=INK))
styles.add(ParagraphStyle(name="DiagramTitleFR", fontName="Arial-Bold", fontSize=9.2, leading=11, textColor=INK))
styles.add(ParagraphStyle(name="DiagramCellFR", fontName="Arial", fontSize=7.5, leading=10, textColor=INK, alignment=TA_CENTER))


class NumberedCanvas:
    """Canvas proxy that writes reliable page x/y footers after pagination."""

    def __new__(cls, *args, **kwargs):
        from reportlab.pdfgen.canvas import Canvas

        class _Canvas(Canvas):
            def __init__(self, *a, **k):
                super().__init__(*a, **k)
                self._states = []

            def showPage(self):
                self._states.append(dict(self.__dict__))
                self._startPage()

            def save(self):
                total = len(self._states)
                for state in self._states:
                    self.__dict__.update(state)
                    self.setFont("Arial", 7)
                    self.setFillColor(MUTED)
                    self.drawRightString(A4[0] - 20 * mm, 11 * mm, f"Page {self._pageNumber} / {total}")
                    super().showPage()
                super().save()

        return _Canvas(*args, **kwargs)


class ManualDocTemplate(BaseDocTemplate):
    def afterFlowable(self, flowable):
        level = getattr(flowable, "manual_level", None)
        title = getattr(flowable, "manual_title", None)
        if level is not None and title:
            key = f"manual-{level}-{self.page}-{abs(hash(title))}"
            self.canv.bookmarkPage(key)
            self.notify("TOCEntry", (level, title, self.page, key))


class Diagram(Flowable):
    content = {
        "site-map": ("CARTE DU SITE", ["PUBLIC\nAccueil · À propos · Services · Solutions · Pays · FAQ · Contact", "SERVICES\nCatalogue → fiche → demande de commande", "CARRIÈRES\n/recrutement → candidature professionnelle", "MEMBRES\n/recruitment → adhésion → examen Super Admin", "ESPACES PRIVÉS\nClient · Membre actif · Administration", "SUIVI\nCommandes · Messages · Notifications · Support"]),
        "roles": ("RÔLES ET CONTRÔLES", ["VISITEUR\nPages publiques; aucun accès privé", "CLIENT\nCompte Auth standard; commandes et espace personnel", "ADHÉSION\nPending → fonctions membre bloquées", "MEMBRE ACTIF\nParrainage et espace membres", "RESPONSABLE RECRUTEMENT\nPérimètre de recrutement selon grants", "ADMIN / SUPER ADMIN\nPermissions explicites / contrôle global prévu"]),
        "customer-journey": ("PARCOURS CLIENT", ["1 · Découvrir\nConsulter les services sans compte", "2 · Choisir\nLire la fiche et confirmer la disponibilité", "3 · Décrire\nPays, ville, besoin et modalité affichée", "4 · Se connecter\nCréer un compte si nécessaire", "5 · Envoyer\nCommande enregistrée si la validation réussit", "6 · Suivre\nRéférence et tableau de bord"]),
        "recruitment": ("CANDIDATURE PROFESSIONNELLE", ["Formulaire public /recrutement", "Coordonnées + domaine + consentement", "Soumission distincte de l’adhésion", "Examen par le personnel autorisé", "Suivi selon état affiché"]),
        "membership": ("ADHÉSION MEMBRE", ["/recruitment · Demander une adhésion", "Créer/associer un compte et envoyer les renseignements", "Demande en attente · pas encore d’outils membre", "Super Admin vérifie e-mail et numéro unique", "Décision enregistrée", "Active → espace membre; autres états → accès limité"]),
        "referral": ("PARRAINAGE ET PROSPECT", ["Membre actif ouvre son espace", "Copie / partage son lien /r/<slug>", "Prospect ouvre le lien et remplit le formulaire", "Serveur valide consentement et rattachement", "Prospect enregistré sous le parrain", "Suivi par statut dans l’espace autorisé"]),
        "order": ("TRAITEMENT D’UNE COMMANDE", ["Demande envoyée · submitted", "Examen · informations ou devis", "Acceptation du devis / vérification paiement", "Planification puis exécution", "Examen client / éventuelle révision", "Terminé, annulé ou remboursé selon transition permise"]),
        "email": ("CYCLE D’UN E-MAIL", ["Événement métier", "Message inscrit en file d’attente", "Tentative via fournisseur configuré", "Accepté ou échec enregistré", "Webhook éventuel reçu", "Livraison confirmée seulement si l’événement le prouve"]),
    }

    def __init__(self, kind: str, width: float):
        super().__init__()
        self.kind = kind
        self.width = width
        self.height = 218 if kind in ("site-map", "roles", "customer-journey", "membership", "referral", "order", "email") else 188

    def wrap(self, availWidth, availHeight):
        self.width = min(self.width, availWidth)
        return self.width, self.height

    def draw(self):
        title, nodes = self.content[self.kind]
        c = self.canv
        c.setFillColor(INK)
        c.setFont("Arial-Bold", 9)
        c.drawString(0, self.height - 10, title)
        top = self.height - 24
        gap = 5
        box_h = (top - 8 - gap * (len(nodes) - 1)) / len(nodes)
        for idx, label in enumerate(nodes):
            y = top - box_h - idx * (box_h + gap)
            c.setFillColor(PALE if idx % 2 == 0 else colors.white)
            c.setStrokeColor(LINE)
            c.roundRect(0, y, self.width, box_h, 4, fill=1, stroke=1)
            c.setFillColor(GREEN)
            c.circle(11, y + box_h / 2, 7, fill=1, stroke=0)
            c.setFillColor(colors.white)
            c.setFont("Arial-Bold", 6.5)
            c.drawCentredString(11, y + box_h / 2 - 2.2, str(idx + 1))
            text = label.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br/>")
            p = Paragraph(text, styles["DiagramCellFR"])
            _, ph = p.wrap(self.width - 32, box_h - 2)
            p.drawOn(c, 24, y + (box_h - ph) / 2)
            if idx < len(nodes) - 1:
                c.setStrokeColor(GREEN)
                c.setLineWidth(1)
                c.line(self.width / 2, y - 1, self.width / 2, y - gap + 1)
                c.line(self.width / 2, y - gap + 1, self.width / 2 - 2.5, y - gap + 4)
                c.line(self.width / 2, y - gap + 1, self.width / 2 + 2.5, y - gap + 4)


MARKERS = {
    "production-accueil.png": [(0.50, 0.27), (0.50, 0.73)],
    "production-services.png": [(0.25, 0.25), (0.50, 0.72)],
    "production-recrutement.png": [(0.31, 0.27), (0.70, 0.24)],
    "production-membres.png": [(0.27, 0.26), (0.19, 0.72)],
    "production-adhesion.png": [(0.50, 0.22), (0.50, 0.73)],
    "production-candidature.png": [(0.30, 0.25), (0.70, 0.90)],
    "production-admin-login.png": [(0.68, 0.50)],
    "production-connexion.png": [(0.25, 0.48), (0.25, 0.67)],
    "production-contact.png": [(0.28, 0.58)],
}


class AnnotatedScreenshot(Flowable):
    def __init__(self, path: Path, max_width: float, max_height: float):
        super().__init__()
        from PIL import Image as PILImage

        self.path = path
        with PILImage.open(path) as im:
            iw, ih = im.size
        self.original_width, self.original_height = iw, ih
        self.max_width, self.max_height = max_width, max_height
        scale = min(max_width / iw, max_height / ih)
        self.width, self.height = iw * scale, ih * scale

    def wrap(self, availWidth, availHeight):
        scale = min(self.max_width / self.original_width, self.max_height / self.original_height, availWidth / self.original_width)
        self.width = self.original_width * scale
        self.height = self.original_height * scale
        return self.width, self.height

    def draw(self):
        c = self.canv
        c.drawImage(str(self.path), 0, 0, width=self.width, height=self.height, preserveAspectRatio=True, mask="auto")
        markers = MARKERS.get(self.path.name, [])
        for index, (x, y_top) in enumerate(markers, 1):
            x_pt = self.width * x
            y_pt = self.height * (1 - y_top)
            c.setStrokeColor(GREEN)
            c.setFillColor(GREEN)
            c.setLineWidth(1.5)
            start_x, start_y = x_pt + 27, y_pt + 27
            tip_x, tip_y = x_pt + 7, y_pt + 7
            c.line(start_x, start_y, tip_x, tip_y)
            c.line(tip_x, tip_y, tip_x + 5, tip_y + 1)
            c.line(tip_x, tip_y, tip_x + 1, tip_y + 5)
            c.setFillColor(GREEN)
            c.setStrokeColor(colors.white)
            c.setLineWidth(1.4)
            c.circle(x_pt, y_pt, 9, fill=1, stroke=1)
            c.setFillColor(colors.white)
            c.setFont("Arial-Bold", 8)
            c.drawCentredString(x_pt, y_pt - 2.8, str(index))


def escape_markup(text: str) -> str:
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"`([^`]+)`", r"<font name='Courier'>\1</font>", text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"<link href='\2' color='#168448'>\1</link>", text)
    return text


def parse_table(lines: list[str], width: float) -> Table:
    rows = []
    for line in lines:
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if cells and all(re.fullmatch(r":?-{2,}:?", cell.replace(" ", "")) for cell in cells):
            continue
        rows.append(cells)
    if not rows:
        return Table([[]])
    ncols = max(map(len, rows))
    rows = [row + [""] * (ncols - len(row)) for row in rows]
    data = []
    for r, row in enumerate(rows):
        style = "TableHeadFR" if r == 0 else "TableCellFR"
        data.append([Paragraph(escape_markup(cell), styles[style]) for cell in row])
    proportions = [1.25] + [1] * (ncols - 1)
    if ncols > 6:
        proportions = [1.5] + [1] * (ncols - 1)
    widths = [width * p / sum(proportions) for p in proportions]
    table = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT", splitByRow=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INK),
        ("BACKGROUND", (0, 1), (-1, -1), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
    ]))
    return table


def parse_markdown(text: str, usable_width: float) -> list:
    lines = text.splitlines()
    story = []
    idx = 0
    first_h1 = True
    list_items: list[tuple[str, bool]] = []

    def flush_list():
        nonlocal list_items
        if list_items:
            number = 0
            for value, numbered_item in list_items:
                if numbered_item:
                    number += 1
                    marker = f"{number}."
                else:
                    marker = "<font color='#168448'>•</font>"
                story.append(Paragraph(f"{marker} {escape_markup(value)}", styles["ListBodyFR"]))
            list_items = []

    while idx < len(lines):
        line = lines[idx].strip()
        if not line:
            flush_list()
            idx += 1
            continue
        if line.startswith("{{diagram:") and line.endswith("}}"):
            flush_list()
            kind = line[len("{{diagram:"):-2]
            story.append(Diagram(kind, usable_width))
            story.append(Spacer(1, 5))
            idx += 1
            continue
        image_match = re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", line)
        if image_match:
            flush_list()
            alt, rel = image_match.groups()
            path = (ROOT / rel).resolve()
            if path.exists():
                image = AnnotatedScreenshot(path, usable_width - 18, 322)
                story.append(image)
                story.append(Paragraph(escape_markup(alt), styles["CaptionFR"]))
            else:
                story.append(Paragraph(f"Capture non disponible: {escape_markup(alt)}", styles["SmallFR"]))
            idx += 1
            continue
        if line.startswith("|"):
            flush_list()
            table_lines = []
            while idx < len(lines) and lines[idx].strip().startswith("|"):
                table_lines.append(lines[idx].strip())
                idx += 1
            story.append(parse_table(table_lines, usable_width))
            story.append(Spacer(1, 7))
            continue
        if line.startswith("# "):
            flush_list()
            title = line[2:].strip()
            if first_h1:
                first_h1 = False
                idx += 1
                continue
            if title.startswith("PARTIE "):
                story.append(PageBreak())
            heading = Paragraph(escape_markup(title), styles["H1FR"])
            heading.manual_level = 0
            heading.manual_title = title
            story.append(heading)
            idx += 1
            continue
        if line.startswith("## ") or line.startswith("### "):
            flush_list()
            level = 1 if line.startswith("## ") else 2
            title = line[3:] if level == 1 else line[4:]
            heading = Paragraph(escape_markup(title), styles["H2FR"] if level == 1 else styles["H3FR"])
            heading.manual_level = level
            heading.manual_title = title
            story.append(heading)
            idx += 1
            continue
        if line.startswith("> "):
            flush_list()
            quote_lines = []
            while idx < len(lines) and lines[idx].strip().startswith("> "):
                quote_lines.append(lines[idx].strip()[2:])
                idx += 1
            story.append(Paragraph(escape_markup(" ".join(quote_lines)), styles["QuoteFR"]))
            continue
        bullet = re.match(r"^[-*]\s+(.*)$", line)
        numbered = re.match(r"^\d+\.\s+(.*)$", line)
        if bullet or numbered:
            kind = bool(numbered)
            if list_items and list_items[-1][1] != kind:
                flush_list()
            list_items.append(((bullet or numbered).group(1), kind))
            idx += 1
            continue
        flush_list()
        paragraph = [line]
        idx += 1
        while idx < len(lines):
            next_line = lines[idx].strip()
            if not next_line or next_line.startswith(("#", "> ", "|", "{{diagram:")) or re.match(r"^[-*]\s+|^\d+\.\s+", next_line) or re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", next_line):
                break
            paragraph.append(next_line)
            idx += 1
        story.append(Paragraph(escape_markup(" ".join(paragraph)), styles["BodyFR"]))
    flush_list()
    return story


def draw_page(canvas, doc):
    if doc.page == 1:
        return
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(20 * mm, A4[1] - 15 * mm, A4[0] - 20 * mm, A4[1] - 15 * mm)
    canvas.setFont("Arial-Bold", 7)
    canvas.setFillColor(GREEN)
    canvas.drawString(20 * mm, A4[1] - 11.5 * mm, "COMIPRO")
    canvas.setFont("Arial", 7)
    canvas.setFillColor(MUTED)
    canvas.drawString(38 * mm, A4[1] - 11.5 * mm, "Guide d’utilisation - Version auditée le 29 octobre 2026")
    canvas.line(20 * mm, 16 * mm, A4[0] - 20 * mm, 16 * mm)
    canvas.restoreState()


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    text = SOURCE.read_text(encoding="utf-8")
    available_width = A4[0] - 40 * mm
    doc = ManualDocTemplate(
        str(OUTPUT), pagesize=A4,
        leftMargin=20 * mm, rightMargin=20 * mm,
        topMargin=22 * mm, bottomMargin=23 * mm,
        title="Manuel complet du site COMIPRO",
        author="COMIPRO - documentation utilisateur",
        subject="Guide opérationnel en français des pages publiques, clients, membres et administrations COMIPRO",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id="manual", frames=[frame], onPage=draw_page)])

    story = []
    logo = Path(__file__).resolve().parents[3] / "public" / "brand" / "comipro-official.png"
    if logo.exists():
        image = Image(str(logo), width=70 * mm, height=58 * mm, kind="proportional", hAlign="CENTER")
        story.extend([Spacer(1, 25 * mm), image, Spacer(1, 18 * mm)])
    else:
        story.extend([Spacer(1, 45 * mm), Paragraph("COMIPRO", styles["TitleFR"]), Spacer(1, 22 * mm)])
    story.append(Paragraph("Manuel complet du site COMIPRO", styles["TitleFR"]))
    story.append(Paragraph("Guide illustré, pas à pas, pour les visiteurs, clients, membres et équipes", styles["SubtitleFR"]))
    story.append(Spacer(1, 16 * mm))
    story.append(Paragraph("Services · Commandes · Adhésions · Parrainage · Recrutement · Administration", styles["CaptionFR"]))
    story.append(Spacer(1, 50 * mm))
    story.append(Paragraph("Édition française · 29 octobre 2026", styles["SubtitleFR"]))
    story.append(Spacer(1, 7 * mm))
    story.append(Paragraph("Établi à partir du code du projet et d’une inspection publique en lecture seule. Les écrans privés et opérations réelles ne sont pas certifiés par ce guide.", styles["SmallFR"]))
    story.append(PageBreak())

    story.append(Paragraph("Sommaire", styles["TOCHeadingFR"]))
    toc = TableOfContents()
    toc.levelStyles = [styles["TOC0FR"], styles["TOC1FR"], styles["TOC1FR"]]
    toc.dotsMinLevel = 0
    story.append(toc)
    story.append(PageBreak())

    body = parse_markdown(text, available_width)
    story.extend(body)
    doc.multiBuild(story, canvasmaker=NumberedCanvas)
    image_refs = re.findall(r"!\[[^\]]*\]\((screenshots/public/production-[^)]+\.png)\)", text)
    print(f"PDF créé: {OUTPUT}")
    print(f"Pages: {doc.page}")
    print(f"Captures intégrées: {len(set(image_refs))} uniques, {len(image_refs)} placements")


if __name__ == "__main__":
    main()
