# Product imports

1. Fill in the product sheet (casentiq-product-sheet.xlsx) and collect its photos in one folder.
2. `python3 tools/sheet-to-json.py sheet.xlsx photo-folder` writes `products.json` here and copies the photos into `photos/`.
3. Commit, push, and on the server run the usual `git pull --ff-only && bash deploy/install.sh`.
   The API loads this file each time it starts (or run `node server/import.mjs` by hand).

New codes are added. A row is updated again only when it changes in the sheet.
Products not in the file are never touched, so old products stay until removed in admin.
Photos must be local files that are yours, the client's or a supplier's with permission; web links are refused.
A product marked active without a photo is added as draft.
