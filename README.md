# Idea Armor website

The site at https://ideaarmor.com, built with [Hugo](https://gohugo.io) 0.111.3. It uses no theme or npm packages.

- Text: `content/` (one file per service in `content/services/`)
- Contact email and form address: `config.toml`
- Page templates: `layouts/`
- Styles, scripts and logo: `static/`

Preview it with `hugo server`. Pushing to `master` publishes the site through `.github/workflows/hugo.yml`.
