/* A page's facts as data a search engine reads (schema.org, JSON-LD). It
   says only what the page itself says in words: nothing here is a claim
   the reader cannot find on the page. "<" is escaped so no value can
   close the script element. */
export const SITE_ID = "https://namson.dev/#site";
export const PERSON_ID = "https://namson.dev/#son";

export default function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}
