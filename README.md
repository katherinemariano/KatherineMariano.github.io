# Katherine Mariano — Portfolio

A responsive, static portfolio for GitHub Pages. No installation or build step required. All visible work cards and photography panels are clearly labeled placeholders. Review the introductory bio with Katherine before publishing.

## Folder guide

```text
index.html                 Page content and project cards
assets/css/styles.css      Colors, typography, layout, mobile styles
assets/js/site.js          Work filters and footer year
assets/media/photos/       Edited portfolio photographs and headshot
assets/media/videos/       Small, compressed video files
assets/media/documents/    Resume PDF and writing samples
assets/media/projects/     Campaign graphics, screenshots, and thumbnails
```

Use lowercase, descriptive filenames with hyphens, for example `campus-event-01.webp`. Match capitalization exactly in links. Keep original full-resolution files and private materials outside this public repository. Only upload work you have permission to share.

## Preview locally

Open `index.html` in a browser, or run this from the project folder:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000. Stop the server with Ctrl+C.

## Add photographs

1. Put edited images in `assets/media/photos/`. Export WebP or JPEG at roughly 1600–2000 pixels on the long edge; aim for under 500 KB where quality allows.
2. In `index.html`, find a photography `<figure>` and replace its entire `<div class="photo-placeholder ...">...</div>` with:

```html
<img src="assets/media/photos/campus-event-01.webp"
     alt="Describe the people, action, or details visible in the photograph"
     width="1200" height="1600" loading="lazy">
```

3. Replace the figure caption with the actual subject, location, and date. Add appropriate credits. The thumbnail crops to its frame; adjust `object-position` or the CSS aspect ratio if needed.
4. Remove collection-coming-soon labels when you have real work.

The decorative typography on the initial page is made with CSS, not sample photography.

## Replace project placeholders

Each `<article class="project">` in `index.html` is a card. Update its category (`writing`, `communications`, or `social`), title, description, and project metadata. Replace the decorative `.project-art` with an image if desired. Add this CSS class to an image for the same frame: `class="project-art" style="width:100%;object-fit:cover"`.

Replace `Work coming soon` with a real link, for example:

```html
<a class="text-link" href="https://publication.example/story"
   target="_blank" rel="noopener">Read the story ↗</a>
```

For a local PDF, use `assets/media/documents/your-story.pdf`. For longer case studies, create a separate HTML page using the same stylesheet. Include the assignment, date, audience, Katherine's exact role, deliverables, and verified results. Label class, volunteer, independent, and speculative work accurately. Remove the portfolio placeholder notice once all samples are real.

## Resume and contact

- Upload `katherine-mariano-resume.pdf` to `assets/media/documents/`.
- Find `Resume coming soon` in `index.html`, replace that paragraph with the commented-out resume link, and remove the comment markers.
- Find the contact section and replace its placeholder paragraph with Katherine's real email and LinkedIn links. Example links are included in an HTML comment. Do not publish the example values.
- Replace the monogram with a headshot if desired. Confirm her biography and add her expected graduation date only when known.

## Video

For larger videos, use a public video-hosting link rather than storing large files in Git. A small local clip can use:

```html
<video controls preload="metadata" playsinline
       poster="assets/media/projects/video-poster.webp" style="max-width:100%">
  <source src="assets/media/videos/project-name.mp4" type="video/mp4">
  <track kind="captions" src="assets/media/videos/project-name-en.vtt"
         srclang="en" label="English" default>
  Your browser does not support embedded video.
</video>
```

Provide captions for speech and a text description or transcript when useful. Do not autoplay.

## Publish on GitHub Pages

Intended repository: https://github.com/katherinemariano/KatherineMariano.github.io

This folder has not been connected or pushed automatically. If the remote already contains a README, clone it into a separate folder first, then copy these template files into that clone and review the README changes. Do not force-push over existing work.

After pushing the website files, the repository owner can select **Settings → Pages → Deploy from a branch → main → / (root) → Save**. The public site will be https://katherinemariano.github.io/. All asset paths are relative, so the template can also work as a project site.

Fonts load from Google Fonts, with system fallbacks if unavailable. No analytics, cookies, contact backend, or external JavaScript libraries are included.

## Multi-page structure

- `index.html`: homepage highlights and photography preview.
- `work.html`: complete portfolio with category filters.
- `writing.html`: writing and reporting collection.
- `communications.html`: communications, PR, and social collection.
- `photography.html`: dedicated photography collection.
- `about.html`: biography and future resume download.
- `contact.html`: future email and LinkedIn links.
- `projects/reported-story.html`: reporting project template.
- `projects/communications-campaign.html`: communications case-study template.
- `projects/social-storytelling.html`: social/multimedia case-study template.

Project cards now open detail pages. Update a project's detail page and its preview cards on the homepage, work page, and relevant category page. The HTML is static, so repeated cards and navigation must be kept consistent across pages. The work filter is on `work.html`.

Inside `projects/`, asset paths need `../assets/media/...` and links to top-level pages need `../work.html`, for example. Duplicate the appropriate project template to add another project, update its title, metadata, section content, and next-project link, then add a card to the collection pages. Keep all placeholder labels until the content is replaced by actual work. The project-section guidance is intentionally visible during setup; replace it before sharing a finished project.

Resume and contact edits now belong in `about.html` and `contact.html`. Photography edits belong in `photography.html`; choose the strongest images separately for the homepage preview. Each collection can grow without making the homepage longer.
