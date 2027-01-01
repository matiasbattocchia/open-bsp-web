// Stars and forks are in the HTML since the build; this brings them up to date. If GitHub doesn't answer, they stay.
const repo = "https://api.github.com/repos/matiasbattocchia/open-bsp-api";
fetch(repo).then((r) => (r.ok ? r.json() : null)).then((d: { stargazers_count: number; forks_count: number } | null) => {
  if (!d) return;
  for (const e of document.querySelectorAll<HTMLElement>("[data-count]"))
    e.textContent = (e.dataset.count === "stars" ? d.stargazers_count : d.forks_count).toLocaleString("en-US");
}).catch(() => {});
