"""Rebuild the static, fillable two-shift kit with reportlab 4.4.10."""
from pathlib import Path
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase.pdfmetrics import stringWidth

assets = Path(__file__).resolve().parents[1] / "public/assets"
out = assets / "cyentific-two-shift-kit.pdf"
c = Canvas(str(out), pagesize=A4, invariant=True, pageCompression=1)
c.setTitle("The two-shift kit | Cyentific")
c.setAuthor("Cyentific")
c.setSubject("A fictional exercise, an answer key and a reusable rule-change card")
width, height = A4
margin = 40
right = width - margin
span = right - margin
ink = "#142139"
grey = "#41536B"
teal = "#17644F"
mint = "#B4EFD6"
fog = "#F1F5F8"
line = "#C9D6E0"
blue = "#364DA8"


def text(x, y, value, size=11, color=ink, bold=False, limit=None):
    font = "Helvetica-Bold" if bold else "Helvetica"
    assert stringWidth(value, font, size) <= (limit or right - x) + .5, value
    c.setFont(font, size)
    c.setFillColor(HexColor(color))
    c.drawString(x, height - y, value)


def rule(y):
    c.setStrokeColor(HexColor(line))
    c.setLineWidth(.6)
    c.line(margin, height - y, right, height - y)


def box(x, y, w, h, color=fog):
    c.setFillColor(HexColor(color))
    c.roundRect(x, height - y - h, w, h, 7, stroke=0, fill=1)


def field(key, label, x, y, w, h=31, chars=32):
    c.acroForm.textfield(
        name=key, tooltip=label, x=x, y=height - y - h, width=w, height=h,
        fontName="Helvetica", fontSize=10, textColor=HexColor(ink),
        borderColor=HexColor("#8B9FB5"), fillColor=white, borderWidth=.7,
        fieldFlags="multiline" if h >= 40 else "", maxlen=chars,
    )


def header(index, tag, title, sub):
    c.bookmarkPage(str(index))
    c.addOutlineEntry(title, str(index))
    c.drawImage(str(assets / "logo-display.png"), margin, height-61, width=95, height=33,
                mask="auto", preserveAspectRatio=True)
    text(341, 50, "TWO-SHIFT KIT     /     " + tag, 9, teal, True)
    rule(76)
    text(margin, 122, title, 27, ink, True)
    text(margin, 146, sub, 11.2, grey)
    rule(792)
    text(margin, 812, "CYENTIFIC     /     SOC PLAYBOOKS", 8.5, grey, True)
    text(260, 812, "cyentific.eu", 9, blue, True)
    c.linkURL("https://cyentific.eu/", (258, height-816, 324, height-801), relative=0)
    text(510, 812, f"0{index}  /  03", 9, grey, True)


def step(n, y, heading):
    box(margin, y-15, 24, 21, mint)
    text(46, y, f"0{n}", 10, teal, True)
    text(74, y, heading, 14, ink, True)


header(1, "ANALYST COPY", "Would both shifts make the same call?",
       "Give each reviewer a separate copy of this page. Work alone for five minutes.")
box(margin, 171, span, 103, ink)
text(57, 196, "17:55     /     FIVE MINUTES TO HANDOVER", 10, mint, True)
text(57, 220, "A supplier asks to change the bank details on an invoice.", 14, "#FFFFFF", True)
text(57, 242, "Finance is offline. The request is unverified. Both fictional clients require a hold.", 11, "#E1EBF6")
text(57, 258, "Use only the two rules below. Do not change a payment or contact a real person.", 11, "#E1EBF6")
step(1, 310, "Read each client rule")
for y, name, desc, more in [
    (330, "A   /   Alder", "Log an internal case. The SOC shift lead must acknowledge the hold",
     "within ten minutes of the alert. Save the internal case reference."),
    (399, "B   /   Birch", "Open the client escalation channel. The client duty officer must",
     "acknowledge within three minutes. Save the acknowledgement time."),
]:
    box(margin, y, span, 59)
    text(53, y+24, name, 12, teal, True)
    text(149, y+23, desc, 10.8)
    text(149, y+40, more, 10.8)
step(2, 495, "Write the decision before comparing answers")
text(195, 524, "A   /   ALDER", 9.5, teal, True)
text(385, 524, "B   /   BIRCH", 9.5, teal, True)
for i, prompt in enumerate(["First action and route", "Who acknowledges?", "Deadline (HH:MM)", "Evidence to save"]):
    y=535+i*42
    text(margin, y+20, prompt, 10.8, ink, True)
    for client, x in [("alder", 187), ("birch", 377)]:
        field(client+str(i), client.title()+" - "+prompt, x, y, 178, chars=31)
text(margin, 725, "Which instruction would you clarify first?", 11, ink, True)
field("clarify", "Instruction to clarify", margin, 735, span, chars=88)
c.showPage()

header(2, "SHIFT LEAD", "Find the first disagreement",
       "After both reviewers finish, allow five minutes to compare and five minutes to repair one rule.")
step(1, 192, "Score the written answers")
text(margin, 221, "Check each answer against its client rule. Count one point per correct field for each", 11.5, grey)
text(margin, 238, "reviewer. Agreement alone can hide a shared mistake. A missing field scores zero.", 11.5, grey)
box(margin, 258, span, 35, ink)
for x, label in [(52,"CHECK"), (167,"A   /   ALDER"), (364,"B   /   BIRCH")]:
    text(x, 280, label, 10, mint, True)
for i, (label, a, b) in enumerate([
    ("Action", "Hold and open internal case", "Hold and escalate to client"),
    ("Owner", "SOC shift lead", "Client duty officer"),
    ("Deadline", "18:05, after the shift changes", "17:58, before handover"),
    ("Evidence", "Internal case reference", "Acknowledgement time"),
]):
    y=319+i*36
    text(52, y, label, 10.7, ink, True)
    text(167, y, a, 10.7)
    text(364, y, b, 10.7)
    rule(y+12)
for x, label, name in [(40,"Reviewer 1 / 8","score1"),(216,"Reviewer 2 / 8","score2"),(392,"Both correct / 8","both")]:
    text(x, 467, label, 10.8, ink, True)
    field(name, label, x, 477, 163, chars=10)
step(2, 555, "Choose one change")
text(margin, 583, "If both reviewers scored eight, change one deadline and replay the case. Otherwise,", 11.5, grey)
text(margin, 600, "start with the first mismatch that could send an alert to the wrong person or shift.", 11.5, grey)
text(margin, 633, "What did they do differently? Which line led to that choice?", 11, ink, True)
field("difference", "Difference and source line", margin, 643, span, 48, 156)
box(margin, 712, span, 56, "#E4F7F0")
text(54, 735, "A useful question for the debrief", 11.5, teal, True)
text(54, 753, "Who still owns Alder at 18:00? The rule needs an explicit handover instruction.", 11, ink)
c.showPage()

header(3, "REUSABLE CARD", "Change one rule and retest",
       "Keep a clean copy. Use fictional labels here and keep operational records in your own system.")
step(1, 190, "Draft the change")
box(margin, 212, span, 69)
text(55, 233, "Worked example for Alder", 11, teal, True)
text(55, 253, "At 18:00 the outgoing lead hands the open case to the incoming lead. Record the", 11)
text(55, 269, "handover in the case. The acknowledgement deadline stays at 18:05.", 11)
for y, key, label in [
    (314, "scope", "Which client and condition does this apply to?"),
    (393, "route", "What action, owner and deadline should the next shift use?"),
    (472, "evidence", "What proves the handover? Where is the current instruction?"),
]:
    text(margin, y, label, 11.5, ink, True)
    field(key, label, margin, y+11, span, 45, 150)
step(2, 572, "Give the revised rule to a fresh reviewer")
text(margin, 600, "Replay both client variants. Confirm the change fixes one without changing the other.", 11.2, grey)
for x, key, label in [(40,"owner","Review owner"),(307,"date","Retest date")]:
    text(x, 630, label, 11, ink, True)
    field(key, label, x, 639, 248, chars=37)
text(margin, 697, "Result and next decision", 11, ink, True)
field("result","Result and next decision",margin,706,span,chars=88)
text(margin, 764, "Still seeing the same gap? Ask Cyentific to review a fictional example.", 11.5, teal, True)
c.linkURL("https://cyentific.eu/contact.html", (40,height-769,452,height-750), relative=0)
c.showPage()
c.save()
