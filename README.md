# Imobiliaria

Website for a real estate broker. Visitors browse the listings, filter them by price, region, type and features, open each listing with its photo gallery and contact the broker on WhatsApp with a ready message. A private admin panel lets the broker create, edit, highlight, mark as sold, hide from the site, share with clients or as an Instagram story and delete listings. Photos get the broker's logo as a watermark in the browser before they are uploaded.

The site is plain HTML, CSS and JavaScript modules, with no build step. It runs on GitHub Pages, stores data in Cloud Firestore, signs in with Firebase Auth and keeps photos on Cloudinary.

## Structure

```text
.
├── assets/
│   ├── apple-touch-icon.png     # Home screen icon
│   ├── favicon-32.png           # Browser tab icon
│   ├── favicon.svg              # Old WA monogram icon, not linked by the site
│   ├── logo-mark.png            # Compass mark for the brand, placeholders and the agent card
│   ├── logo-script.png          # "Walter Abel" script for the header, footer and sign-in brand
│   ├── logo-watermark.png       # Transparent broker logo burned into listing photos
│   ├── logo.png                 # Full broker logo for the Instagram story
│   └── walter.jpg               # Broker portrait
├── css/
│   ├── admin.css                # Admin panel, loaded only when it opens
│   ├── base.css                 # Colors, fonts, buttons, forms, header and footer
│   └── site.css                 # Public pages
├── js/
│   ├── admin/
│   │   ├── admin-page.js        # Admin entry and session handling
│   │   ├── instagram-story.js   # Story image of a listing, ready for Instagram
│   │   ├── listing-form.js      # Create and edit form
│   │   ├── listing-list.js      # Listing list and its actions
│   │   ├── login-view.js        # Sign-in view
│   │   ├── photo-manager.js     # Photo uploads, cover and order
│   │   └── share-listing.js     # Sends a listing page to a client
│   ├── data/
│   │   ├── demo-store.js        # Same interface, backed by localStorage
│   │   ├── firebase-store.js    # Listings in Firestore and Google sign-in
│   │   ├── listing-queries.js   # Cover photo, neighborhoods, slideshow and sorting helpers
│   │   ├── listing-types.js     # Property types
│   │   ├── sample-listings.js   # Listings used by the demo store
│   │   └── store.js             # Picks the Firebase store or the demo store
│   ├── pages/
│   │   ├── home.js              # Home page
│   │   └── listing-detail.js    # Listing page
│   ├── services/
│   │   ├── photo-upload.js      # Resizes and uploads photos
│   │   ├── photo-url.js         # Builds photo delivery URLs
│   │   └── watermark.js         # Draws the broker logo on photos before upload
│   ├── ui/
│   │   ├── catalog.js           # Catalog with filters and results
│   │   ├── contact-section.js   # Contact band
│   │   ├── dialog.js            # Choice and confirmation dialogs
│   │   ├── escape.js            # HTML escaping
│   │   ├── filters.js           # Filter state, filtering and sorting
│   │   ├── format.js            # Price, area and count formatting
│   │   ├── gallery.js           # Photo gallery of the listing page
│   │   ├── hero.js              # Slideshow of featured listings
│   │   ├── icons.js             # Line icons and brand logos
│   │   ├── listing-card.js      # Listing card and sold ribbon
│   │   ├── listing-photo.js     # Photo or placeholder
│   │   ├── site-chrome.js       # Header and footer links
│   │   ├── toast.js             # Short feedback messages
│   │   └── whatsapp.js          # WhatsApp links and messages
│   ├── config.js                # Service keys, admin account and contact data
│   └── main.js                  # Hash router
├── firestore.rules              # Firestore security rules
└── index.html                   # Single page that hosts every view
```

## How to run

```
python3 -m http.server 8000
```

Open http://localhost:8000. While `js/config.js` has no Firebase key, the site runs in demo mode with sample listings saved in the browser.
