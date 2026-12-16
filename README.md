# Casentiq

Online store for phone cases: React storefront, admin panel at `/admin`, and a small Node API with a SQLite database.

- `npm install && npm run dev` starts the site. `npm start` starts the API on port 4310 (data in `.data/`).
- `npm run admin:link` prints a one-time link for choosing the owner's login ID and password. Use it again if the password is forgotten.
- `deploy/install.sh` builds and updates the live server after `git pull`.
