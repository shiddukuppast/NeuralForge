from pathlib import Path
from pypdf import PdfReader
import re

folder = Path("data/incoming")
total_words = 0

for pdf in folder.glob("*.pdf"):
    try:
        reader = PdfReader(pdf)
        text = ""

        for page in reader.pages:
            text += (page.extract_text() or "") + "\n"

        words = re.findall(r"\b[\w'-]+\b", text)
        count = len(words)
        total_words += count

        print(f"{pdf.name}: {count:,} words | {len(reader.pages)} pages")

        if count == 0:
            print("  WARNING: No extractable text; may require OCR.")

    except Exception as e:
        print(f"{pdf.name}: ERROR - {e}")

print("\n" + "=" * 45)
print(f"TOTAL WORDS: {total_words:,}")
print("=" * 45)