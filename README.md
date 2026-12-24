# Idea Armor website

The site at https://ideaarmor.com, built with [Hugo](https://gohugo.io) 0.111.3. It uses no theme or npm packages.

- Text: `content/` (one file per service in `content/services/`)
- Contact email and form address: `config.toml`
- Page templates: `layouts/`
- Styles, scripts and logo: `static/`

Preview it with `hugo server`. Pushing to `master` publishes the site through `.github/workflows/hugo.yml`.

## Add a blog post
1. On GitHub, open `content/blog/` and choose **Add file**, then **Create new file**. Name it after the title, such as `how-to-read-a-claim.md`. The name becomes the web address.
2. Paste this and write your post below the second line of dashes:

   ```
   ---
   title: "How to read a patent claim"
   date: 2026-12-25
   summary: "One sentence. It shows on the blog page and under the link on LinkedIn."
   ---
   ```
3. Commit to `master`. The post is live in a minute or two.
4. Open the post and press **Share on LinkedIn**.

Use `##` for headings and `-` for bullet points. Optional lines at the top: `draft: true` hides a post, `image: "my-picture.png"` sets its LinkedIn picture (put a 1200 by 627 file in `static/`), and `ask: "..."` changes the question at the bottom.

## Sample report
The graphs on the Platform page (`layouts/partials/sample.html`, `static/charts.css`, `static/charts.js`) are made by `tools/website_sample.py` in the platform code. Don't edit them by hand.
