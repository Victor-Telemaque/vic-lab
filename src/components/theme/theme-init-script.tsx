import Script from "next/script";

/** Cinematic site is dark-only — no light/dark toggle. */
const themeInitScript = `
(function () {
  try {
    var root = document.documentElement;
    root.dataset.theme = "dark";
    root.style.colorScheme = "dark";
    try { localStorage.setItem("portfolio-theme", "dark"); } catch (e) {}
  } catch (error) {}
})();
`;

export function ThemeInitScript() {
  return (
    <Script
      id="portfolio-theme-init"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: themeInitScript }}
    />
  );
}
