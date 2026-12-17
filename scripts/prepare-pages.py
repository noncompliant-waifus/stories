"""Prepare WebP pages from PDFs or localized PNGs."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('volume', type=int, nargs='?', default=1)
parser.add_argument('--png-dir', type=Path, help='Directory containing ru00.png, en00.png, etc.')
args = parser.parse_args()
volume_dir = f'vol-{args.volume}'


def write_pages(files, language):
    target = ROOT / 'public' / 'manga' / volume_dir / language
    target.mkdir(parents=True, exist_ok=True)
    pages = []
    for number, file in enumerate(files, 1):
        with Image.open(file) as image:
            image = image.convert('RGB')
            name = f'{number:02d}.webp'
            image.save(target / name, 'WEBP', quality=88, method=6)
            pages.append({'src': f'manga/{volume_dir}/{language}/{name}', 'width': image.width, 'height': image.height})
            if number == 1:
                image.thumbnail((480, 720))
                image.save(target / 'cover.webp', 'WEBP', quality=85, method=6)
    return pages


manifest = {}
for language in ('ru', 'en'):
    if args.png_dir:
        source = args.png_dir
        files = sorted(source.glob(f'{language}[0-9][0-9].png'))
        if any(file.name != f'{language}{number:02d}.png' for number, file in enumerate(files)):
            raise RuntimeError(f'Non-consecutive {language} pages in {source}')
        pages = write_pages(files, language) if files else []
    else:
        source = ROOT / 'public' / 'downloads' / f'Lala_Deviluke_Vol_{args.volume}_{language.upper()}.pdf'
        with tempfile.TemporaryDirectory() as temporary:
            # 96 dpi preserves the resolution of the images in the supplied PDFs.
            subprocess.run(['pdftoppm', '-r', '96', '-png', str(source), str(Path(temporary) / 'page')], check=True)
            files = sorted(Path(temporary).glob('page-*.png'), key=lambda p: int(p.stem.split('-')[-1]))
            pages = write_pages(files, language) if files else []
    if not pages:
        raise RuntimeError(f'No {language} pages found in {source}')
    manifest[language] = pages
    print(f'{language}: {len(pages)} pages')
(ROOT / 'src').mkdir(exist_ok=True)
manifest_name = 'pages.json' if args.volume == 1 else f'pages-{volume_dir}.json'
(ROOT / 'src' / manifest_name).write_text(json.dumps(manifest, indent=2) + '\n')
