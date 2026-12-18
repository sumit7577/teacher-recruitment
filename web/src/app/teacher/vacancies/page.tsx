"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import VacancyCard from "@/components/site/VacancyCard";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";

/**
 * "Vacancies: only posts they qualify for."
 *
 * The All tab exists because a filtered-only view is a view people assume is
 * broken: a teacher who knows there are forty vacancies and sees three concludes
 * the site is not working, not that we matched them well.
 */
export default function TeacherVacancies() {
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(1);

  const vacancies = useQuery({
    // `all` is in the key — without it, switching tabs shows the other tab's
    // cached list under the new label.
    queryKey: ["teacher", "vacancies", { all, page }],
    queryFn: () => ApiController.getMatchingVacancies({ ...(all ? { all: "1" as const } : {}), page }),
  });

  return (
    <>
      <PageHeader
        title="Vacancies"
        sub={
          all
            ? "Everything on the board, including posts outside your subject and city."
            : "Matched on your post, your subjects and where you said you would work."
        }
        actions={
          <Segmented
            label="Which vacancies"
            value={all ? "all" : "match"}
            onChange={(value) => { setAll(value === "all"); setPage(1); }}
            options={[
              { value: "match", label: "Matching me" },
              { value: "all", label: "Every vacancy" },
            ]}
          />
        }
      />

      <QueryState
        isLoading={vacancies.isLoading}
        error={vacancies.error}
        isEmpty={(vacancies.data?.results ?? []).length === 0}
        emptyTitle={all ? "The board is empty just now" : "Nothing matches your profile yet"}
        emptyHint={
          all
            ? "New vacancies are added through the week. We will notify you when one opens."
            : "Try the “Every vacancy” tab, or widen the cities on your profile."
        }
      >
        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2 min-[1360px]:grid-cols-3">
            {(vacancies.data?.results ?? []).map((vacancy) => (
              <VacancyCard key={vacancy.id} vacancy={vacancy} href={`/teacher/vacancies/${vacancy.id}`} />
            ))}
          </div>
          <Pager page={page} count={vacancies.data?.count ?? 0} onChange={setPage} />
        </div>
      </QueryState>
    </>
  );
}
