import { useTranslation } from "react-i18next";
import { Link } from "react-router";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold">{t("notFound.title")}</h1>
      <Link to="/" className="mt-4 inline-block font-semibold text-primary underline">
        {t("notFound.back")}
      </Link>
    </main>
  );
}
