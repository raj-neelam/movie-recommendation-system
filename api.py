"""Optional web API. The page does not need it.

    pip install fastapi uvicorn numpy
    uvicorn api:app            # then open http://localhost:8000/docs
"""
from fastapi import FastAPI, HTTPException, Query

import recommender as r

app = FastAPI(title='Movie Bucket API')


def describe(i):
    f = r.read('films')
    return {'title': f['title'][i], 'year': f['year'][i], 'tmdb': f['tmdb'][i], 'imdb': 'tt' + f['imdb'][i]}


@app.get('/recommend')
def recommend(film: list[str] = Query(description='Film titles; repeat for more than one'), fame: float = Query(0.15, ge=0, le=1), count: int = Query(10, ge=1, le=100)):
    found = {t: r.find(t) for t in film}
    bucket = list(dict.fromkeys(i for i in found.values() if i is not None))
    if not bucket:
        raise HTTPException(404, 'None of these films were found')
    return {'bucket': [describe(i) for i in bucket], 'not_found': [t for t, i in found.items() if i is None],
            'recommendations': [{**describe(i), 'score': round(s, 6)} for i, s in r.recommend(bucket, fame, count)]}
