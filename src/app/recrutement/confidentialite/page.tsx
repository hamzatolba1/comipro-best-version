import Link from "next/link";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Confidentialité des candidatures",
  alternates: { canonical: "/recrutement/confidentialite" },
};
export default function ApplicationPrivacy() {
  return (
    <main
      lang="fr"
      className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-28 leading-relaxed"
    >
      <h1 className="text-3xl font-bold">Confidentialité des candidatures</h1>
      <p>
        COMIPRO recueille votre nom, votre téléphone, votre ville, votre domaine
        d’intérêt et les informations facultatives que vous choisissez de
        fournir pour examiner votre candidature et vous contacter.
      </p>
      <p>
        Votre candidature n’est pas publiée. Elle est accessible uniquement aux
        administrateurs autorisés. Le parcours de candidature est distinct du
        parrainage et de l’adhésion à l’espace membres.
      </p>
      <p>
        Ne transmettez pas de documents d’identité, de données médicales ou
        d’autres informations sensibles dans les zones de texte. Aucun CV n’est
        demandé à cette étape.
      </p>
      <p>
        Vous pouvez demander des informations sur la conservation de votre
        candidature ainsi que l’accès, la rectification ou la suppression de vos
        données en nous contactant et en indiquant votre référence de
        candidature. COMIPRO doit vérifier votre identité avant de communiquer
        ou modifier des données personnelles.
      </p>
      <Link className="inline-block underline" href="/contact">
        Contacter COMIPRO
      </Link>
      <br />
      <Link className="inline-block underline" href="/recrutement">
        Retour au formulaire
      </Link>
    </main>
  );
}
