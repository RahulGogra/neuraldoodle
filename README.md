# NeuralDoodle

[![CI](https://github.com/RahulGogra/neuraldoodle/actions/workflows/ci.yml/badge.svg)](https://github.com/RahulGogra/neuraldoodle/actions/workflows/ci.yml)

Watch a neural network learn in your browser, and train your own image classifier.

- **Doodle Lab** teaches a neural network to read your drawings, live. The network
  is written from scratch in TypeScript: forward pass, backpropagation, SGD and Adam.
- **Photo classifier** learns to tell your own pictures apart, using transfer
  learning on MobileNet.

Your drawings and images never leave your device.

**Live demo:** https://neuraldoodle.vercel.app

## Features

**Doodle Lab**

- Trains on handwritten digits, or on doodles you invent
- Shows loss, accuracy, and what each neuron looks for, while training
- Has four "break it on purpose" experiments, such as oversized steps and overfitting

**Photo classifier**

- Trains in seconds from a handful of images, using transfer learning
- Estimates accuracy with cross-validation and shows a confusion matrix
- Predicts live from the webcam, or from a single image
- Saves models to a personal library, private or public, and runs them from there
- Exports and imports models as JSON

## How Doodle Lab works

```
drawing ──► crop, scale, centre ──► 784 pixels ──► hidden layers ──► softmax ──► prediction
                                                        ▲              │
                                                        └─ backpropagation ◄─ cross-entropy loss
```

The network in `lib/nn/network.ts` uses no ML library. These checks show that it is
correct:

- **Gradient check.** Every gradient from backpropagation is compared with a
  numerical estimate, for each activation function. They agree within 1e-7.
- **Reference comparison.** A separate NumPy version of the same network reached
  89.6% on the test images after three passes. This one reached 89.8%.
- **Known results.** It learns XOR, and neurons that start identical stay identical.

With the default settings it reads about 95% of 2,000 unseen MNIST digits after 10
passes through 10,000 training images.

## How the photo classifier works

```
images ──► MobileNet v1 ──► 1024-number embedding ──► k-nearest neighbours ──► prediction
           (pretrained,      per image                 (k = 3, cosine
            in browser)                                 similarity)
                                     │
                                     └── saved as JSON ──► Express API ──► MongoDB
```

MobileNet already knows how to describe images. NeuralDoodle removes its final
classification layer and uses the output as a feature vector. "Training" stores
those vectors with their labels, and a new image gets the majority label of its
three nearest neighbours.

| Path | Contents |
| --- | --- |
| `app/`, `components/` | Next.js pages and UI |
| `lib/nn/` | Neural network from scratch, training and Web Worker |
| `components/lab/` | Doodle Lab interface |
| `lib/ml/` | Photo embedding, classifier and evaluation |
| `shared/modelFormat.js` | Model file format and validation, used by browser and API |
| `server/` | Express API: accounts and model library |
| `tests/` | Unit tests, and API tests against a real in-memory MongoDB |
| `scripts/build-mnist.mjs` | Packs MNIST into small files for the browser |
| `test/mnist.py` | Separate experiment: a neural network for MNIST in plain NumPy |

## Design decisions

**Training in a Web Worker.** Training would freeze the page if it shared a thread
with drawing. The worker trains in 40 ms slices so that it can still receive pause
messages, and sends a copy of the weights about twice a second. The page rebuilds
the network from them to predict while you draw.

**Preparing drawings exactly like MNIST.** Drawings are cropped, scaled to 20
pixels and centred by mass. Centring them half a pixel off cost about two points of
accuracy, which a test caught.

**Random shifts.** Moving training images by one pixel raised accuracy on unseen
digits from 93.3% to 95.3%. It can be switched off in the lab to show overfitting.

**kNN on embeddings instead of a trained neural network layer.** It works with
very few images, has no training loop to tune, and adding a class needs no
retraining of the others. The cost is that model size and prediction time grow
with the number of images.

**Leave-one-out cross-validation.** Each image is classified using all the
others. With a few dozen images a held-out test set would be too small to trust,
and scoring on stored samples would always look near perfect. It is still
optimistic when images are near-duplicates, such as consecutive webcam frames.

**Everything runs on the client.** This keeps images private and needs no GPU
server. The user pays with a one-time MobileNet download.

**One validator for browser and API.** Model files are untrusted input. Sharing
the code means both sides accept the same files and older formats are upgraded in
one place.

**Separate list and detail endpoints.** A model can be several megabytes, so
lists return only names, classes and sample counts.

**JWT in `localStorage`.** The site and API are on different domains, where
browsers increasingly block cookies. The trade-off is that a cross-site scripting
bug could read the token. Serving both from one domain would allow an `HttpOnly`
cookie instead.

## Security

- Model ownership comes from the verified token, never from the request body
- Private models return 404 to everyone else, so their existence is not revealed
- Requests are validated with Zod, which also blocks NoSQL operator injection
- Passwords are hashed with bcrypt, and sign-in and sign-up are rate limited

## API

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/signup`, `/api/login` | Anyone, rate limited |
| GET | `/api/profile` | Signed in |
| POST | `/api/model/upload` | Signed in |
| GET | `/api/model/all` | Anyone |
| GET | `/api/model/my` | Signed in |
| GET | `/api/model/:id` | Anyone if public, otherwise the owner |
| PATCH, DELETE | `/api/model/:id` | Owner |

## Run it locally

You need Node.js 22 and a MongoDB database.

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev:backend    # API on http://localhost:5000
npm run dev            # site on http://localhost:3000, in a second terminal
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run the tests. The first run downloads a MongoDB binary |
| `npm run lint` | Lint |
| `npm run typecheck` | Check types |
| `npm run build` | Production build |

## Deployment

The site runs on Vercel and needs `NEXT_PUBLIC_URL`. The API runs on Render with
start command `npm run start:backend`, and needs `MONGODB_URI`, `JWT_SECRET` and
`ALLOWED_ORIGINS`.

## Limitations and next steps

- Models are limited to 10 MB of JSON, roughly 1,000 images. Storing embeddings
  as binary `Float32` in object storage would be several times smaller.
- kNN always picks a known class. A similarity threshold could report "unknown".
- There is no password reset, because the app does not send email.
