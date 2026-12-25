"""The same model as the page, in Python. It reads the same files, so both give the same answers.

    python recommender.py "Toy Story" "Finding Nemo" "Up"
    python recommender.py --fame 0.4 "Interstellar" "Arrival"      # hidden gems
"""
import argparse, base64, json, re, unicodedata
from functools import lru_cache
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parent / 'assets' / 'data'


@lru_cache(None)
def read(name):
    text = (DATA / f'{name}.js').read_text(encoding='utf-8')
    return json.loads(text[text.index(',') + 1:text.rindex(')')])


def fold(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()
    return re.sub(r'[\W_]+', ' ', s.replace('&', ' and ').replace("'", '').replace('.', '')).strip()


def find(title):
    """Best-known film with this title, or None."""
    want, films = fold(title), read('films')
    keys = [fold(t) for t in films['title']]
    for test in (lambda k: k == want, lambda k: k.startswith(want), lambda k: want in k):
        for i, k in enumerate(keys):
            if test(k):
                return i


def row(film):
    """A film's 100 strongest links and their weights."""
    info = read('results'); part = read(f"links-{film // info['step']:02d}"); r, k = film % info['step'], info['keep']
    get = lambda name, kind: np.frombuffer(base64.b64decode(part[name]), kind)
    return get('ids', '<u2')[r * k:(r + 1) * k], get('level', 'u1')[r * k:(r + 1) * k] / 255 * get('peak', '<f4')[r]


def recommend(bucket, fame=0.15, count=10):
    """Add up the rows of the films in the bucket and hold back very famous films."""
    n = np.array(read('films')['n']); score = np.zeros(len(n))
    for film in bucket:
        ids, weights = row(film); score[ids] += weights
    score /= (n + 20.0) ** fame; score[list(bucket)] = 0
    best = np.argsort(-score, kind='stable')[:count]
    return [(int(i), float(score[i])) for i in best if score[i] > 0]


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='Recommend films from the ones you love')
    p.add_argument('films', nargs='+'); p.add_argument('--fame', type=float, default=0.15); p.add_argument('--count', type=int, default=10)
    a = p.parse_args(); films = read('films'); name = lambda i: f"{films['title'][i]} ({films['year'][i]})"
    bucket = []
    for t in a.films:
        i = find(t)
        print(f'In the bucket: {name(i)}' if i is not None else f'Not found: {t}')
        if i is not None and i not in bucket: bucket.append(i)
    if bucket:
        print()
        for k, (i, s) in enumerate(recommend(bucket, a.fame, a.count), 1): print(f'{k:2d}. {name(i)}')
