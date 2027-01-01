# Fotobox 2.4.0

This release adds album sharing by link and search by camera model, and makes the first sync of a large library much faster. It also fixes a bug that could delete photos from your library.

## Before you update

- **Flickr upload has been removed.** Flickr turned off the service it relied on. (#833)
- **Exported JPEGs are larger.** The default export quality is now 90 instead of 80. To keep files smaller, lower the quality when you export. (#831)

## New

- **Share albums with a link.** You can give the link an expiry date. (#812)
- **Search by camera model.** Search now finds photos by the camera they were taken with. (#838)

## Improved

- The first sync of a large library takes about half as long. (#829)
- The import dialog remembers the last folder you used. (#823)

## Fixed

- Deleting a photo from an album no longer deletes it from your library. (#841)
- Opening a photo without EXIF data in the info panel no longer crashes Fotobox. (#818)
- HEIC photos from iPhone 15 no longer show up rotated. (#826)
