import { SITE_URL, GITHUB_REPO } from "@/lib/site";
import HomeFilm from "@/components/film/pages/HomeFilm";
import { filmCatalog } from "@/lib/film/data";

export default async function HomePage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "IMBEGNAL",
      url: SITE_URL,
      inLanguage: ["en", "ar"],
      potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/learn/?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
    { "@context": "https://schema.org", "@type": "EducationalOrganization", name: "IMBEGNAL", url: SITE_URL, sameAs: [GITHUB_REPO] },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HomeFilm catalog={await filmCatalog()} />
    </>
  );
}
