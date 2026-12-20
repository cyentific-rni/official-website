"""Validate a fill and save cycle without retaining any form data."""
import io
from pathlib import Path
from pypdf import PdfReader, PdfWriter

pdf = PdfReader(Path(__file__).resolve().parents[1]/"public/assets/cyentific-two-shift-kit.pdf")
assert len(pdf.pages) == 3
assert "18:05" in pdf.pages[1].extract_text() and "17:58" in pdf.pages[1].extract_text()


def widgets(doc):
    for page in doc.pages:
        for ref in page["/Annots"]:
            obj = ref.get_object()
            if obj["/Subtype"] == "/Widget":
                yield obj


fields = pdf.get_fields()
assert len(fields) == len(list(widgets(pdf))) == 19
assert set(fields) == {obj["/T"] for obj in widgets(pdf)}
example = {name: "Test" for name in fields}
example.update({"alder2": "18:05", "birch2": "17:58", "score1": "7", "score2": "8", "both": "7"})
writer = PdfWriter(clone_from=pdf)
for page in writer.pages:
    writer.update_page_form_field_values(page, example, auto_regenerate=False)
buffer = io.BytesIO()
writer.write(buffer)
check = PdfReader(buffer)
assert {key: f["/V"] for key, f in check.get_fields().items()} == example
for widget in widgets(check):
    assert widget["/V"] == example[widget["/T"]]
    assert widget["/AP"]["/N"].get_data()
print("Three pages, 19 independent fields. All values survived save and reload.")
