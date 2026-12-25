# Movie Bucket

**Put the films you love in a bucket. Get films loved by people with your taste.**

![Adding three films and getting recommendations](images/demo.gif)

The whole recommender runs in the browser. There is no server and no account, and your bucket is saved only on your device. Posters are fetched from TMDB. It learned from 32 million ratings by 200,948 people and covers 16,034 films released up to 2023.

## Try it

Download the repository and open `index.html`. That's all: nothing to install or build.

To put it online with GitHub Pages: **Settings → Pages → Deploy from a branch**, then choose your branch and the `/ (root)` folder.

## What you can do

- **Search** 16,034 films by title, original title or year, small typos included.
- **Bucket** up to 20 films, or begin with a starter bucket. The page remembers it.
- **Choose how famous** the picks are: well known, balanced or hidden gems. Filter by genre and year.
- **See why** each film was picked: the exact share that came from each film in your bucket.
- **Watch the model work** on your own bucket, with the real numbers.

## How it works

![The live calculation, the map of taste and the test results](images/how.gif)

The model is one table. Every film has a row that says how strongly liking it points to other films. To recommend, take the rows of the films in the bucket, **add them up**, and sort.

| | Interstellar's row says | Arrival's row says | Added up |
|---|---|---|---|
| **Inception** | 52.7 | 29.8 | **82.5** |
| **The Martian** | 27.7 | 22.4 | **50.1** |
| **The Matrix** | 30.4 | 12.9 | **43.3** |
| **The Shawshank Redemption** | 22.5 | 14.3 | **36.8** |

(Numbers times 1,000, in the "well known" setting.)

The skill is in filling that table well:

1. **Keep the likes.** Four stars or more is a like. That gives 15.8 million of them. People who like thousands of films get a smaller vote each time.
2. **Hide and guess.** Hide 95% of what each person liked and find the table that best guesses all of it from the rest. This is a *denoising linear autoencoder* ([EDLAE, Steck 2020](https://proceedings.nips.cc/paper_files/paper/2020/file/e33d974aae13e4d877477d51d8bafdc4-Paper.pdf)). It is solved exactly in one step, with no epochs and no GPU.
3. **Mix in the words.** Nearly everyone loves *The Shawshank Redemption*, so it follows from anything. A link counts for more when two films also share genres and the tags people type, such as "time travel" (TF-IDF vectors and cosine similarity).
4. **Shrink it.** Keep the 100 strongest links per film, one byte each. 257 million numbers become about 5 MB in 32 pieces, and the browser fetches only the pieces it needs.

## Is it any good?

5,000 people the model had never seen each put five films they liked in the bucket. The score is the share of the 10 recommendations that were among the *other* films they had liked.

| Model | Hits in 10 picks | Different films shown |
|---|---:|---:|
| Original version (nearest neighbours on genre, year, ratings) | 5.6% | 7,099 |
| Words only (TF-IDF) | 23.9% | 5,360 |
| The same famous films for everyone | 34.9% | 14 |
| Simple "people also liked" (cosine) | 47.9% | 1,425 |
| **This page, balanced (default)** | 46.3% | 2,665 |
| This page, well known | 48.0% | 1,873 |
| This page, hidden gems | 40.0% | 4,771 |
| This model without the word step | 50.0% | 2,220 |
| This model with a random forest on top | 49.9% | 1,214 |

Why not ship the highest number? This score rewards suggesting films nearly everybody likes. Without the word step, a Pixar bucket gets *The Shawshank Redemption*; with it, *Ratatouille* and *Inside Out*. The random forest gains its points the same way, by pushing famous films up, and needs 1.1 million tree nodes to download.

## What is in here

```
index.html            the page
assets/js/engine.js   the recommender and the search (about 100 lines, a good place to start)
assets/data/          the trained model and the film list
notebooks/
  new_model.ipynb     trains, tests and exports the model, explained step by step
  clean_data.ipynb, train_model.ipynb, test.ipynb     the original notebooks, unchanged
recommender.py        the same model in Python
api.py                an optional web API; the page does not use it
```

### In Python

```bash
pip install numpy
python recommender.py "Toy Story" "Finding Nemo" "Up"
```

### Train it yourself

Download [MovieLens 32M](https://grouplens.org/datasets/movielens/32m/), put its CSV files in `notebooks/data/`, then:

```bash
pip install -r requirements.txt
jupyter notebook notebooks/new_model.ipynb
```

It takes about five minutes on a 4-core CPU and needs about 5 GB of free memory.

### Posters

Real posters come live from [TMDB](https://www.themoviedb.org/), only for the films on screen. Until one arrives, or if TMDB can't be reached, the page shows a poster it draws itself. The key is in `assets/js/config.js`, where every visitor can see it. If you copy this project, please use [your own free key](https://developer.themoviedb.org/docs/getting-started).

## Credits and licence

This product uses the TMDB API but is not endorsed or certified by TMDB.

Built by [Raj Neelam Gaurav](https://rajgaurav.site). The code is under the [MIT licence](LICENSE).

The model is made from the MovieLens 32M dataset by GroupLens, which may **not** be used commercially. See [DATA_LICENSE.md](DATA_LICENSE.md).
