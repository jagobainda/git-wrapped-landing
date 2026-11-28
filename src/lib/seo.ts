export const SITE_URL = "https://git-wrapped.jagoba.dev";
export const REPO_URL = "https://github.com/jagobainda/git-wrapped";
export const AUTHOR_URL = "https://github.com/jagobainda";

export class Seo {
    static softwareSchema(name: string, description: string) {
        return {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name,
            description,
            url: SITE_URL,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Windows, macOS, Linux",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            codeRepository: REPO_URL,
            author: { "@type": "Person", name: "jagobainda", url: AUTHOR_URL },
        };
    }
}
