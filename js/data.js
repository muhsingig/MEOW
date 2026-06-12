/* Site-wide data. Swap these placeholders with your real projects. */
const SITE = {
  name: "MUHSIN",
  role: "Creative Developer / Interactive Design",
  email: "hello@muhsin.dev",
  city: "MUMBAI",
  timeZone: "Asia/Kolkata",
  socials: [
    { label: "X", url: "https://x.com/" },
    { label: "INSTAGRAM", url: "https://www.instagram.com/" },
  ],
};

const PROJECTS = [
  {
    slug: "nekobyte",
    no: "01",
    title: "Nekobyte",
    menuTitle: "Nekobyte",
    bigTitle: "NEKOBYTE",
    bigSize: "", // default 24vw
    nextTitle: "Nekobyte",
    role: "Design & Frontend development",
    year: "2025",
    awards: "AWWWARDS - HONORABLE MENTION",
    note: "Brand site for a fictional indie game studio that makes cozy games starring cats. WebGL hero, physics-based cursor toys and a paw-print page transition.",
    url: "#",
  },
  {
    slug: "frost-parlor",
    no: "02",
    title: "Frost Parlor — Virtual Factory Tour",
    menuTitle: "Frost Parlor FACTORY TOUR",
    bigTitle: "FROST\nPARLOR",
    bigSize: "size-s",
    nextTitle: "Frost Parlor<br>FACTORY TOUR",
    role: "Frontend development",
    year: "2024",
    awards: "FWA - SITE OF THE DAY",
    note: "A scroll-driven virtual tour through an imaginary ice-cream factory. 3D conveyor belts, melty shaders and a sprinkle particle finale.",
    url: "#",
  },
  {
    slug: "ronin-ramen",
    no: "03",
    title: "Ronin Ramen",
    menuTitle: "Ronin Ramen",
    bigTitle: "RONIN\nRAMEN",
    bigSize: "size-m",
    nextTitle: "Ronin Ramen",
    role: "Design & Frontend development",
    year: "2024",
    awards: "CSSDA - WEBSITE OF THE DAY",
    note: "Launch site for a late-night ramen bar. Steam simulation on the hero bowl, menu typography you can slurp through with the scroll wheel.",
    url: "#",
  },
  {
    slug: "neon-drift",
    no: "04",
    title: "NEON DRIFT",
    menuTitle: "NEON DRIFT",
    bigTitle: "NEON\nDRIFT",
    bigSize: "size-m",
    nextTitle: "NEON DRIFT",
    role: "Frontend development & WebGL",
    year: "2023",
    awards: "FWA - SITE OF THE DAY / WEBBY - NOMINEE",
    note: "Promo experience for a synthwave racing game. Pointer-steered camera, reactive audio visualizer and a lights-out reaction mini-game.",
    url: "#",
  },
  {
    slug: "atelier-komorebi",
    no: "05",
    title: "ATELIER KOMOREBI",
    menuTitle: "ATELIER KOMOREBI",
    bigTitle: "KOMOREBI",
    bigSize: "size-s",
    nextTitle: "ATELIER KOMOREBI",
    role: "Design & Frontend development",
    year: "2023",
    awards: "AWWWARDS - HONORABLE MENTION",
    note: "Portfolio for a fictional woodworking atelier. Sunlight-through-leaves shader, grain-level macro photography and tactile drag interactions.",
    url: "#",
  },
  {
    slug: "portfolio-2023",
    no: "06",
    title: "PORTFOLIO 2023",
    menuTitle: "PORTFOLIO 2023",
    bigTitle: "FOLIO\n2023",
    bigSize: "size-m",
    nextTitle: "PORTFOLIO 2023",
    role: "Design & Development",
    year: "2023",
    awards: "—",
    note: "The previous version of this site. Kept here as a museum piece — every portfolio is a snapshot of what you loved that year.",
    url: "#",
  },
];

function projectBySlug(slug) {
  return PROJECTS.find((p) => p.slug === slug);
}
function thumbPath(slug) {
  return "img/projects/" + slug + "/thumb.svg";
}
function pictPath(slug, n) {
  return "img/projects/" + slug + "/pict" + n + ".svg";
}
function projectHref(p) {
  return "project-" + p.slug + ".html";
}
