"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Project } from "@/lib/types";
import { categoriesOf, sameOrg } from "@/lib/categories";
import {
  CURRENT_SEMESTER,
  CURRENT_SEMESTER_PROGRESS,
} from "@/lib/semesters";
import FilterSidebar, { Selection } from "./FilterSidebar";
import SchoolBar from "./SchoolBar";
import ProjectCard from "./ProjectCard";

// 학교 칩 표시 순서 (데이터에 있는 학교만 노출) — 가나다 순, KAIST 먼저.
// 목록에 없는 학교는 시트 순서대로 뒤에 붙는다.
const SCHOOL_ORDER = [
  "KAIST",
  "가천대",
  "단국대",
  "서강대",
  "서울대",
  "연세대",
  "이화여대",
  "한양대",
];

// 시안과 동일한 결정적 셔플 — 서버/클라이언트 렌더 결과가 일치해 하이드레이션 안전.
function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const r = arr.slice();
  let s = seed;
  for (let i = r.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345 + i) & 0x7fffffff;
    const j = Math.floor((i + 1) * (s / 0x7fffffff));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function ProjectGrid({
  semester,
  projects,
}: {
  semester: string;
  projects: Project[];
}) {
  // 제출 수집 중인 현재 학기 — 학교 칩을 미제출 학교까지 전부 깔고,
  // 결과 없는 필터에 "제출 진행 중" 안내를 띄운다.
  const collecting =
    semester === CURRENT_SEMESTER ? CURRENT_SEMESTER_PROGRESS : null;
  // 렌더링의 단일 소스 = React state. URL 쿼리는 "공유용"으로 History API 동기화.
  // (정적 export 에서는 쿼리 URL 하드 로드 후 router.replace 가 무동작이 되는 문제가
  //  있어, 라우터 내비게이션 대신 상태+history.replaceState 로 처리한다.)
  const searchParams = useSearchParams();
  const [seed, setSeed] = useState(7); // 셔플 순서 — 공유 대상 아님(URL 미포함)

  const schools = useMemo(() => {
    const present = [...new Set(projects.map((p) => p.school))];
    // 수집 중인 학기: 참여 학교 명단 전체 노출 (미제출 학교 포함)
    const order = collecting ? collecting.schools : SCHOOL_ORDER;
    const known = collecting
      ? [...order]
      : order.filter((s) => present.includes(s));
    const rest = present.filter((s) => !order.includes(s));
    return ["전체", ...known, ...rest];
  }, [projects, collecting]);
  const orgSet = useMemo(() => new Set(projects.map((p) => p.org)), [projects]);

  // 주제 카테고리는 이 학기의 모든 사회혁신조직이 CATEGORY_ORGS 에 매핑돼 있을 때만.
  // (과거 학기 조직은 아직 매핑이 없어 사이드바가 조직 목록만 보여준다 —
  //  lib/categories.ts 에 조직을 추가하면 자동으로 카테고리 UI 로 바뀐다)
  const showCategories = useMemo(
    () => projects.length > 0 && projects.every((p) => p.category),
    [projects],
  );

  // 최초 마운트 시 URL → 초기 필터 (유효하지 않은 값은 전체로 폴백)
  const [school, setSchoolState] = useState(() => {
    const s = searchParams.get("school") ?? "";
    return schools.includes(s) ? s : "전체";
  });
  const [selection, setSelectionState] = useState<Selection>(() => {
    const cat = searchParams.get("cat");
    const catValid =
      showCategories && !!cat && categoriesOf(semester).includes(cat);
    if (catValid) return { kind: "cat", val: cat };
    const org = searchParams.get("org");
    if (org && orgSet.has(org)) return { kind: "org", val: org };
    return { kind: "all" };
  });

  // 상태 → URL 동기화 (공유용). replaceState 라 클릭마다 히스토리가 쌓이지 않고,
  // location.pathname 을 그대로 써서 basePath/trailingSlash 도 보존된다.
  const syncUrl = (s: string, sel: Selection) => {
    const params = new URLSearchParams();
    if (s !== "전체") params.set("school", s);
    if (sel.kind === "cat") params.set("cat", sel.val);
    else if (sel.kind === "org") params.set("org", sel.val);
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname,
    );
  };

  const setSchool = (s: string) => {
    setSchoolState(s);
    syncUrl(s, selection);
  };
  const setSelection = (sel: Selection) => {
    setSelectionState(sel);
    syncUrl(school, sel);
  };

  const list = useMemo(() => {
    const filtered = projects.filter((p) => {
      if (school !== "전체" && p.school !== school) return false;
      if (selection.kind === "cat") return p.category === selection.val;
      // 조직명은 시트·아카이브 간 공백 표기 차이를 무시하고 비교
      if (selection.kind === "org") return sameOrg(p.org, selection.val);
      return true;
    });
    return shuffleSeeded(filtered, seed);
  }, [projects, school, selection, seed]);

  const reset = () => {
    setSchoolState("전체");
    setSelectionState({ kind: "all" });
    syncUrl("전체", { kind: "all" });
  };

  // 헤더 로고·PROJECTS 클릭(홈에 있을 때) → 필터 리셋 (Header 가 이벤트 디스패치)
  useEffect(() => {
    window.addEventListener("campus:reset-filters", reset);
    return () => window.removeEventListener("campus:reset-filters", reset);
    // reset 은 매 렌더 재생성되지만 동작이 동일해 등록만 1회면 충분
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-8">
      {/* 모바일: 학교 버튼을 맨 위로 (데스크톱에서는 메인 상단에 렌더) */}
      <div className="hidden max-[780px]:block">
        <SchoolBar schools={schools} selected={school} onSelect={setSchool} />
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-12 pb-10 max-[1040px]:grid-cols-[200px_1fr] max-[1040px]:gap-9 max-[780px]:grid-cols-1 max-[780px]:gap-7">
        {/* 스크롤 시 헤더(80px) 아래에 고정 */}
        <div className="sticky top-[96px] self-start max-[780px]:static">
          <FilterSidebar
            semester={semester}
            projects={projects}
            showCategories={showCategories}
            selection={selection}
            onSelect={setSelection}
            onReset={reset}
          />
        </div>

        <main>
          {/* 학교 버튼: 데스크톱 전용 (모바일은 그리드 위에서 노출) */}
          <div className="max-[780px]:hidden">
            <SchoolBar schools={schools} selected={school} onSelect={setSchool} />
          </div>

          <div className="mb-[26px] flex items-center justify-between gap-4">
            <span className="text-sm text-muted">
              총 <b className="font-bold text-ink">{list.length}</b>개 프로젝트
            </span>
            <button
              onClick={() => setSeed((s) => (s * 7 + 3) & 0x7fffffff)}
              className="rounded-full bg-soft px-3.5 py-2 text-[13px] font-semibold text-[#444] hover:bg-soft2"
            >
              셔플
            </button>
          </div>

          {list.length ? (
            <div className="grid grid-cols-3 gap-4 max-[780px]:grid-cols-2 max-[540px]:grid-cols-1">
              {list.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          ) : collecting ? (
            /* 수집 중 학기 — 아직 제출 전인 학교·조직 */
            <div className="py-[70px] text-center">
              <p className="text-[16px] font-bold text-ink">
                제출 진행 중입니다
              </p>
              <p className="mt-1.5 text-sm text-muted">
                프로젝트가 업로드되는 대로 이곳에 공개됩니다.
              </p>
              <button
                onClick={reset}
                className="mt-3 px-2.5 py-1 text-[12.5px] text-muted hover:text-ink"
              >
                전체 보기
              </button>
            </div>
          ) : (
            <div className="py-[70px] text-center text-muted">
              해당 조건의 프로젝트가 없어요.
              <br />
              <button
                onClick={reset}
                className="mt-2 px-2.5 py-1 text-[12.5px] text-muted hover:text-ink"
              >
                필터 초기화
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
